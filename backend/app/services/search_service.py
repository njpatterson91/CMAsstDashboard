"""
Search service abstraction for the Knowledge Base.

Provides a ``SearchProvider`` protocol so the indexing backend can be
swapped between Meilisearch and a simple SQLite LIKE fallback without
touching calling code.

Usage:
    from app.services.search_service import get_search_provider
    search = get_search_provider()
    await search.index_article(article_dict)
    results = await search.search("query", filters={"status": "published"})
"""
from __future__ import annotations

import logging
from abc import ABC, abstractmethod
from typing import Any, Optional

from app.config import MEILISEARCH_API_KEY, MEILISEARCH_ENABLED, MEILISEARCH_URL

logger = logging.getLogger(__name__)

KB_INDEX_NAME = "kb_articles"

# Meilisearch-indexed fields and their searchable / filterable roles
_SEARCHABLE_ATTRS = ["title", "summary", "content", "tags", "category_name"]
_FILTERABLE_ATTRS = ["status", "visibility", "category_id", "tags", "is_featured", "is_pinned"]
_SORTABLE_ATTRS = ["updated_at", "created_at", "title", "view_count"]


def article_to_document(article: dict) -> dict:
    """Normalise an article dict into the shape expected by the search index."""
    return {
        "id": article["id"],
        "title": article.get("title", ""),
        "slug": article.get("slug", ""),
        "summary": article.get("summary") or "",
        "content": article.get("content", ""),
        "status": article.get("status", "draft"),
        "visibility": article.get("visibility", "all"),
        "category_id": article.get("category_id"),
        "category_name": article.get("category_name") or "",
        "tags": article.get("tags", []),
        "is_featured": article.get("is_featured", False),
        "is_pinned": article.get("is_pinned", False),
        "view_count": article.get("view_count", 0),
        "created_at": _ts(article.get("created_at")),
        "updated_at": _ts(article.get("updated_at")),
    }


def _ts(val: Any) -> Optional[int]:
    """Convert a datetime to a unix timestamp (Meilisearch requirement)."""
    if val is None:
        return None
    if isinstance(val, (int, float)):
        return int(val)
    try:
        return int(val.timestamp())
    except Exception:
        return None


# ═══════════════════════════════════════════════════════════════════
# Abstract provider
# ═══════════════════════════════════════════════════════════════════

class SearchProvider(ABC):
    """Interface every search backend must implement."""

    @abstractmethod
    async def index_article(self, doc: dict) -> None: ...

    @abstractmethod
    async def remove_article(self, article_id: int) -> None: ...

    @abstractmethod
    async def search(
        self,
        query: str,
        *,
        filters: Optional[dict[str, Any]] = None,
        sort: Optional[str] = None,
        offset: int = 0,
        limit: int = 20,
    ) -> dict:
        """Return ``{"hits": [...], "total": int, "processing_time_ms": int}``."""

    @abstractmethod
    async def reindex_all(self, documents: list[dict]) -> None:
        """Drop + re-create index from a full list of article dicts."""


# ═══════════════════════════════════════════════════════════════════
# Meilisearch provider
# ═══════════════════════════════════════════════════════════════════

