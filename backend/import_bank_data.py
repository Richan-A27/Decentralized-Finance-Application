from pathlib import Path

try:
    from .database import SessionLocal, initialize_database
    from .import_service import import_transactions, parse_uploaded_transactions
except ImportError:
    from database import SessionLocal, initialize_database
    from import_service import import_transactions, parse_uploaded_transactions

def import_csv(file_path):
    print(f"Starting import from {file_path}...")
    initialize_database()
    csv_bytes = Path(file_path).read_bytes()
    rows, detected_columns = parse_uploaded_transactions(csv_bytes)

    db = SessionLocal()
    try:
        result = import_transactions(db, rows, user_id=1, source="bank_upload")
    finally:
        db.close()

    print(
        "Import complete.",
        {
            **result,
            "detected_columns": detected_columns,
        },
    )

if __name__ == "__main__":
    import_csv("/Users/richan_27/FinanceApp/bank_statement.csv")
