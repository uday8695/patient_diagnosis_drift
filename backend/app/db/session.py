from sqlalchemy.ext.asyncio import AsyncEngine, async_sessionmaker, create_async_engine

from app.core.settings import settings

engine: AsyncEngine = create_async_engine(settings.database_url, future=True, echo=False)
async_session: async_sessionmaker = async_sessionmaker(engine, expire_on_commit=False)


async def init_db() -> None:
    # Lightweight init for MVP: create tables if missing.
    # For production, use Alembic migrations instead.
    from app.db.base import Base
    from app.db import models  # noqa: F401

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