class MeilisearchProvider(SearchProvider):
    def __init__(self) -> None:
        import meilisearch

        self._client = meilisearch.Client(MEILISEARCH_URL, MEILISEARCH_API_KEY)
        self._ensure_index()

    def _ensure_index(self) -> None:
        try:
            self._client.create_index(KB_INDEX_NAME, {"primaryKey": "id"})
        except Exception:
            pass  # index already exists
        idx = self._client.index(KB_INDEX_NAME)
        idx.update_searchable_attributes(_SEARCHABLE_ATTRS)
        idx.update_filterable_attributes(_FILTERABLE_ATTRS)
        idx.update_sortable_attributes(_SORTABLE_ATTRS)

    async def index_article(self, doc: dict) -> None:
        self._client.index(KB_INDEX_NAME).add_documents([doc])

    async def remove_article(self, article_id: int) -> None:
        self._client.index(KB_INDEX_NAME).delete_document(article_id)

    async def search(
        self,
        query: str,
        *,
        filters: Optional[dict[str, Any]] = None,
        sort: Optional[str] = None,
        offset: int = 0,
        limit: int = 20,
    ) -> dict:
        params: dict[str, Any] = {
            "offset": offset,
            "limit": limit,
            "attributesToHighlight": ["title", "summary", "content"],
            "highlightPreTag": "<mark>",
            "highlightPostTag": "</mark>",
            "attributesToCrop": ["content"],
            "cropLength": 200,
        }

        filter_parts: list[str] = []
        if filters:
            for key, val in filters.items():
                if val is None:
                    continue
                if isinstance(val, list):
                    or_parts = " OR ".join(f'{key} = "{v}"' for v in val)
                    filter_parts.append(f"({or_parts})")
                else:
                    filter_parts.append(f'{key} = "{val}"')
        if filter_parts:
            params["filter"] = " AND ".join(filter_parts)

        if sort:
            params["sort"] = [sort]

        result = self._client.index(KB_INDEX_NAME).search(query, params)

        hits = []
        for hit in result.get("hits", []):
            formatted = hit.get("_formatted", {})
            hits.append({
                "id": hit["id"],
                "title": hit.get("title", ""),
                "slug": hit.get("slug", ""),
                "summary": hit.get("summary"),
                "snippet": formatted.get("content", ""),
                "status": hit.get("status", ""),
                "tags": hit.get("tags", []),
                "category_name": hit.get("category_name"),
                "updated_at": hit.get("updated_at"),
            })

        return {
            "hits": hits,
            "total": result.get("estimatedTotalHits", len(hits)),
            "processing_time_ms": result.get("processingTimeMs", 0),
        }

    async def reindex_all(self, documents: list[dict]) -> None:
        idx = self._client.index(KB_INDEX_NAME)
        idx.delete_all_documents()
        if documents:
            idx.add_documents(documents)


# ═══════════════════════════════════════════════════════════════════
# SQLite fallback (no extra infrastructure needed)
# ═══════════════════════════════════════════════════════════════════

class SqliteFallbackProvider(SearchProvider):
    """
    Uses the existing SQLAlchemy session to do LIKE-based search.
    This avoids any external dependency but offers no typo-tolerance
    or relevance ranking.
    """

    async def index_article(self, doc: dict) -> None:
        pass  # no-op — data lives in the DB already

    async def remove_article(self, article_id: int) -> None:
        pass

    async def search(
        self,
        query: str,
        *,
        filters: Optional[dict[str, Any]] = None,
        sort: Optional[str] = None,
        offset: int = 0,
        limit: int = 20,
    ) -> dict:
        # Actual search is delegated to KBArticleService.list_articles
        # which does LIKE filtering. This method is only called when
        # Meilisearch is unavailable — see knowledge_base_service.py.
        return {"hits": [], "total": 0, "processing_time_ms": 0}

    async def reindex_all(self, documents: list[dict]) -> None:
        pass


# ═══════════════════════════════════════════════════════════════════
# Factory / singleton
# ═══════════════════════════════════════════════════════════════════

_provider: Optional[SearchProvider] = None


def get_search_provider() -> SearchProvider:
    global _provider
    if _provider is not None:
        return _provider

    if MEILISEARCH_ENABLED:
        try:
            _provider = MeilisearchProvider()
            logger.info("Meilisearch search provider initialized (%s)", MEILISEARCH_URL)
        except Exception as exc:
            logger.warning("Meilisearch unavailable, falling back to SQLite: %s", exc)
            _provider = SqliteFallbackProvider()
    else:
        logger.info("Meilisearch disabled — using SQLite fallback search")
        _provider = SqliteFallbackProvider()

    return _provider
