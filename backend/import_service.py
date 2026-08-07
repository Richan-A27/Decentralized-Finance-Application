import csv
import datetime as dt
import hashlib
import io
import re
from collections import defaultdict
from typing import Dict, Iterable, List, Optional, Tuple

from sqlalchemy.orm import Session

try:
    from . import models
    from .category_taxonomy import normalize_category
    from .ml_pipeline import ml_pipeline
except ImportError:
    import models
    from category_taxonomy import normalize_category
    from ml_pipeline import ml_pipeline

HEADER_ALIASES = {
    "date": {"tran date", "transaction date", "txn_timestamp", "date"},
    "description": {"particulars", "narration", "description"},
    "merchant": {"merchant"},
    "debit": {"dr", "debit"},
    "credit": {"cr", "credit"},
    "amount": {"amount"},
    "balance": {"bal", "balance", "current_balance"},
    "type": {"type", "drcr"},
    "category": {"category"},
}


def _normalize_header(value: str) -> str:
    return re.sub(r"\s+", " ", (value or "").strip().lower())


def _find_header_row(rows: List[List[str]]) -> Tuple[int, Dict[str, int]]:
    for index, row in enumerate(rows):
        mapping = {}
        for column_index, cell in enumerate(row):
            normalized = _normalize_header(cell)
            for target, aliases in HEADER_ALIASES.items():
                if normalized in aliases:
                    mapping[target] = column_index
        if "date" in mapping and "description" in mapping and (
            {"debit", "credit"} & mapping.keys() or "amount" in mapping
        ):
            return index, mapping
    raise ValueError("Could not detect transaction columns in the uploaded CSV.")


def _clean_number(value: Optional[str]) -> Optional[float]:
    raw_value = (value or "").strip().replace(",", "")
    if not raw_value or raw_value == "-":
        return None
    try:
        return float(raw_value)
    except ValueError:
        return None


def _parse_date(value: str) -> Optional[dt.date]:
    cleaned = (value or "").strip()
    if not cleaned:
        return None

    for date_format in (
        "%d-%m-%Y",
        "%Y-%m-%d",
        "%Y-%m-%dT%H:%M:%SZ",
        "%d/%m/%Y",
        "%m/%d/%Y",
    ):
        try:
            return dt.datetime.strptime(cleaned, date_format).date()
        except ValueError:
            continue
    return None


def _normalize_type(
    raw_type: Optional[str], debit: Optional[float], credit: Optional[float]
) -> str:
    normalized = _normalize_header(raw_type or "")
    if normalized in {"debit", "dr", "expense"}:
        return "expense"
    if normalized in {"credit", "cr", "income"}:
        return "income"
    if debit is not None and credit is None:
        return "expense"
    if credit is not None and debit is None:
        return "income"
    return "expense"


def _derive_merchant(description: str, merchant: Optional[str]) -> Optional[str]:
    if merchant:
        return merchant.strip().lower() or None
    parts = [part.strip() for part in (description or "").split("/") if part.strip()]
    for part in parts[2:]:
        normalized = re.sub(r"\s+", " ", part).strip()
        if normalized and re.search(r"[A-Za-z]", normalized):
            return normalized.lower()
    if description:
        return description[:32].strip().lower()
    return None


def build_fingerprint(
    tx_date: dt.date,
    description: str,
    amount: float,
    tx_type: str,
    current_balance: Optional[float],
) -> str:
    raw = "|".join(
        [
            tx_date.isoformat(),
            re.sub(r"\s+", " ", description.strip().lower()),
            f"{amount:.2f}",
            tx_type,
            "" if current_balance is None else f"{current_balance:.2f}",
        ]
    )
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def get_or_create_user(db: Session, user_id: int = 1) -> models.User:
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if user:
        return user

    user = db.query(models.User).filter(models.User.email == "test@example.com").first()
    if user:
        return user

    user = models.User(name="Test User", email="test@example.com")
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def parse_uploaded_transactions(file_bytes: bytes) -> Tuple[List[dict], List[str]]:
    text = file_bytes.decode("utf-8-sig", errors="ignore")
    rows = list(csv.reader(io.StringIO(text)))
    header_index, mapping = _find_header_row(rows)
    data_rows = rows[header_index + 1 :]

    parsed_rows = []
    previous_balance = None

    for row in data_rows:
        if not any(cell.strip() for cell in row):
            continue

        tx_date = _parse_date(row[mapping["date"]] if mapping.get("date") is not None else "")
        description = (
            row[mapping["description"]].strip() if mapping.get("description") is not None else ""
        )
        if not tx_date or not description:
            continue

        debit = _clean_number(row[mapping["debit"]]) if mapping.get("debit") is not None else None
        credit = _clean_number(row[mapping["credit"]]) if mapping.get("credit") is not None else None
        amount = (
            _clean_number(row[mapping["amount"]]) if mapping.get("amount") is not None else None
        )
        balance = (
            _clean_number(row[mapping["balance"]]) if mapping.get("balance") is not None else None
        )
        raw_type = row[mapping["type"]] if mapping.get("type") is not None else None
        category = row[mapping["category"]].strip() if mapping.get("category") is not None else None
        merchant = row[mapping["merchant"]].strip() if mapping.get("merchant") is not None else None

        if amount is None:
            amount = debit if debit is not None else credit
        if amount is None:
            continue

        tx_type = _normalize_type(raw_type, debit, credit)
        if mapping.get("type") is None and balance is not None and previous_balance is not None:
            tx_type = "income" if balance > previous_balance else "expense"
        previous_balance = balance if balance is not None else previous_balance

        parsed_rows.append(
            {
                "date": tx_date,
                "description": description,
                "merchant": _derive_merchant(description, merchant),
                "amount": amount,
                "current_balance": balance,
                "type": tx_type,
                "category": category or None,
                "source": "bank_upload",
            }
        )

    return parsed_rows, sorted(mapping.keys())


