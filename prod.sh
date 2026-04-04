#!/bin/bash

# CM Assistant Dashboard - PROD MODE
# Starts frontend dev server pointing at the alpha prod backend
# No local backend is started — all API calls proxy to the remote server

set -e

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_DIR="$SCRIPT_DIR/frontend"
PID_FILE="$SCRIPT_DIR/.prod_pids"
PROD_BACKEND_URL="http://10.5.40.136:8000"

# Function to print colored output
print_status() {
    echo -e "${BLUE}[$(date +'%H:%M:%S')]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[$(date +'%H:%M:%S')] ✓${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[$(date +'%H:%M:%S')] ⚠${NC} $1"
}

print_error() {
    echo -e "${RED}[$(date +'%H:%M:%S')] ✗${NC} $1"
}

# Cleanup function
cleanup() {
    print_status "Shutting down services..."
    
    if [ -f "$PID_FILE" ]; then
        while IFS= read -r pid; do
            if kill -0 "$pid" 2>/dev/null; then
                kill "$pid" 2>/dev/null || true
                print_status "Stopped process $pid"
            fi
        done < "$PID_FILE"
        rm "$PID_FILE"
    fi
    
    print_success "All services stopped"
    exit 0
}

# Trap signals for graceful shutdown
trap cleanup SIGINT SIGTERM

# Clear any leftover PID file
rm -f "$PID_FILE"
touch "$PID_FILE"

echo
print_status "============================================"
print_warning "  CM Assistant Dashboard - PROD MODE"
print_warning "  Backend: $PROD_BACKEND_URL"
print_status "============================================"
echo

# Check for git and pull updates if available
if [ -d "$SCRIPT_DIR/.git" ]; then
    print_status "Checking for code updates..."
    if git -C "$SCRIPT_DIR" fetch origin &>/dev/null; then
        if ! git -C "$SCRIPT_DIR" diff --quiet origin/HEAD -- 2>/dev/null; then
            print_warning "Updates available. Pulling latest changes..."
            git -C "$SCRIPT_DIR" pull --ff-only 2>/dev/null || print_warning "Could not auto-pull. Please merge manually."
            print_success "Code updated"
        else
            print_success "Code is up to date"
        fi
    else
        print_warning "Could not check for updates (no internet or no remote)"
    fi
else
    print_warning "Not a git repository - skipping update check"
fi

echo

# Frontend Setup
print_status "======================================"
print_status "Setting up Frontend"
print_status "======================================"
echo

if [ ! -d "$FRONTEND_DIR" ]; then
    print_error "Frontend directory not found at $FRONTEND_DIR"
    exit 1
fi

cd "$FRONTEND_DIR"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed. Please install Node.js to continue."
    exit 1
fi

# Install dependencies if node_modules doesn't exist or package.json changed
if [ ! -d "node_modules" ] || [ "package.json" -nt "node_modules/.package-lock.json" ] 2>/dev/null; then
    print_status "Installing/updating frontend dependencies..."
    if command -v npm &> /dev/null; then
        npm install -q
        print_success "Frontend dependencies installed (npm)"
    elif command -v yarn &> /dev/null; then
        yarn install -q
        print_success "Frontend dependencies installed (yarn)"
    else
        print_error "Neither npm nor yarn found. Please install Node.js."
        exit 1
    fi
else
    print_success "Frontend dependencies are up to date"
fi

print_success "Frontend setup complete"
echo

# Start Frontend (proxying to prod backend)
print_status "======================================"
print_status "Starting Frontend (PROD MODE)"
print_status "======================================"
echo

print_status "Starting Vite Frontend Dev Server..."
print_warning "Proxying API requests to $PROD_BACKEND_URL"

cd "$FRONTEND_DIR"
BACKEND_URL="$PROD_BACKEND_URL" npm run dev &
FRONTEND_PID=$!
echo $FRONTEND_PID >> "$PID_FILE"
print_success "Frontend started (PID: $FRONTEND_PID) - http://localhost:3000"
sleep 2

echo
LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null || hostname -I 2>/dev/null | awk '{print $1}' || echo "<your-ip>")
print_status "============================================"
print_success "Frontend is running in PROD MODE!"
print_status "============================================"
echo
print_status "Frontend:       http://localhost:3000"
print_status "Network:        http://$LOCAL_IP:3000"
print_warning "Prod Backend:   $PROD_BACKEND_URL"
print_status "Prod API Docs:  $PROD_BACKEND_URL/docs"
echo
print_status "Press Ctrl+C to stop"
echo

# Wait for background process
wait
