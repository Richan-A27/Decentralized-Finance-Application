from database import SessionLocal
from ml_pipeline import ml_pipeline

def test():
    db = SessionLocal()
    try:
        next_month = ml_pipeline.predict_next_month_expense(db)
        print(f"Predicted next month expense: {next_month}")
        
        forecast = ml_pipeline.forecast_expenses(db, periods=3)
        print(f"Forecast for 3 months: {forecast}")
    finally:
        db.close()

if __name__ == '__main__':
    test()
