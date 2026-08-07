import os
import pickle
from collections import Counter
from csv import DictReader
from datetime import datetime, date
import threading
from pathlib import Path
import warnings
import logging

from sklearn.base import clone
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
from sklearn.ensemble import IsolationForest

logger = logging.getLogger(__name__)
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sqlalchemy.orm import Session
import pandas as pd
from statsmodels.tsa.arima.model import ARIMA
from dateutil.parser import parse as parse_date

try:
    from .category_taxonomy import normalize_category
    from .database import MODEL_ARTIFACTS_DIR, PROJECT_ROOT
    from .models import Correction, Transaction
except ImportError:
    from category_taxonomy import normalize_category
    from database import MODEL_ARTIFACTS_DIR, PROJECT_ROOT
    from models import Correction, Transaction

SEED_DATASET_PATH = PROJECT_ROOT / "Cleaned Transactions - Finance App.csv"
MODEL_DIR = MODEL_ARTIFACTS_DIR
os.makedirs(MODEL_DIR, exist_ok=True)

def extract_day_of_week(date_val):
    if not date_val:
        return 'Unknown'
    if isinstance(date_val, (datetime, date)):
        return str(date_val.weekday())
    try:
        dt = parse_date(str(date_val))
        return str(dt.weekday())
    except:
        return 'Unknown'

