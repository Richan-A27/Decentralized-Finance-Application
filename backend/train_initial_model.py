try:
    from .database import SessionLocal, initialize_database
    from .ml_pipeline import ml_pipeline
except ImportError:
    from database import SessionLocal, initialize_database
    from ml_pipeline import ml_pipeline

def train():
    initialize_database()
    db = SessionLocal()
    try:
        trained = ml_pipeline.train(db)
    finally:
        db.close()

    if trained:
        print("Models trained successfully.")
    else:
        print("Model training skipped (not enough labeled data or new model did not improve accuracy).")

if __name__ == "__main__":
    train()