def import_transactions(
    db: Session,
    rows: Iterable[dict],
    user_id: int = 1,
    source: str = "bank_upload",
) -> dict:
    user = get_or_create_user(db, user_id=user_id)
    imported_count = 0
    duplicate_count = 0
    skipped_count = 0
    imported_records = []

    existing_fingerprints = {
        fingerprint
        for (fingerprint,) in db.query(models.Transaction.fingerprint).filter(
            models.Transaction.fingerprint.isnot(None)
        )
    }

    for row in rows:
        tx_date = row.get("date")
        description = (row.get("description") or "").strip()
        amount = row.get("amount")
        tx_type = row.get("type")
        if not tx_date or not description or amount is None or not tx_type:
            skipped_count += 1
            continue

        fingerprint = build_fingerprint(
            tx_date=tx_date,
            description=description,
            amount=float(amount),
            tx_type=tx_type,
            current_balance=row.get("current_balance"),
        )
        if fingerprint in existing_fingerprints:
            duplicate_count += 1
            continue

        category = row.get("category")
        if not category:
            category = ml_pipeline.predict_category(description, row.get("merchant") or "", float(amount), row.get("txn_timestamp") or row.get("date"))
        category = normalize_category(category)

        is_anomaly = tx_type == "expense" and ml_pipeline.is_anomaly(float(amount), category)

        db_tx = models.Transaction(
            user_id=user.id,
            date=tx_date,
            description=description,
            merchant=row.get("merchant"),
            amount=float(amount),
            current_balance=row.get("current_balance"),
            type=tx_type,
            category=category,
            source=row.get("source") or source,
            fingerprint=fingerprint,
            is_anomaly=is_anomaly,
            is_reviewed=False,
            is_synced=False,
        )
        db.add(db_tx)
        existing_fingerprints.add(fingerprint)
        imported_records.append(db_tx)
        imported_count += 1

    if imported_records:
        db.commit()
        for record in imported_records:
            db.refresh(record)
    else:
        db.rollback()

    trained = ml_pipeline.train(db)
    return {
        "imported_count": imported_count,
        "duplicate_count": duplicate_count,
        "skipped_count": skipped_count,
        "trained": trained,
    }


def backfill_transaction_categories(
    db: Session,
    user_id: int = 1,
    sources: Optional[List[str]] = None,
) -> int:
    query = db.query(models.Transaction).filter(models.Transaction.user_id == user_id)
    if sources:
        query = query.filter(models.Transaction.source.in_(sources))

    transactions = query.all()
    updated_count = 0

    for tx in transactions:
        current_category = (tx.category or "").strip()
        if current_category and normalize_category(current_category).lower() != "other":
            continue

        predicted = ml_pipeline.predict_category(tx.description or "", tx.merchant or "", tx.amount, tx.date)
        if predicted and predicted != tx.category and normalize_category(predicted).lower() != "other":
            tx.category = predicted
            updated_count += 1

    if updated_count:
        db.commit()
    else:
        db.rollback()

    return updated_count


def build_spending_breakdown(
    transactions: List[models.Transaction],
) -> Tuple[List[dict], Optional[dict]]:
    expense_totals = defaultdict(float)
    category_merchants = defaultdict(lambda: defaultdict(float))

    for tx in transactions:
        if tx.type != "expense":
            continue
        category = normalize_category(tx.category)
        expense_totals[category] += tx.amount
        merchant = tx.merchant or "Other"
        category_merchants[category][merchant] += tx.amount

    categories = sorted(
        (
            {"name": name, "amount": round(amount, 2)}
            for name, amount in expense_totals.items()
        ),
        key=lambda item: item["amount"],
        reverse=True,
    )

    if not categories:
        return [], None

    focus_name = categories[0]["name"]
    focus_breakdown = sorted(
        (
            {"name": merchant.title(), "amount": round(amount, 2)}
            for merchant, amount in category_merchants[focus_name].items()
        ),
        key=lambda item: item["amount"],
        reverse=True,
    )[:3]

    return categories, {"name": focus_name, "items": focus_breakdown}
