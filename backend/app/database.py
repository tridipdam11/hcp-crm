from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}
engine = create_engine(settings.database_url, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)
_initialized = False


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    init_db()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    global _initialized
    if _initialized:
        return

    from app.models.crm import ComplianceReview, FollowUpTask, HCPProfile, Interaction

    _ = (ComplianceReview, FollowUpTask, HCPProfile, Interaction)
    Base.metadata.create_all(bind=engine)
    _initialized = True
