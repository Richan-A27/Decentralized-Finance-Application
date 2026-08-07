import sys
import os
from pathlib import Path
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.model_selection import train_test_split
from sklearn.metrics import precision_recall_fscore_support, confusion_matrix
import warnings
import matplotlib
import csv

# Use Agg backend for headless environments
matplotlib.use('Agg')
warnings.filterwarnings('ignore')

# Import project modules
from database import SessionLocal
from ml_pipeline import ml_pipeline

def generate_figures(output_dir: str):
    os.makedirs(output_dir, exist_ok=True)
    db = SessionLocal()

    print("Fetching data for plots...")
    labeled_examples, anomaly_examples = ml_pipeline._load_seed_examples()
    df_clf = pd.DataFrame(labeled_examples)
    X = df_clf[["text_feature", "amount", "day_of_week"]]
    y = df_clf["category"]
    
    # We must ensure the classifier is trained to generate the plots
    if not ml_pipeline.is_trained:
        ml_pipeline.train(db)
        
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    y_pred = ml_pipeline.classifier.predict(X_test)
    
    # Fig 3: Category-wise Precision, Recall, and F1-Score
    print("Generating Fig 3...")
    categories = sorted(list(set(y_test) | set(y_pred)))
    precision, recall, f1, support = precision_recall_fscore_support(y_test, y_pred, labels=categories, zero_division=0)
    
    metrics_df = pd.DataFrame({
        'Category': categories,
        'Precision': precision,
        'Recall': recall,
        'F1-Score': f1
    }).melt(id_vars='Category', var_name='Metric', value_name='Score')
    
    plt.figure(figsize=(12, 6))
    sns.barplot(data=metrics_df, x='Category', y='Score', hue='Metric', palette='viridis')
    plt.title('Fig. 3. Category-wise Precision, Recall, and F1-Score', fontsize=14)
    plt.ylim(0, 1.1)
    plt.xticks(rotation=45, ha='right')
    plt.tight_layout()
    plt.savefig(os.path.join(output_dir, 'fig3_metrics.png'), dpi=300)
    plt.close()

    # Fig 4: Confusion Matrix
    print("Generating Fig 4...")
    cm = confusion_matrix(y_test, y_pred, labels=categories)
    plt.figure(figsize=(12, 10))
    sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', xticklabels=categories, yticklabels=categories)
    plt.title('Fig. 4. Confusion Matrix for Transaction Classification', fontsize=14)
    plt.xlabel('Predicted Label')
    plt.ylabel('True Label')
    plt.tight_layout()
    plt.savefig(os.path.join(output_dir, 'fig4_confusion_matrix.png'), dpi=300)
    plt.close()

    # Fig 5: Forecast Analysis
    print("Generating Fig 5...")
    monthly = ml_pipeline._get_timeseries_data(db)
    amounts = monthly['amount'].values
    dates = monthly['date']
    
    from statsmodels.tsa.statespace.sarimax import SARIMAX
    if len(amounts) >= 24:
        model = SARIMAX(amounts, order=(1, 1, 1), seasonal_order=(1, 1, 1, 12))
    else:
        model = SARIMAX(amounts, order=(1, 1, 1))
    fitted = model.fit(disp=False)
    
    plt.figure(figsize=(12, 6))
    plt.plot(dates, amounts, label='Actual Monthly Expenditure', marker='o', color='blue', linewidth=2)
    plt.plot(dates, fitted.fittedvalues, label='Predicted (Fitted) Expenditure', linestyle='--', color='orange', linewidth=2)
    plt.title('Fig. 5. Forecast Analysis: Actual vs. Predicted Monthly Expenditure', fontsize=14)
    plt.xlabel('Date')
    plt.ylabel('Amount')
    plt.legend()
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.savefig(os.path.join(output_dir, 'fig5_forecast.png'), dpi=300)
    plt.close()

    # Fig 6: Anomaly Distribution
    print("Generating Fig 6...")
    raw_txs = []
    from ml_pipeline import SEED_DATASET_PATH
    with open(SEED_DATASET_PATH, newline='', encoding='utf-8-sig') as f:
        reader = csv.DictReader(f)
        for row in reader:
            if (row.get('type') or '').upper() == 'DEBIT':
                try:
                    amount = float(row.get('amount'))
                    date_val = pd.to_datetime(row.get('txn_timestamp') or row.get('date'))
                    cat = row.get('category') or ''
                    raw_txs.append({'date': date_val, 'amount': amount, 'category': cat})
                except:
                    pass
    
    df_raw = pd.DataFrame(raw_txs)
    df_raw = df_raw.dropna(subset=['date', 'amount'])
    
    anom_preds = []
    for _, r in df_raw.iterrows():
        anom_preds.append(ml_pipeline.is_anomaly(r['amount'], r['category']))
    df_raw['is_anomaly'] = anom_preds
        
    plt.figure(figsize=(12, 6))
    normal = df_raw[df_raw['is_anomaly'] == False]
    anomalies = df_raw[df_raw['is_anomaly'] == True]
    
    plt.scatter(normal['date'], normal['amount'], color='green', alpha=0.5, label='Normal', s=20)
    plt.scatter(anomalies['date'], anomalies['amount'], color='red', alpha=0.8, label='Flagged Anomaly', s=50, marker='x')
    
    plt.title('Fig. 6. Anomaly Distribution: Normal vs. Flagged Transactions', fontsize=14)
    plt.xlabel('Date')
    plt.ylabel('Transaction Amount')
    plt.legend()
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.savefig(os.path.join(output_dir, 'fig6_anomalies.png'), dpi=300)
    plt.close()

    db.close()
    print(f"All figures generated in {output_dir}")

if __name__ == "__main__":
    output_dir = sys.argv[1] if len(sys.argv) > 1 else "."
    generate_figures(output_dir)
