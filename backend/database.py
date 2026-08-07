import sqlite3
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base
from sqlalchemy.orm import sessionmaker

BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent
DB_PATH = PROJECT_ROOT / "finance.db"
MODEL_ARTIFACTS_DIR = BASE_DIR / "model_artifacts"

SQLALCHEMY_DATABASE_URL = f"sqlite:///{DB_PATH}"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def initialize_database():
    try:
        from .models import Bill, BillPayment, Category, Correction, Transaction, User  # noqa: F401
    except ImportError:
        from models import Bill, BillPayment, Category, Correction, Transaction, User  # noqa: F401

    MODEL_ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)

    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()
        cursor.execute("PRAGMA table_info(transactions);")
        columns = {column[1] for column in cursor.fetchall()}

        migration_columns = {
            "merchant": "ALTER TABLE transactions ADD COLUMN merchant VARCHAR",
            "current_balance": "ALTER TABLE transactions ADD COLUMN current_balance FLOAT",
            "source": "ALTER TABLE transactions ADD COLUMN source VARCHAR DEFAULT 'manual'",
            "fingerprint": "ALTER TABLE transactions ADD COLUMN fingerprint VARCHAR",
            "blockchain_tx_hash": "ALTER TABLE transactions ADD COLUMN blockchain_tx_hash VARCHAR",
            "blockchain_synced_at": "ALTER TABLE transactions ADD COLUMN blockchain_synced_at DATETIME",
            "created_at": "ALTER TABLE transactions ADD COLUMN created_at DATETIME",
            "is_reviewed": "ALTER TABLE transactions ADD COLUMN is_reviewed BOOLEAN DEFAULT 0",
            "reviewed_at": "ALTER TABLE transactions ADD COLUMN reviewed_at DATETIME",
        }

        for column_name, statement in migration_columns.items():
            if column_name not in columns:
                cursor.execute(statement)

        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_transactions_fingerprint ON transactions(fingerprint)"
        )
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_transactions_source ON transactions(source)"
        )
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date)"
        )
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category)"
        )
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id)"
        )
        cursor.execute("PRAGMA journal_mode=WAL;")
        conn.commit()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
