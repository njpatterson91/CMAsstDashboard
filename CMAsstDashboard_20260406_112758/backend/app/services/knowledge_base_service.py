"""
Knowledge Base Service – business logic for articles, categories, and tags.

Extends ``CRUDBase`` for standard operations and adds slug handling,
tag association, search-index sync, and filtered listing.
"""
from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Any, List, Optional

from fastapi import HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.models.knowledge_base import KBArticle, KBCategory, KBTag
from app.models.user import User
from app.schemas.knowledge_base import (
    KBArticleCreate,
    KBArticleUpdate,
    KBCategoryCreate,
    KBCategoryUpdate,
    KBTagCreate,
    _slugify,
)
from app.services.base import CRUDBase
from app.services.search_service import (
    SearchProvider,
    SqliteFallbackProvider,
    article_to_document,
    get_search_provider,
)


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _unique_slug(db: Session, base_slug: str, model, exclude_id: Optional[int] = None) -> str:
    """Ensure slug uniqueness by appending -2, -3, etc. if needed."""
    slug = base_slug
    counter = 1
    while True:
        query = db.query(model).filter(model.slug == slug)
        if exclude_id is not None:
            query = query.filter(model.id != exclude_id)
        if query.first() is None:
            return slug
        counter += 1
        slug = f"{base_slug}-{counter}"


# ═══════════════════════════════════════════════════════════════════
# Category service
# ═══════════════════════════════════════════════════════════════════

class KBCategoryService(CRUDBase[KBCategory, KBCategoryCreate, KBCategoryUpdate]):
    model = KBCategory

    @classmethod
    def list_categories(cls, db: Session) -> List[KBCategory]:
        return (
            db.query(KBCategory)
            .options(joinedload(KBCategory.children))
            .order_by(KBCategory.sort_order, KBCategory.name)
            .all()
        )

    @classmethod
    def create_category(cls, db: Session, data: KBCategoryCreate) -> KBCategory:
        slug = _unique_slug(db, data.slug or _slugify(data.name), KBCategory)
        cat = KBCategory(
            name=data.name,
            slug=slug,
            description=data.description,
            icon=data.icon,
            sort_order=data.sort_order,
            parent_id=data.parent_id,
        )
        db.add(cat)
        db.commit()
        db.refresh(cat)
        return cat

    @classmethod
    def update_category(cls, db: Session, category_id: int, data: KBCategoryUpdate) -> KBCategory:
        cat = cls.get_or_404(db, category_id, "Category")
        for field, value in data.model_dump(exclude_unset=True).items():
            if field == "slug" and value:
                value = _unique_slug(db, value, KBCategory, exclude_id=category_id)
            setattr(cat, field, value)
        db.commit()
        db.refresh(cat)
        return cat


# ═══════════════════════════════════════════════════════════════════
# Tag service
# ═══════════════════════════════════════════════════════════════════

class KBTagService(CRUDBase[KBTag, KBTagCreate, KBTagCreate]):
    model = KBTag

    @classmethod
    def list_tags(cls, db: Session) -> List[KBTag]:
        return db.query(KBTag).order_by(KBTag.name).all()

    @classmethod
    def create_tag(cls, db: Session, data: KBTagCreate) -> KBTag:
        slug = _unique_slug(db, data.slug or _slugify(data.name), KBTag)
        tag = KBTag(name=data.name, slug=slug)
        db.add(tag)
        db.commit()
        db.refresh(tag)
        return tag

    @classmethod
    def get_or_create_tags(cls, db: Session, tag_ids: list[int]) -> list[KBTag]:
        if not tag_ids:
            return []
        tags = db.query(KBTag).filter(KBTag.id.in_(tag_ids)).all()
        found_ids = {t.id for t in tags}
        missing = set(tag_ids) - found_ids
        if missing:
            raise HTTPException(
                status_code=400,
                detail=f"Tag IDs not found: {sorted(missing)}",
            )
        return tags


# ═══════════════════════════════════════════════════════════════════
# Article service
# ═══════════════════════════════════════════════════════════════════

