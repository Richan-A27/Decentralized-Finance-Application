import csv
import random
from datetime import date, timedelta
try:
    from .database import engine, SessionLocal, Base
    from .models import User, Transaction, Category, Bill
except ImportError:
    from database import engine, SessionLocal, Base
    from models import User, Transaction, Category, Bill

# Initialize DB tables
Base.metadata.create_all(bind=engine)

def generate_mock_data():
    categories = [
        "Groceries", "Rent", "Utilities", "Dining Out", "Transportation",
        "Entertainment", "Healthcare", "Salary", "Others"
    ]
    
    descriptions = {
        "Groceries": ["Whole Foods", "Trader Joe's", "Safeway", "Walmart", "Local Market"],
        "Rent": ["Monthly Rent", "Lease Payment"],
        "Utilities": ["PG&E", "Water Bill", "Internet Xfinity", "Trash Collection"],
        "Dining Out": ["Starbucks", "Chipotle", "Fancy Restaurant", "Pizza Hut"],
        "Transportation": ["Uber", "Lyft", "Gas Station", "Caltrain"],
        "Entertainment": ["Netflix", "Spotify", "Movie Theater"],
        "Healthcare": ["Pharmacy", "Doctor Visit", "Dental Checkup"],
        "Salary": ["Tech Corp Inc", "Direct Deposit"],
        "Others": ["Amazon", "Random Store", "Unknown Charge"]
    }

    db = SessionLocal()

    # Create dummy user
    user = db.query(User).filter(User.email == "test@example.com").first()
    if not user:
        user = User(name="Test User", email="test@example.com")
        db.add(user)
        db.commit()
        db.refresh(user)

    # Seed categories
    for cat_name in categories:
        if not db.query(Category).filter(Category.name == cat_name).first():
            db.add(Category(name=cat_name))
    db.commit()

    # Seed 500 transactions for the past year
    if db.query(Transaction).count() < 500:
        start_date = date.today() - timedelta(days=365)
        for _ in range(500):
            cat = random.choice(categories)
            desc = random.choice(descriptions[cat])
            
            if cat == "Salary":
                amount = round(random.uniform(3000, 5000), 2)
                type = "income"
            else:
                amount = round(random.uniform(5, 200), 2)
                if cat == "Rent":
                    amount = round(random.uniform(1500, 3000), 2)
                type = "expense"

            tx_date = start_date + timedelta(days=random.randint(0, 365))
            
            db_tx = Transaction(
                user_id=user.id,
                date=tx_date,
                description=desc,
                amount=amount,
                type=type,
                category=cat
            )
            db.add(db_tx)
        
        db.commit()

    db.close()
    print("Mock data seeded successfully!")

if __name__ == "__main__":
    generate_mock_data()
