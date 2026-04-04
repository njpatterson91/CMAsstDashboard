"""
Generic CRUD service base class.

Provides standard create/read/update/delete operations that most entities
share, so individual services only need to implement entity-specific logic.
"""
from typing import Generic, TypeVar, Type, Optional, List, Any
from sqlalchemy.orm import Session
from fastapi import HTTPException
from pydantic import BaseModel

from app.models.mixins import SoftDeleteMixin
from app.utils.audit_log import log_action

ModelType = TypeVar("ModelType")
CreateSchemaType = TypeVar("CreateSchemaType", bound=BaseModel)
UpdateSchemaType = TypeVar("UpdateSchemaType", bound=BaseModel)


def _has_soft_delete(model: type) -> bool:
    """Check if a model class uses the SoftDeleteMixin."""
    return issubclass(model, SoftDeleteMixin)


class CRUDBase(Generic[ModelType, CreateSchemaType, UpdateSchemaType]):
    """
    Base class with default CRUD operations.

    Subclass and set ``model`` to the SQLAlchemy model class:

        class SIRService(CRUDBase[SIR, SIRCreate, SIRUpdate]):
            model = SIR
    """

    model: Type[ModelType]

    # ------------------------------------------------------------------
    # Read
    # ------------------------------------------------------------------
    @classmethod
    def get(
        cls, db: Session, id: int, *, include_deleted: bool = False
    ) -> Optional[ModelType]:
        query = db.query(cls.model).filter(cls.model.id == id)
        if not include_deleted and _has_soft_delete(cls.model):
            query = query.filter(cls.model.is_deleted == False)  # noqa: E712
        return query.first()

    @classmethod
    def get_or_404(
        cls, db: Session, id: int, label: Optional[str] = None, *, include_deleted: bool = False
    ) -> ModelType:
        obj = cls.get(db, id, include_deleted=include_deleted)
        if obj is None:
            name = label or cls.model.__name__
            raise HTTPException(status_code=404, detail=f"{name} not found")
        return obj

    @classmethod
    def list(
        cls,
        db: Session,
        *,
        skip: int = 0,
        limit: int = 100,
        order_by: Any = None,
        filters: Optional[List] = None,
        include_deleted: bool = False,
    ) -> List[ModelType]:
        query = db.query(cls.model)
        if not include_deleted and _has_soft_delete(cls.model):
            query = query.filter(cls.model.is_deleted == False)  # noqa: E712
        if filters:
            for f in filters:
                query = query.filter(f)
        if order_by is not None:
            query = query.order_by(order_by)
        return query.offset(skip).limit(limit).all()

    # ------------------------------------------------------------------
    # Create
    # ------------------------------------------------------------------
    @classmethod
    def create(cls, db: Session, schema: CreateSchemaType, *, user_id: int | None = None, username: str | None = None) -> ModelType:
        obj = cls.model(**schema.model_dump())
        db.add(obj)
        db.flush()  # get the id before logging
        log_action(
            db,
            entity_type=cls.model.__name__,
            entity_id=obj.id,
            action="create",
            user_id=user_id,
            username=username,
            changes=schema.model_dump(),
        )
        db.commit()
        db.refresh(obj)
        return obj

    # ------------------------------------------------------------------
    # Update
    # ------------------------------------------------------------------
    @classmethod
    def update(
        cls,
        db: Session,
        id: int,
        schema: UpdateSchemaType,
        *,
        user_id: int | None = None,
        username: str | None = None,
    ) -> ModelType:
        obj = cls.get_or_404(db, id)
        update_data = schema.model_dump(exclude_unset=True)
        old_values = {k: getattr(obj, k, None) for k in update_data}
        for field, value in update_data.items():
            setattr(obj, field, value)
        changes = {k: {"old": old_values[k], "new": v} for k, v in update_data.items() if old_values[k] != v}
        if changes:
            log_action(
                db,
                entity_type=cls.model.__name__,
                entity_id=obj.id,
                action="update",
                user_id=user_id,
                username=username,
                changes=changes,
            )
        db.commit()
        db.refresh(obj)
        return obj

    # ------------------------------------------------------------------
    # Delete (soft if model supports it, hard otherwise)
    # ------------------------------------------------------------------
    @classmethod
    def delete(cls, db: Session, id: int, *, user_id: int | None = None, username: str | None = None) -> None:
        obj = cls.get_or_404(db, id)
        log_action(
            db,
            entity_type=cls.model.__name__,
            entity_id=obj.id,
            action="delete",
            user_id=user_id,
            username=username,
        )
        if _has_soft_delete(cls.model):
            obj.soft_delete(user_id)
        else:
            db.delete(obj)
        db.commit()