class KBArticleService(CRUDBase[KBArticle, KBArticleCreate, KBArticleUpdate]):
    model = KBArticle

    # ── Reads ─────────────────────────────────────────────────

    @classmethod
    def _base_query(cls, db: Session):
        return (
            db.query(KBArticle)
            .filter(KBArticle.is_deleted == False)  # noqa: E712
            .options(
                joinedload(KBArticle.tags),
                joinedload(KBArticle.category),
                joinedload(KBArticle.created_by),
                joinedload(KBArticle.updated_by),
            )
        )

    @classmethod
    def get_by_id(cls, db: Session, article_id: int) -> KBArticle:
        article = cls._base_query(db).filter(KBArticle.id == article_id).first()
        if article is None:
            raise HTTPException(status_code=404, detail="Article not found")
        return article

    @classmethod
    def get_by_slug(cls, db: Session, slug: str) -> KBArticle:
        article = cls._base_query(db).filter(KBArticle.slug == slug).first()
        if article is None:
            raise HTTPException(status_code=404, detail="Article not found")
        return article

    @classmethod
    def list_articles(
        cls,
        db: Session,
        *,
        search: Optional[str] = None,
        status: Optional[str] = None,
        category_id: Optional[int] = None,
        tag_id: Optional[int] = None,
        visibility: Optional[str] = None,
        is_featured: Optional[bool] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> tuple[List[KBArticle], int]:
        """Return (articles, total_count) with optional filtering."""
        query = cls._base_query(db)

        if status:
            query = query.filter(KBArticle.status == status)
        if category_id is not None:
            query = query.filter(KBArticle.category_id == category_id)
        if visibility:
            query = query.filter(KBArticle.visibility == visibility)
        if is_featured is not None:
            query = query.filter(KBArticle.is_featured == is_featured)
        if tag_id is not None:
            query = query.filter(KBArticle.tags.any(KBTag.id == tag_id))
        if search:
            like = f"%{search}%"
            query = query.filter(
                or_(
                    KBArticle.title.ilike(like),
                    KBArticle.summary.ilike(like),
                    KBArticle.content.ilike(like),
                )
            )

        total = query.count()
        articles = (
            query
            .order_by(KBArticle.is_pinned.desc(), KBArticle.updated_at.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )
        return articles, total

    # ── Writes ────────────────────────────────────────────────

    @classmethod
    def create_article(
        cls,
        db: Session,
        data: KBArticleCreate,
        user: User,
    ) -> KBArticle:
        slug = _unique_slug(db, data.slug or _slugify(data.title), KBArticle)
        tags = KBTagService.get_or_create_tags(db, data.tag_ids)
        now = _utcnow()

        article = KBArticle(
            title=data.title,
            slug=slug,
            summary=data.summary,
            content=data.content,
            category_id=data.category_id,
            status=data.status,
            visibility=data.visibility,
            is_featured=data.is_featured,
            is_pinned=data.is_pinned,
            created_by_user_id=user.id,
            updated_by_user_id=user.id,
            created_at=now,
            updated_at=now,
        )
        if data.status == "published":
            article.published_at = now

        article.tags = tags
        db.add(article)
        db.commit()
        db.refresh(article)
        return article

    @classmethod
    def update_article(
        cls,
        db: Session,
        article_id: int,
        data: KBArticleUpdate,
        user: User,
    ) -> KBArticle:
        article = cls.get_by_id(db, article_id)
        update_data = data.model_dump(exclude_unset=True)
        tag_ids = update_data.pop("tag_ids", None)

        for field, value in update_data.items():
            if field == "slug" and value:
                value = _unique_slug(db, value, KBArticle, exclude_id=article_id)
            setattr(article, field, value)

        article.updated_by_user_id = user.id

        if data.status == "published" and article.published_at is None:
            article.published_at = _utcnow()

        if tag_ids is not None:
            article.tags = KBTagService.get_or_create_tags(db, tag_ids)

        db.commit()
        db.refresh(article)
        return article

    @classmethod
    def delete_article(cls, db: Session, article_id: int) -> None:
        article = cls.get_or_404(db, article_id, "Article")
        article.soft_delete()
        db.commit()

    @classmethod
    def increment_view(cls, db: Session, article_id: int) -> None:
        article = cls.get_or_404(db, article_id, "Article")
        article.view_count = (article.view_count or 0) + 1
        db.commit()

    # ── Search index helpers ──────────────────────────────────

    @classmethod
    def _article_to_doc(cls, article: KBArticle) -> dict:
        return article_to_document({
            "id": article.id,
            "title": article.title,
            "slug": article.slug,
            "summary": article.summary,
            "content": article.content,
            "status": article.status,
            "visibility": article.visibility,
            "category_id": article.category_id,
            "category_name": article.category.name if article.category else None,
            "tags": [t.name for t in article.tags],
            "is_featured": article.is_featured,
            "is_pinned": article.is_pinned,
            "view_count": article.view_count,
            "created_at": article.created_at,
            "updated_at": article.updated_at,
        })

    @classmethod
    async def sync_to_index(cls, article: KBArticle) -> None:
        provider = get_search_provider()
        await provider.index_article(cls._article_to_doc(article))

    @classmethod
    async def remove_from_index(cls, article_id: int) -> None:
        provider = get_search_provider()
        await provider.remove_article(article_id)

    @classmethod
    async def reindex_all(cls, db: Session) -> int:
        articles, _ = cls.list_articles(db, limit=100_000)
        docs = [cls._article_to_doc(a) for a in articles]
        provider = get_search_provider()
        await provider.reindex_all(docs)
        return len(docs)

    @classmethod
    async def search_articles(
        cls,
        db: Session,
        query: str,
        *,
        status: Optional[str] = None,
        category_id: Optional[int] = None,
        visibility: Optional[str] = None,
        offset: int = 0,
        limit: int = 20,
    ) -> dict:
        """
        Try Meilisearch first; fall back to SQL LIKE if the provider
        is the SQLite stub.
        """
        provider = get_search_provider()

        if isinstance(provider, SqliteFallbackProvider):
            # Do DB-level search when Meilisearch is unavailable
            articles, total = cls.list_articles(
                db,
                search=query,
                status=status,
                category_id=category_id,
                visibility=visibility,
                skip=offset,
                limit=limit,
            )
            hits = []
            for a in articles:
                hits.append({
                    "id": a.id,
                    "title": a.title,
                    "slug": a.slug,
                    "summary": a.summary,
                    "snippet": (a.content[:200] + "…") if a.content and len(a.content) > 200 else a.content,
                    "status": a.status,
                    "tags": [t.name for t in a.tags],
                    "category_name": a.category.name if a.category else None,
                    "updated_at": a.updated_at.isoformat() if a.updated_at else None,
                })
            return {"hits": hits, "total": total, "processing_time_ms": 0}

        filters: dict[str, Any] = {}
        if status:
            filters["status"] = status
        if category_id is not None:
            filters["category_id"] = str(category_id)
        if visibility:
            filters["visibility"] = visibility

        return await provider.search(
            query,
            filters=filters,
            sort="updated_at:desc",
            offset=offset,
            limit=limit,
        )
