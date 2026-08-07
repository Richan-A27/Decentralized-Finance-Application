import datetime

from sqlalchemy import Boolean, Column, Date, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

try:
    from .database import Base
except ImportError:
    from database import Base


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    email = Column(String, unique=True, index=True)

class Transaction(Base):
    __tablename__ = "transactions"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    date = Column(Date, index=True)
    description = Column(String, index=True)
    merchant = Column(String, index=True, nullable=True)
    amount = Column(Float)
    current_balance = Column(Float, nullable=True)
    type = Column(String, index=True) # income, expense
    category = Column(String, index=True)
    source = Column(String, default="manual", index=True)
    fingerprint = Column(String, index=True, nullable=True)
    is_anomaly = Column(Boolean, default=False)
    is_reviewed = Column(Boolean, default=False)
    is_synced = Column(Boolean, default=False, index=True)
    reviewed_at = Column(DateTime, nullable=True)
    blockchain_tx_hash = Column(String, nullable=True)
    blockchain_synced_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class Category(Base):
    __tablename__ = "categories"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)

class Bill(Base):
    __tablename__ = "bills"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    name = Column(String, index=True)
    amount = Column(Float)
    due_date = Column(Date)
    frequency = Column(String) # monthly, weekly, yearly

class BillPayment(Base):
    __tablename__ = "bill_payments"
    id = Column(Integer, primary_key=True, index=True)
    bill_id = Column(Integer, ForeignKey("bills.id"))
    transaction_id = Column(Integer, ForeignKey("transactions.id"))
    payment_date = Column(Date)

class Correction(Base):
    __tablename__ = "corrections"
    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(Integer, ForeignKey("transactions.id"))
    original_category = Column(String)
    corrected_category = Column(String)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
