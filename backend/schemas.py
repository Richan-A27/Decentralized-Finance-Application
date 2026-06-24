from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel

class UserBase(BaseModel):
    name: str
    email: str

class UserCreate(UserBase):
    pass

class User(UserBase):
    id: int
    class Config:
        from_attributes = True

class TransactionBase(BaseModel):
    date: date
    description: str
    amount: float
    type: str # income, expense
    category: Optional[str] = None
    merchant: Optional[str] = None
    current_balance: Optional[float] = None
    source: Optional[str] = "manual"

class TransactionCreate(TransactionBase):
    pass

class Transaction(TransactionBase):
    id: int
    is_anomaly: Optional[bool] = False
    is_reviewed: Optional[bool] = False
    is_synced: Optional[bool] = False
    reviewed_at: Optional[datetime] = None
    fingerprint: Optional[str] = None
    blockchain_tx_hash: Optional[str] = None
    blockchain_synced_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    class Config:
        from_attributes = True

class CorrectionBase(BaseModel):
    transaction_id: int
    original_category: str
    corrected_category: str

class CorrectionCreate(CorrectionBase):
    pass

class Correction(CorrectionBase):
    id: int
    timestamp: datetime
    class Config:
        from_attributes = True

class BillBase(BaseModel):
    name: str
    amount: float
    due_date: date
    frequency: str

class BillCreate(BillBase):
    user_id: int

class Bill(BillBase):
    id: int
    user_id: int
    class Config:
        from_attributes = True


class BlockchainSyncRequest(BaseModel):
    tx_hash: str
    record_hash: Optional[str] = None

class BatchBlockchainSyncRequest(BaseModel):
    transaction_ids: list[int]
    tx_hash: str
    merkle_root: str

class BlockchainSyncResponse(BaseModel):
    message: str
    transaction_id: int
    tx_hash: str
    record_hash: Optional[str] = None
    contract_address: Optional[str] = None
    explorer_url: Optional[str] = None


class ImportResponse(BaseModel):
    imported_count: int
    duplicate_count: int
    skipped_count: int
    trained: bool
    backfilled_count: int = 0
    detected_columns: list[str]


class ImportPayload(BaseModel):
    file_name: str
    content: str


class ReviewRequest(BaseModel):
    reviewed: bool = True
