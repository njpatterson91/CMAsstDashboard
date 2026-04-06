#!/bin/bash

# Database Migration Helper Script
# Makes it easy to run common Alembic commands

set -e

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

# Activate virtual environment
if [ -d "venv" ]; then
    source venv/bin/activate
else
    echo "❌ Virtual environment not found. Run setup first."
    exit 1
fi

print_usage() {
    echo "Usage: ./migrate.sh [command]"
    echo ""
    echo "Commands:"
    echo "  status      - Show current migration status"
    echo "  upgrade     - Apply all pending migrations"
    echo "  downgrade   - Rollback last migration"
    echo "  history     - Show migration history"
    echo "  create      - Create new migration (interactive)"
    echo "  help        - Show this help message"
    echo ""
    echo "Examples:"
    echo "  ./migrate.sh status"
    echo "  ./migrate.sh upgrade"
    echo "  ./migrate.sh create"
}

case "${1:-help}" in
    status)
        echo "🔍 Checking migration status..."
        alembic current -v
        echo ""
        echo "📋 Available migrations:"
        alembic history
        ;;
    
    upgrade)
        echo "⬆️  Applying migrations..."
        alembic upgrade head
        echo "✅ Migrations applied successfully!"
        ;;
    
    downgrade)
        read -p "⚠️  Are you sure you want to rollback the last migration? (yes/no): " confirm
        if [ "$confirm" = "yes" ]; then
            echo "⬇️  Rolling back last migration..."
            alembic downgrade -1
            echo "✅ Rollback complete"
        else
            echo "❌ Rollback cancelled"
        fi
        ;;
    
    history)
        echo "📋 Migration history:"
        alembic history --verbose
        ;;
    
    create)
        read -p "📝 Enter migration description (e.g., 'add_user_status_field'): " description
        if [ -z "$description" ]; then
            echo "❌ Description cannot be empty"
            exit 1
        fi
        echo "🔨 Creating new migration: $description"
        alembic revision --autogenerate -m "$description"
        echo "✅ Migration created! Review it in alembic/versions/ before applying."
        ;;
    
    help|*)
        print_usage
        ;;
esac
