try:
    from .database import initialize_database
except ImportError:
    from database import initialize_database

def migrate():
    print("Migrating database...")
    initialize_database()
    print("Migration complete.")

if __name__ == "__main__":
    migrate()
