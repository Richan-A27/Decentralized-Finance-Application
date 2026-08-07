from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import List, Optional

from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

try:
    from . import models, schemas
    from .category_taxonomy import CANONICAL_CATEGORIES, normalize_category
    from .database import PROJECT_ROOT, engine, get_db, initialize_database
    from .import_service import (
        backfill_transaction_categories,
        build_spending_breakdown,
        get_or_create_user,
        import_transactions,
        parse_uploaded_transactions,
    )
    from .ml_pipeline import ml_pipeline
except ImportError:
    import models, schemas
    from category_taxonomy import CANONICAL_CATEGORIES, normalize_category
    from database import PROJECT_ROOT, engine, get_db, initialize_database
    from import_service import (
        backfill_transaction_categories,
        build_spending_breakdown,
        get_or_create_user,
        import_transactions,
        parse_uploaded_transactions,
    )
    from ml_pipeline import ml_pipeline

# Setup Database
initialize_database()

DEFAULT_CONTRACT_ADDRESS = "0xD22a71025fb24CADE9AA10851B259D9dca5Da5Fb"
DEFAULT_CHAIN = "sepolia"
EXPLORER_BASE_URL = "https://sepolia.etherscan.io"

app = FastAPI(title="Decentralized Financial Intelligence AI")

# CORS setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"status": "Backend is running"}


def _train_in_background(background_tasks: BackgroundTasks):
    def bg_train():
        db_s = Session(bind=engine)
        ml_pipeline.train(db_s)
        db_s.close()

    background_tasks.add_task(bg_train)


def _normalize_period(period: Optional[str]) -> Optional[str]:
    if not period or period == "all":
        return None
    if period not in {"week", "month", "year"}:
        raise HTTPException(status_code=400, detail="Invalid period. Use week, month, year, or all.")
    return period


def _apply_period_filter(query, period: Optional[str]):
    normalized = _normalize_period(period)
    if not normalized:
        return query

    today = date.today()
    if normalized == "week":
        start_date = today - timedelta(days=today.weekday())
    elif normalized == "month":
        start_date = today.replace(day=1)
    else:
        start_date = today.replace(month=1, day=1)
    return query.filter(models.Transaction.date >= start_date)


def _serialize_recent_transactions(transactions: list[models.Transaction]):
    return [
        {
            "id": tx.id,
            "date": tx.date.isoformat(),
            "description": tx.description,
            "merchant": tx.merchant,
            "amount": tx.amount,
            "type": tx.type,
            "category": normalize_category(tx.category),
            "is_synced": tx.is_synced,
            "is_reviewed": tx.is_reviewed,
            "source": tx.source or "manual",
        }
        for tx in transactions
    ]


def _build_cash_points(transactions: list[models.Transaction]):
    chart_points = []
    running_balance = 0.0

    for tx in sorted(transactions, key=lambda item: (item.date, item.id)):
        if tx.current_balance is not None:
            running_balance = tx.current_balance
        elif tx.type == "income":
            running_balance += tx.amount
        else:
            running_balance -= tx.amount

        chart_points.append(
            {
                "label": tx.date.strftime("%b %d"),
                "balance": round(running_balance, 2),
                "date": tx.date.isoformat(),
            }
        )

    return chart_points


