#!/bin/bash

# Start Backend with Automatic Data Backup
# Runs backup before starting the development server

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   Starting Backend with Backup         ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

# Run backup
echo -e "${YELLOW}Step 1: Creating data backup...${NC}"
./backup_data.sh

if [ $? -ne 0 ]; then
    echo -e "${YELLOW}⚠️  Warning: Backup failed, but continuing...${NC}"
    echo ""
fi

# Start the server
echo -e "${YELLOW}Step 2: Starting development server...${NC}"
echo ""

# Activate virtual environment and start uvicorn
source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
