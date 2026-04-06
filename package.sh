#!/bin/bash

# CM Assistant Dashboard — Deployment Packager
# Creates a clean source-only folder for transferring to an air-gapped machine.
# Excludes: node_modules, venv, .venv, data/, data_backups/, __pycache__,
#           .db files, logs/, .git/, dist/, .env files, photos, PDFs, etc.
#
# Usage: ./package.sh [output_name]
#   output_name — optional folder/zip name (default: CMAsstDashboard_YYYYMMDD_HHMMSS)

set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TIMESTAMP=$(date +'%Y%m%d_%H%M%S')
PACKAGE_NAME="${1:-CMAsstDashboard_${TIMESTAMP}}"
OUTPUT_DIR="${SCRIPT_DIR}/${PACKAGE_NAME}"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE} CM Assistant — Deployment Packager${NC}"
echo -e "${BLUE}========================================${NC}"
echo

# Prevent overwriting an existing package
if [ -d "$OUTPUT_DIR" ] || [ -f "${OUTPUT_DIR}.zip" ]; then
    echo -e "${RED}Error: ${PACKAGE_NAME} already exists. Choose a different name or delete it first.${NC}"
    exit 1
fi

echo -e "${BLUE}Source:${NC}  $SCRIPT_DIR"
echo -e "${BLUE}Output:${NC}  $OUTPUT_DIR"
echo

# Use rsync to copy source files, excluding everything that shouldn't ship
echo -e "${YELLOW}Copying source files...${NC}"

rsync -a \
    --exclude='node_modules' \
    --exclude='venv' \
    --exclude='.venv' \
    --exclude='__pycache__' \
    --exclude='.pytest_cache' \
    --exclude='.git' \
    --exclude='.DS_Store' \
    --exclude='data/' \
    --exclude='data_backups/' \
    --exclude='logs/' \
    --exclude='dist/' \
    --exclude='.vite/' \
    --exclude='.env' \
    --exclude='*.db' \
    --exclude='*.sqlite3' \
    --exclude='*.pyc' \
    --exclude='*.pyo' \
    --exclude='*.egg-info' \
    --exclude='.run_pids' \
    --exclude='.prod_pids' \
    --exclude='*.log' \
    --exclude='*.tmp' \
    --exclude='CMAsstDashboard_*' \
    --exclude='jsreport/data/' \
    --exclude='jsreport/data.bak/' \
    --exclude='jsreport/logs/' \
    --exclude='jsreport/node_modules/' \
    "$SCRIPT_DIR/" "$OUTPUT_DIR/"

# Re-create empty data directories so the app can start without errors
echo -e "${YELLOW}Creating empty data directory structure...${NC}"
mkdir -p "$OUTPUT_DIR/data/archived_pdfs"
mkdir -p "$OUTPUT_DIR/data/photos"
mkdir -p "$OUTPUT_DIR/data/processing_pdfs"
mkdir -p "$OUTPUT_DIR/data/temp_pdfs"
mkdir -p "$OUTPUT_DIR/data/writeup_pdfs"
mkdir -p "$OUTPUT_DIR/logs"
mkdir -p "$OUTPUT_DIR/jsreport/data"
mkdir -p "$OUTPUT_DIR/jsreport/logs"

# Summary
echo
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN} Package created successfully${NC}"
echo -e "${GREEN}========================================${NC}"
echo

PKG_SIZE=$(du -sh "$OUTPUT_DIR" | cut -f1)
FILE_COUNT=$(find "$OUTPUT_DIR" -type f | wc -l | tr -d ' ')
echo -e "${BLUE}Package size:${NC}  $PKG_SIZE"
echo -e "${BLUE}File count:${NC}   $FILE_COUNT files"
echo -e "${BLUE}Location:${NC}     $OUTPUT_DIR"
echo

# Offer to zip
echo -e "${YELLOW}Create a .zip for easier transfer? [Y/n]${NC}"
read -r REPLY
if [[ ! "$REPLY" =~ ^[Nn]$ ]]; then
    echo -e "${YELLOW}Compressing...${NC}"
    cd "$SCRIPT_DIR"
    zip -r -q "${PACKAGE_NAME}.zip" "$PACKAGE_NAME"
    ZIP_SIZE=$(du -sh "${PACKAGE_NAME}.zip" | cut -f1)
    echo -e "${GREEN}Zip created:${NC} ${PACKAGE_NAME}.zip ($ZIP_SIZE)"
    echo
    echo -e "${YELLOW}Remove the uncompressed folder? [Y/n]${NC}"
    read -r REPLY2
    if [[ ! "$REPLY2" =~ ^[Nn]$ ]]; then
        rm -rf "$OUTPUT_DIR"
        echo -e "${GREEN}Folder removed. Only .zip remains.${NC}"
    fi
fi

echo
echo -e "${GREEN}Done!${NC} On the target machine:"
echo -e "  1. Copy the folder (or unzip) to the target location"
echo -e "  2. Run ${BLUE}./run.sh${NC} — it will install pip/npm deps and start everything"
echo -e "     (Python 3.13 and Node.js must already be installed on the target)"
echo -e "  3. Your existing data/ folder on the target is untouched"