def _build_dashboard_payload(db: Session, user_id: int = 1):
    base_query = db.query(models.Transaction).filter(models.Transaction.user_id == user_id)
    bank_query = base_query.filter(models.Transaction.source == "bank_upload")
    active_query = bank_query if bank_query.first() is not None else base_query
    month_query = _apply_period_filter(active_query, "month")

    month_transactions = month_query.order_by(models.Transaction.date.asc(), models.Transaction.id.asc()).all()
    all_transactions = active_query.order_by(models.Transaction.date.desc(), models.Transaction.id.desc()).all()

    total_expense = round(sum(t.amount for t in month_transactions if t.type == "expense"), 2)
    total_income = round(sum(t.amount for t in month_transactions if t.type == "income"), 2)
    invested = round(
        sum(
            t.amount
            for t in month_transactions
            if t.type == "expense" and normalize_category(t.category) == "Investment"
        ),
        2,
    )
    recent_anomalies = [t for t in month_transactions if t.is_anomaly][:5]
    pending_sync_count = sum(1 for t in all_transactions if not t.is_synced)
    latest_transaction = all_transactions[0] if all_transactions else None
    cumulative_cash = (
        latest_transaction.current_balance
        if latest_transaction and latest_transaction.current_balance is not None
        else round(total_income - total_expense, 2)
    )

    spending_categories, spending_focus = build_spending_breakdown(month_transactions)

    monthly_average_income = 0.0
    monthly_average_expense = 0.0
    if all_transactions:
        monthly_totals = defaultdict(lambda: {"income": 0.0, "expense": 0.0})
        for tx in all_transactions:
            bucket = tx.date.strftime("%Y-%m")
            monthly_totals[bucket][tx.type] += tx.amount
        month_count = max(len(monthly_totals), 1)
        monthly_average_income = round(sum(v["income"] for v in monthly_totals.values()) / month_count, 2)
        monthly_average_expense = round(sum(v["expense"] for v in monthly_totals.values()) / month_count, 2)

    return {
        "period": date.today().strftime("%b %Y"),
        "cumulative_cash": round(cumulative_cash or 0.0, 2),
        "cash_flow": {
            "incoming": total_income,
            "outgoing": total_expense,
            "invested": invested,
            "left": round(total_income - total_expense, 2),
            "monthly_average_income": monthly_average_income,
            "monthly_average_expense": monthly_average_expense,
        },
        "expense_rate": total_expense,
        "net_balance": round(total_income - total_expense, 2),
        "recent_transactions": _serialize_recent_transactions(all_transactions[:8]),
        "spending_summary": spending_categories[:6],
        "spending_focus": spending_focus,
        "chart_points": _build_cash_points(month_transactions),
        "pending_sync_count": pending_sync_count,
        "recent_anomalies": [
            {"id": a.id, "desc": a.description, "amount": a.amount}
            for a in recent_anomalies
        ],
        "total_transactions": len(month_transactions),
        "last_model_training": ml_pipeline.get_status()["last_trained_at"],
        "contract": {
            "network": DEFAULT_CHAIN,
            "address": DEFAULT_CONTRACT_ADDRESS,
            "explorer_url": f"{EXPLORER_BASE_URL}/address/{DEFAULT_CONTRACT_ADDRESS}",
        },
    }

