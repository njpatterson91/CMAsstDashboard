"""
Knowledge Base API – route handlers.

All business logic lives in ``KBArticleService``, ``KBCategoryService``,
and ``KBTagService``.  Handlers parse request data, call the service,
and serialise the result.
"""
from __future__ import annotations

from fastapi import APIRouter, BackgroundTasks, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app.models.user import User
from app.utils.auth import get_current_user
from app.schemas.knowledge_base import (
    KBArticleCreate,
    KBArticleListItem,
    KBArticleResponse,
    KBArticleUpdate,
    KBCategoryCreate,
    KBCategoryResponse,
    KBCategoryUpdate,
    KBSearchResponse,
    KBTagCreate,
    KBTagResponse,
)
from app.services.knowledge_base_service import (
    KBArticleService,
    KBCategoryService,
    KBTagService,
)

router = APIRouter()


# ═══════════════════════════════════════════════════════════════════
# Categories
# ═══════════════════════════════════════════════════════════════════

@router.get("/categories", response_model=List[KBCategoryResponse])
async def list_categories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return KBCategoryService.list_categories(db)


@router.post("/categories", response_model=KBCategoryResponse)
async def create_category(
    data: KBCategoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return KBCategoryService.create_category(db, data)


@router.put("/categories/{category_id}", response_model=KBCategoryResponse)
async def update_category(
    category_id: int,
    data: KBCategoryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return KBCategoryService.update_category(db, category_id, data)


@router.delete("/categories/{category_id}")
async def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    KBCategoryService.delete(db, category_id)
    return {"detail": "Category deleted"}


# ═══════════════════════════════════════════════════════════════════
# Tags
# ═══════════════════════════════════════════════════════════════════

@router.get("/tags", response_model=List[KBTagResponse])
async def list_tags(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return KBTagService.list_tags(db)


@router.post("/tags", response_model=KBTagResponse)
async def create_tag(
    data: KBTagCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return KBTagService.create_tag(db, data)


@router.delete("/tags/{tag_id}")
async def delete_tag(
    tag_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    KBTagService.delete(db, tag_id)
    return {"detail": "Tag deleted"}


# ═══════════════════════════════════════════════════════════════════
# Articles
# ═══════════════════════════════════════════════════════════════════

@router.get("/articles", response_model=dict)
async def list_articles(
    search: Optional[str] = None,
    status: Optional[str] = None,
    category_id: Optional[int] = None,
    tag_id: Optional[int] = None,
    visibility: Optional[str] = None,
    is_featured: Optional[bool] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List articles with filtering and pagination."""
    # Non-admin users can only see published + "all" visibility articles
    if current_user.role != "admin":
        status = "published"
        visibility = "all"

    articles, total = KBArticleService.list_articles(
        db,
        search=search,
        status=status,
        category_id=category_id,
        tag_id=tag_id,
        visibility=visibility,
        is_featured=is_featured,
        skip=skip,
        limit=limit,
    )
    items = [KBArticleListItem.model_validate(a).model_dump() for a in articles]
    return {"items": items, "total": total, "skip": skip, "limit": limit}


@router.get("/articles/{identifier}", response_model=KBArticleResponse)
async def get_article(
    identifier: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a single article by numeric id or slug."""
    if identifier.isdigit():
        article = KBArticleService.get_by_id(db, int(identifier))
    else:
        article = KBArticleService.get_by_slug(db, identifier)

    # Visibility check for non-admins
    if current_user.role != "admin":
        if article.status != "published" or article.visibility == "admin_only":
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Article not found")

    # Increment view count in background
    KBArticleService.increment_view(db, article.id)

    return article


@router.post("/articles", response_model=KBArticleResponse)
async def create_article(
    data: KBArticleCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    article = KBArticleService.create_article(db, data, current_user)
    # Re-load with relationships for response
    article = KBArticleService.get_by_id(db, article.id)
    background_tasks.add_task(KBArticleService.sync_to_index, article)
    return article


@router.put("/articles/{article_id}", response_model=KBArticleResponse)
async def update_article(
    article_id: int,
    data: KBArticleUpdate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    article = KBArticleService.update_article(db, article_id, data, current_user)
    article = KBArticleService.get_by_id(db, article.id)
    background_tasks.add_task(KBArticleService.sync_to_index, article)
    return article


@router.delete("/articles/{article_id}")
async def delete_article(
    article_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    KBArticleService.delete_article(db, article_id)
    background_tasks.add_task(KBArticleService.remove_from_index, article_id)
    return {"detail": "Article deleted"}


# ── Status transitions ────────────────────────────────────────

@router.post("/articles/{article_id}/publish", response_model=KBArticleResponse)
async def publish_article(
    article_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.schemas.knowledge_base import KBArticleUpdate as _U
    article = KBArticleService.update_article(db, article_id, _U(status="published"), current_user)
    article = KBArticleService.get_by_id(db, article.id)
    background_tasks.add_task(KBArticleService.sync_to_index, article)
    return article


@router.post("/articles/{article_id}/archive", response_model=KBArticleResponse)
async def archive_article(
    article_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.schemas.knowledge_base import KBArticleUpdate as _U
    article = KBArticleService.update_article(db, article_id, _U(status="archived"), current_user)
    article = KBArticleService.get_by_id(db, article.id)
    background_tasks.add_task(KBArticleService.sync_to_index, article)
    return article


# ── Search ────────────────────────────────────────────────────

@router.get("/search", response_model=KBSearchResponse)
async def search_articles(
    q: str = Query(..., min_length=1, max_length=200),
    status: Optional[str] = None,
    category_id: Optional[int] = None,
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Full-text search across articles (Meilisearch or SQL fallback)."""
    visibility = None if current_user.role == "admin" else "all"
    if current_user.role != "admin":
        status = "published"

    result = await KBArticleService.search_articles(
        db,
        q,
        status=status,
        category_id=category_id,
        visibility=visibility,
        offset=offset,
        limit=limit,
    )
    return KBSearchResponse(
        hits=result["hits"],
        total=result["total"],
        query=q,
        processing_time_ms=result.get("processing_time_ms"),
    )


# ── Reindex (admin only) ─────────────────────────────────────

@router.post("/reindex")
async def reindex_all(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "admin":
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Admin only")
    count = await KBArticleService.reindex_all(db)
    return {"detail": f"Re-indexed {count} articles"}
