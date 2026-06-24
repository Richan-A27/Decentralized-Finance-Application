import os
import pickle
from collections import Counter
from csv import DictReader
from datetime import datetime
from pathlib import Path

from sklearn.ensemble import IsolationForest
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression, Ridge
from sqlalchemy.orm import Session
import pandas as pd
import warnings
from statsmodels.tsa.arima.model import ARIMA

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

class MLPipeline:
    def __init__(self):
        self.vectorizer = TfidfVectorizer()
        self.classifier = LogisticRegression(max_iter=1000)
        self.anomaly_detector = IsolationForest(contamination=0.05, random_state=42)
        
        self.clf_path = os.path.join(MODEL_DIR, "classifier.pkl")
        self.vec_path = os.path.join(MODEL_DIR, "vectorizer.pkl")
        self.iso_path = os.path.join(MODEL_DIR, "anomaly.pkl")
        
        self.is_trained = False
        self.last_trained_at = None
        self._load_models()

    def _load_models(self):
        if os.path.exists(self.clf_path) and os.path.exists(self.vec_path) and os.path.exists(self.iso_path):
            with open(self.clf_path, 'rb') as f:
                self.classifier = pickle.load(f)
            with open(self.vec_path, 'rb') as f:
                self.vectorizer = pickle.load(f)
            with open(self.iso_path, 'rb') as f:
                self.anomaly_detector = pickle.load(f)
            self.is_trained = True
            self.last_trained_at = datetime.fromtimestamp(Path(self.clf_path).stat().st_mtime)

    def _load_seed_examples(self):
        if not SEED_DATASET_PATH.exists():
            return [], []

        labeled_examples = []
        expense_amounts = []
        with open(SEED_DATASET_PATH, newline="", encoding="utf-8-sig") as csv_file:
            reader = DictReader(csv_file)
            for row in reader:
                narration = (row.get("narration") or "").strip()
                merchant = (row.get("merchant") or "").strip()
                category = (row.get("category") or "").strip()
                raw_type = (row.get("type") or "").strip().upper()
                amount_raw = row.get("amount")

                try:
                    amount = float(amount_raw) if amount_raw else None
                except ValueError:
                    amount = None

                text_feature = " ".join(part for part in [narration, merchant] if part).strip()
                if category and text_feature:
                    labeled_examples.append((text_feature, normalize_category(category)))

                if raw_type == "DEBIT" and amount is not None:
                    expense_amounts.append(amount)

        return labeled_examples, expense_amounts

    def build_text_feature(self, description: str = "", merchant: str = "") -> str:
        parts = [(description or "").strip(), (merchant or "").strip()]
        return " ".join(part for part in parts if part).strip()

    def train(self, db: Session):
        corrections = db.query(Correction).all()
        corr_dict = {c.transaction_id: c.corrected_category for c in corrections}

        labeled_examples, expense_amounts = self._load_seed_examples()

        txs = db.query(Transaction).all()
        for tx in txs:
            final_category = corr_dict.get(tx.id, tx.category)
            text_feature = self.build_text_feature(tx.description or "", tx.merchant or "")
            normalized_category = normalize_category(final_category)
            if (
                normalized_category
                and normalized_category.lower() != "other"
                and text_feature
            ):
                labeled_examples.append((text_feature, normalized_category))
            if tx.type == "expense" and tx.amount is not None:
                expense_amounts.append(tx.amount)

        if len(labeled_examples) < 5:
            return False

        categories = [category for _, category in labeled_examples]
        if len(Counter(categories)) < 2:
            return False

        X_text = self.vectorizer.fit_transform([text for text, _ in labeled_examples])
        y = categories
        self.classifier.fit(X_text, y)

        if len(expense_amounts) > 10:
            self.anomaly_detector.fit([[amount] for amount in expense_amounts])

        # Save models
        with open(self.clf_path, 'wb') as f:
            pickle.dump(self.classifier, f)
        with open(self.vec_path, 'wb') as f:
            pickle.dump(self.vectorizer, f)
        with open(self.iso_path, 'wb') as f:
            pickle.dump(self.anomaly_detector, f)

        self.is_trained = True
        self.last_trained_at = datetime.utcnow()
        return True

    def predict_category(self, description: str, merchant: str = "") -> str:
        if not self.is_trained:
            return "Other"
        text_feature = self.build_text_feature(description, merchant)
        if not text_feature:
            return "Other"
        X = self.vectorizer.transform([text_feature])
        return normalize_category(self.classifier.predict(X)[0])

    def is_anomaly(self, amount: float) -> bool:
        if not self.is_trained:
            return False
        # Isolation forest returns -1 for anomalies
        pred = self.anomaly_detector.predict([[amount]])
        return pred[0] == -1

    def get_status(self):
        return {
            "is_trained": self.is_trained,
            "last_trained_at": self.last_trained_at.isoformat() if self.last_trained_at else None,
        }

    def _get_timeseries_data(self, db: Session) -> pd.DataFrame:
        """Compiles historical transactions from both the CSV dataset and DB for ML predictive models."""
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
        # resample M (month end) sums amount per month
        monthly = df.resample('M', on='date').sum().fillna(0).reset_index()
        return monthly

    def predict_next_month_expense(self, db: Session) -> float:
        """Uses Ridge Regression to predict next month's total expense based on historical monthly totals."""
        monthly = self._get_timeseries_data(db)
        
        if len(monthly) < 3:
            return float(monthly['amount'].mean()) if not monthly.empty else 0.0

        monthly['month_idx'] = range(1, len(monthly) + 1)
        
        X = monthly[['month_idx']]
        y = monthly['amount']

        model = Ridge(alpha=1.0)
        model.fit(X, y)

        next_idx = [[len(monthly) + 1]]
        predicted = model.predict(next_idx)[0]
        return max(float(predicted), 0.0)

    def forecast_expenses(self, db: Session, periods: int = 3) -> list:
        """Uses ARIMA to forecast expenses for the next N periods."""
        monthly = self._get_timeseries_data(db)
        
        if len(monthly) < 4:
            return []

        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            # ARIMA(1,1,1) is a basic baseline choice
            model = ARIMA(monthly['amount'], order=(1, 1, 1))
            fitted = model.fit()
            forecast = fitted.forecast(steps=periods)
            
        return [float(max(val, 0.0)) for val in forecast]

ml_pipeline = MLPipeline()