# Init models routing
@app.post("/train-models")
def train_models(background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    _train_in_background(background_tasks)
    return {"message": "Model training initiated"}

@app.get("/seed-data")
def seed_data():
    from seed import generate_mock_data
    generate_mock_data()
    return {"message": "Data generated"}

@app.get("/users/{user_id}", response_model=schemas.User)
def get_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@app.post("/transactions", response_model=schemas.Transaction)
def create_transaction(tx: schemas.TransactionCreate, user_id: int = 1, db: Session = Depends(get_db)):
    user = get_or_create_user(db, user_id=user_id)
    cat = tx.category
    if normalize_category(cat) == "Other" or not cat:
        cat = ml_pipeline.predict_category(tx.description, tx.merchant or "", tx.amount, tx.date)
    cat = normalize_category(cat)
    
    is_anomaly = False
    if tx.type == "expense":
        is_anomaly = ml_pipeline.is_anomaly(tx.amount, cat)

    db_tx = models.Transaction(
        user_id=user.id,
        date=tx.date,
        description=tx.description,
        merchant=tx.merchant,
        amount=tx.amount,
        current_balance=tx.current_balance,
        type=tx.type,
        category=cat,
        source=tx.source or "manual",
        is_anomaly=is_anomaly,
        is_reviewed=False,
    )
    db.add(db_tx)
    db.commit()
    db.refresh(db_tx)
    return db_tx

@app.get("/transactions", response_model=List[schemas.Transaction])
def get_transactions(
    user_id: int = 1,
    period: str = Query("all"),
    limit: Optional[int] = Query(None, ge=1, le=500),
    db: Session = Depends(get_db),
):
    query = db.query(models.Transaction).filter(models.Transaction.user_id == user_id)
    query = _apply_period_filter(query, period)
    query = query.order_by(models.Transaction.date.desc(), models.Transaction.id.desc())
    if limit:
        query = query.limit(limit)
    return query.all()


@app.post("/transactions/import", response_model=schemas.ImportResponse)
def upload_transactions(
    payload: schemas.ImportPayload,
    user_id: int = 1,
    db: Session = Depends(get_db),
):
    if not payload.file_name or not payload.file_name.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a CSV file.")

    file_bytes = payload.content.encode("utf-8")
    try:
        parsed_rows, detected_columns = parse_uploaded_transactions(file_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if not parsed_rows:
        raise HTTPException(status_code=400, detail="No usable transactions were found in the file.")

    result = import_transactions(db, parsed_rows, user_id=user_id, source="bank_upload")
    if result["trained"]:
        result["backfilled_count"] = backfill_transaction_categories(
            db, user_id=user_id, sources=["bank_upload"]
        )
    else:
        result["backfilled_count"] = 0
    result["detected_columns"] = detected_columns
    return result

@app.post("/transactions/{transaction_id}/correct", response_model=schemas.Correction)
def correct_transaction_category(transaction_id: int, new_category: str, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    tx = db.query(models.Transaction).filter(models.Transaction.id == transaction_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")

    normalized_category = normalize_category(new_category)
    if normalized_category == tx.category:
         raise HTTPException(status_code=400, detail="Same category")

    correction = models.Correction(
        transaction_id=tx.id,
        original_category=tx.category,
        corrected_category=normalized_category
    )
    db.add(correction)
    
    # Update TX
    tx.category = normalized_category
    tx.is_reviewed = True
    tx.reviewed_at = datetime.utcnow()
    db.commit()
    db.refresh(correction)

    _train_in_background(background_tasks)

    return correction


@app.get("/categories")
def get_categories():
    return {"categories": CANONICAL_CATEGORIES}


@app.post("/transactions/{transaction_id}/review", response_model=schemas.Transaction)
def review_transaction(
    transaction_id: int,
    payload: schemas.ReviewRequest,
    db: Session = Depends(get_db),
):
    tx = db.query(models.Transaction).filter(models.Transaction.id == transaction_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")

    tx.is_reviewed = payload.reviewed
    tx.reviewed_at = datetime.utcnow() if payload.reviewed else None
    db.commit()
    db.refresh(tx)
    return tx

@app.get("/bills", response_model=List[schemas.Bill])
def get_bills(user_id: int = 1, db: Session = Depends(get_db)):
    return db.query(models.Bill).filter(models.Bill.user_id == user_id).all()

@app.post("/bills", response_model=schemas.Bill)
def create_bill(bill: schemas.BillCreate, db: Session = Depends(get_db)):
    db_bill = models.Bill(**bill.model_dump())
    db.add(db_bill)
    db.commit()
    db.refresh(db_bill)
    return db_bill

@app.get("/insights")
def get_insights(user_id: int = 1, db: Session = Depends(get_db)):
    return _build_dashboard_payload(db, user_id=user_id)

@app.get("/predict-expense")
def predict_expense(db: Session = Depends(get_db)):
    prediction = ml_pipeline.predict_next_month_expense(db)
    return {"predicted_next_month_expense": prediction}

@app.get("/expense-history")
def expense_history(db: Session = Depends(get_db)):
    df = ml_pipeline._get_timeseries_data(db)
    # Convert 'date' column string format
    data = []
    for _, row in df.iterrows():
        data.append({"date": row['date'].strftime('%Y-%m'), "amount": row['amount']})
    return {"history": data}

@app.get("/forecast-expense")
def forecast_expense(periods: int = 3, db: Session = Depends(get_db)):
    forecast_values = ml_pipeline.forecast_expenses(db, periods=periods)
    return {"forecast": forecast_values}

@app.post("/transactions/{transaction_id}/sync")
def sync_transaction(
    transaction_id: int,
    payload: schemas.BlockchainSyncRequest,
    db: Session = Depends(get_db),
):
    tx = db.query(models.Transaction).filter(models.Transaction.id == transaction_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    tx.is_synced = True
    tx.blockchain_tx_hash = payload.tx_hash
    tx.blockchain_synced_at = datetime.utcnow()
    db.commit()
    return {
        "message": "Transaction marked as synced",
        "transaction_id": tx.id,
        "tx_hash": payload.tx_hash,
        "record_hash": payload.record_hash,
        "contract_address": DEFAULT_CONTRACT_ADDRESS,
        "explorer_url": f"{EXPLORER_BASE_URL}/tx/{payload.tx_hash}",
    }

@app.post("/transactions/batch-sync")
def batch_sync_transactions(
    payload: schemas.BatchBlockchainSyncRequest,
    db: Session = Depends(get_db),
):
    txs = db.query(models.Transaction).filter(models.Transaction.id.in_(payload.transaction_ids)).all()
    if not txs:
        raise HTTPException(status_code=404, detail="Transactions not found")
        
    for tx in txs:
        tx.is_synced = True
        tx.blockchain_tx_hash = payload.tx_hash
        tx.blockchain_synced_at = datetime.utcnow()
        
    db.commit()
    return {
        "message": f"Successfully marked {len(txs)} transactions as synced via Merkle Root.",
        "tx_hash": payload.tx_hash,
        "merkle_root": payload.merkle_root,
        "contract_address": DEFAULT_CONTRACT_ADDRESS,
        "explorer_url": f"{EXPLORER_BASE_URL}/tx/{payload.tx_hash}",
    }


@app.get("/config")
def get_frontend_config():
    return {
        "api_base_url": "http://localhost:8000",
        "contract_address": DEFAULT_CONTRACT_ADDRESS,
        "network": DEFAULT_CHAIN,
        "explorer_base_url": EXPLORER_BASE_URL,
        "seed_dataset_path": str(PROJECT_ROOT / "Cleaned Transactions - Finance App.csv"),
    }
