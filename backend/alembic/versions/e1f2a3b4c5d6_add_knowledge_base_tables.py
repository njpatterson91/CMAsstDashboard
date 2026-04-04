"""add knowledge base tables

Revision ID: e1f2a3b4c5d6
Revises: 31deeabbae57
Create Date: 2026-03-10 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "e1f2a3b4c5d6"
down_revision = "31deeabbae57"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ── Categories ────────────────────────────────────────────
    op.create_table(
        "kb_categories",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("name", sa.String(100), nullable=False, unique=True),
        sa.Column("slug", sa.String(120), nullable=False, unique=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("icon", sa.String(50), nullable=True),
        sa.Column("sort_order", sa.Integer(), server_default="0"),
        sa.Column("parent_id", sa.Integer(), sa.ForeignKey("kb_categories.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_kb_categories_slug", "kb_categories", ["slug"])
    op.create_index("ix_kb_categories_parent_id", "kb_categories", ["parent_id"])

    # ── Tags ──────────────────────────────────────────────────
    op.create_table(
        "kb_tags",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("name", sa.String(60), nullable=False, unique=True),
        sa.Column("slug", sa.String(80), nullable=False, unique=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_kb_tags_slug", "kb_tags", ["slug"])

    # ── Articles ──────────────────────────────────────────────
    op.create_table(
        "kb_articles",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("slug", sa.String(280), nullable=False, unique=True),
        sa.Column("summary", sa.String(500), nullable=True),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("content_format", sa.String(20), server_default="markdown"),
        sa.Column("category_id", sa.Integer(), sa.ForeignKey("kb_categories.id", ondelete="SET NULL"), nullable=True),
        sa.Column("status", sa.String(20), server_default="draft"),
        sa.Column("visibility", sa.String(20), server_default="all"),
        sa.Column("is_featured", sa.Boolean(), server_default="0"),
        sa.Column("is_pinned", sa.Boolean(), server_default="0"),
        sa.Column("view_count", sa.Integer(), server_default="0"),
        sa.Column("helpful_count", sa.Integer(), server_default="0"),
        sa.Column("not_helpful_count", sa.Integer(), server_default="0"),
        sa.Column("created_by_user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("updated_by_user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_kb_articles_title", "kb_articles", ["title"])
    op.create_index("ix_kb_articles_slug", "kb_articles", ["slug"])
    op.create_index("ix_kb_articles_status", "kb_articles", ["status"])
    op.create_index("ix_kb_articles_visibility", "kb_articles", ["visibility"])
    op.create_index("ix_kb_articles_category_id", "kb_articles", ["category_id"])
    op.create_index("ix_kb_articles_created_by", "kb_articles", ["created_by_user_id"])
    op.create_index("ix_kb_articles_status_pinned", "kb_articles", ["status", "is_pinned"])
    op.create_index("ix_kb_articles_category_status", "kb_articles", ["category_id", "status"])

    # ── Article ↔ Tag junction ────────────────────────────────
    op.create_table(
        "kb_article_tags",
        sa.Column("article_id", sa.Integer(), sa.ForeignKey("kb_articles.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("tag_id", sa.Integer(), sa.ForeignKey("kb_tags.id", ondelete="CASCADE"), primary_key=True),
    )


def downgrade() -> None:
    op.drop_table("kb_article_tags")
    op.drop_table("kb_articles")
    op.drop_table("kb_tags")
    op.drop_table("kb_categories")