class MLPipeline:
    def __init__(self):
        self.train_lock = threading.Lock()
        
        self.classifier = Pipeline([
            ('preprocessor', ColumnTransformer([
                ('text', TfidfVectorizer(), 'text_feature'),
                ('num', StandardScaler(), ['amount']),
                ('cat', OneHotEncoder(handle_unknown='ignore'), ['day_of_week'])
            ])),
            ('clf', LogisticRegression(max_iter=1000))
        ])
        
        self.anomaly_detector = Pipeline([
            ('preprocessor', ColumnTransformer([
                ('num', StandardScaler(), ['amount']),
                ('cat', OneHotEncoder(handle_unknown='ignore'), ['category'])
            ])),
            ('iso', IsolationForest(contamination=0.05, random_state=42))
        ])
        
        self.clf_path = os.path.join(MODEL_DIR, "classifier.pkl")
        self.iso_path = os.path.join(MODEL_DIR, "anomaly.pkl")
        
        self.is_trained = False
        self.last_trained_at = None
        self._load_models()

    def _load_models(self):
        if os.path.exists(self.clf_path) and os.path.exists(self.iso_path):
            with open(self.clf_path, 'rb') as f:
                self.classifier = pickle.load(f)
            with open(self.iso_path, 'rb') as f:
                self.anomaly_detector = pickle.load(f)
            self.is_trained = True
            self.last_trained_at = datetime.fromtimestamp(Path(self.clf_path).stat().st_mtime)

    def _load_seed_examples(self):
        if not SEED_DATASET_PATH.exists():
            return [], []

        labeled_examples = []
        anomaly_examples = []
        with open(SEED_DATASET_PATH, newline="", encoding="utf-8-sig") as csv_file:
            reader = DictReader(csv_file)
            for row in reader:
                narration = (row.get("narration") or "").strip()
                merchant = (row.get("merchant") or "").strip()
                category = (row.get("category") or "").strip()
                raw_type = (row.get("type") or "").strip().upper()
                amount_raw = row.get("amount")
                date_val = row.get("txn_timestamp") or row.get("date")

                try:
                    amount = float(amount_raw) if amount_raw else 0.0
                except ValueError:
                    amount = 0.0

                text_feature = self.build_text_feature(narration, merchant)
                normalized_cat = normalize_category(category)
                if category and text_feature:
                    labeled_examples.append({
                        "text_feature": text_feature,
                        "amount": amount,
                        "day_of_week": extract_day_of_week(date_val),
                        "category": normalized_cat
                    })

                if raw_type == "DEBIT" and amount > 0:
                    anomaly_examples.append({
                        "amount": amount,
                        "category": normalized_cat
                    })

        return labeled_examples, anomaly_examples

    def build_text_feature(self, description: str = "", merchant: str = "") -> str:
        parts = [(description or "").strip(), (merchant or "").strip()]
        return " ".join(part for part in parts if part).strip()

    def train(self, db: Session):
        if not self.train_lock.acquire(blocking=False):
            return False  # Already training in another thread

        try:
            corrections = db.query(Correction).all()
            corr_dict = {c.transaction_id: c.corrected_category for c in corrections}

            labeled_examples, anomaly_examples = self._load_seed_examples()

            txs = db.query(Transaction).yield_per(1000)
            for tx in txs:
                final_category = corr_dict.get(tx.id, tx.category)
                text_feature = self.build_text_feature(tx.description or "", tx.merchant or "")
                normalized_cat = normalize_category(final_category)
                
                if normalized_cat and normalized_cat.lower() != "other" and text_feature:
                    labeled_examples.append({
                        "text_feature": text_feature,
                        "amount": tx.amount if tx.amount else 0.0,
                        "day_of_week": extract_day_of_week(tx.date),
                        "category": normalized_cat
                    })
                
                if tx.type == "expense" and tx.amount is not None:
                    anomaly_examples.append({
                        "amount": tx.amount,
                        "category": normalized_cat
                    })

            if len(labeled_examples) < 10:
                return False

            df_clf = pd.DataFrame(labeled_examples)
            categories = df_clf["category"].tolist()
            if len(Counter(categories)) < 2:
                return False

            # Fit classifier
            X_clf = df_clf[["text_feature", "amount", "day_of_week"]]
            y_clf = df_clf["category"]
            
            X_train, X_test, y_train, y_test = train_test_split(X_clf, y_clf, test_size=0.2, random_state=42)
            
            new_classifier = clone(self.classifier)
            new_classifier.fit(X_train, y_train)
            
            new_acc = accuracy_score(y_test, new_classifier.predict(X_test))
            logger.info(f"New categorization model accuracy: {new_acc:.2f}")
            
            old_acc = -1.0
            if self.is_trained:
                try:
                    old_acc = accuracy_score(y_test, self.classifier.predict(X_test))
                    logger.info(f"Old categorization model accuracy on new data: {old_acc:.2f}")
                except Exception as e:
                    logger.warning(f"Could not score old model: {e}")
            
            if new_acc >= old_acc:
                logger.info("New model is better or equal. Promoting to active model.")
                self.classifier = new_classifier
            else:
                logger.warning(f"New model accuracy ({new_acc:.2f}) is worse than old model ({old_acc:.2f}). Rejecting new model.")
                return False

            # Fit anomaly detector
            if len(anomaly_examples) > 10:
                df_iso = pd.DataFrame(anomaly_examples)
                self.anomaly_detector.fit(df_iso[["amount", "category"]])

            # Save models safely
            clf_tmp = self.clf_path + ".tmp"
            iso_tmp = self.iso_path + ".tmp"
            
            with open(clf_tmp, 'wb') as f:
                pickle.dump(self.classifier, f)
            with open(iso_tmp, 'wb') as f:
                pickle.dump(self.anomaly_detector, f)
                
            os.replace(clf_tmp, self.clf_path)
            os.replace(iso_tmp, self.iso_path)

            self.is_trained = True
            self.last_trained_at = datetime.utcnow()
            return True
        finally:
            self.train_lock.release()

    def predict_category(self, description: str, merchant: str = "", amount: float = 0.0, date_val=None) -> str:
        if not self.is_trained:
            return "Other"
        text_feature = self.build_text_feature(description, merchant)
        if not text_feature:
            return "Other"
            
        df = pd.DataFrame([{
            "text_feature": text_feature,
            "amount": amount or 0.0,
            "day_of_week": extract_day_of_week(date_val)
        }])
        
        return normalize_category(self.classifier.predict(df)[0])

    def is_anomaly(self, amount: float, category: str = "") -> bool:
        if not self.is_trained:
            return False
            
        df = pd.DataFrame([{
            "amount": amount or 0.0,
            "category": normalize_category(category)
        }])
        
        pred = self.anomaly_detector.predict(df)
        return pred[0] == -1

    def get_status(self):
        return {
            "is_trained": self.is_trained,
            "last_trained_at": self.last_trained_at.isoformat() if self.last_trained_at else None,
        }

    def _get_timeseries_data(self, db: Session) -> pd.DataFrame:
        data = []
        
        if SEED_DATASET_PATH.exists():
            with open(SEED_DATASET_PATH, newline="", encoding="utf-8-sig") as csv_file:
                reader = DictReader(csv_file)
                for row in reader:
                    raw_type = (row.get("type") or "").strip().upper()
                    if raw_type == "DEBIT":
                        amount_raw = row.get("amount")
                        date_raw = row.get("txn_timestamp") or row.get("date")
                        try:
                            amount = float(amount_raw) if amount_raw else None
                            if amount is not None and date_raw:
                                data.append({"date": date_raw, "amount": amount})
                        except ValueError:
                            pass
                            
        txs = db.query(Transaction).filter(Transaction.type == "expense").all()
        for tx in txs:
            data.append({"date": tx.date, "amount": tx.amount})
            
        if not data:
            return pd.DataFrame(columns=['date', 'amount'])
            
        df = pd.DataFrame(data)
        df['date'] = pd.to_datetime(df['date'], utc=True)
        monthly = df.resample('M', on='date').sum().fillna(0).reset_index()
        return monthly

    def forecast_expenses(self, db: Session, periods: int = 3) -> list:
        monthly = self._get_timeseries_data(db)
        if len(monthly) < 2:
            return []
        
        amounts = monthly['amount'].values
        
        # Fallback to simple moving average if extremely little data
        if len(amounts) < 4:
            avg = amounts.mean()
            return [float(avg)] * periods

        from statsmodels.tsa.statespace.sarimax import SARIMAX
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            try:
                if len(amounts) >= 24:
                    # Full SARIMA with 12-month seasonality
                    model = SARIMAX(amounts, order=(1, 1, 1), seasonal_order=(1, 1, 1, 12))
                else:
                    # Basic ARIMA
                    model = SARIMAX(amounts, order=(1, 1, 1))
                fitted = model.fit(disp=False)
                forecast = fitted.forecast(steps=periods)
                return [float(max(val, 0.0)) for val in forecast]
            except Exception:
                # Fallback to moving average if it fails to converge
                ma_val = float(amounts[-3:].mean()) if len(amounts) >= 3 else float(amounts.mean())
                return [ma_val] * periods

    def predict_next_month_expense(self, db: Session) -> float:
        forecasts = self.forecast_expenses(db, periods=1)
        if forecasts:
            return forecasts[0]
        
        monthly = self._get_timeseries_data(db)
        return float(monthly['amount'].mean()) if not monthly.empty else 0.0

ml_pipeline = MLPipeline()
