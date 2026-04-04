#!/bin/bash

# Backup Data Folder Script
# Creates timestamped backups of the data folder before backend changes

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
DATA_DIR="$PROJECT_ROOT/data"
BACKUP_DIR="$PROJECT_ROOT/data_backups"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Generate timestamp
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_NAME="data_backup_$TIMESTAMP"
BACKUP_PATH="$BACKUP_DIR/$BACKUP_NAME"

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║     Data Folder Backup Utility         ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

# Check if data directory exists
if [ ! -d "$DATA_DIR" ]; then
    echo -e "${YELLOW}⚠️  Warning: Data directory not found at $DATA_DIR${NC}"
    exit 1
fi

echo -e "${BLUE}📦 Creating backup...${NC}"
echo -e "   Source: $DATA_DIR"
echo -e "   Destination: $BACKUP_PATH"
echo ""

# Create backup using rsync for efficiency
if command -v rsync >/dev/null 2>&1; then
    rsync -a --quiet "$DATA_DIR/" "$BACKUP_PATH/"
else
    # Fallback to cp if rsync not available
    cp -R "$DATA_DIR" "$BACKUP_PATH"
fi

# Verify backup was created
if [ -d "$BACKUP_PATH" ]; then
    BACKUP_SIZE=$(du -sh "$BACKUP_PATH" | cut -f1)
    echo -e "${GREEN}✅ Backup created successfully!${NC}"
    echo -e "   Backup: $BACKUP_NAME"
    echo -e "   Size: $BACKUP_SIZE"
    echo ""
    
    # Count and show existing backups
    BACKUP_COUNT=$(ls -1 "$BACKUP_DIR" | wc -l | tr -d ' ')
    echo -e "${BLUE}📊 Total backups: $BACKUP_COUNT${NC}"
    
    # Clean up old backups if more than 10
    if [ "$BACKUP_COUNT" -gt 10 ]; then
        echo -e "${YELLOW}🧹 Cleaning up old backups (keeping 10 most recent)...${NC}"
        cd "$BACKUP_DIR"
        ls -t | tail -n +11 | xargs rm -rf
        echo -e "${GREEN}✅ Cleanup complete${NC}"
    fi
    
    echo ""
    echo -e "${GREEN}Backup location: $BACKUP_DIR${NC}"
else
    echo -e "${YELLOW}❌ Backup failed${NC}"
    exit 1
fi
