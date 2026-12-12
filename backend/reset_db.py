"""Reset the SmartFormer SQLite database to the initial demo users and mock fixtures."""
from app.db.database import SessionLocal
from app.db.seed import DEFAULT_DEMO_PASSWORD, DEMO_USERS, SEED_FORMS, SEED_SUBMISSIONS, seed_database


def main() -> None:
    db = SessionLocal()
    try:
        seed_database(db, force=True)
        print("Database reset complete.")
        print(f"  Seeded {len(DEMO_USERS)} demo users (password: {DEFAULT_DEMO_PASSWORD})")
        print(f"  Seeded {len(SEED_FORMS)} forms")
        print(f"  Seeded {len(SEED_SUBMISSIONS)} submissions")
    finally:
        db.close()


if __name__ == "__main__":
    main()
