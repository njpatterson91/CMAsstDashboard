#!/bin/bash

# CM Assistant Dashboard - Debian 13 (Trixie) start script
# This script checks for updates, installs dependencies, and starts both backend and frontend

set -e

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"
PID_FILE="$SCRIPT_DIR/.run_pids"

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

print_status "======================================"
print_status "CM Assistant Dashboard - Starting Up (Debian)"
print_status "======================================"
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

# Backend Setup
print_status "======================================"
print_status "Setting up Backend"
print_status "======================================"
echo

if [ ! -d "$BACKEND_DIR" ]; then
    print_error "Backend directory not found at $BACKEND_DIR"
    exit 1
fi

cd "$BACKEND_DIR"

# Create .env from example if it doesn't exist
if [ ! -f ".env" ] && [ -f ".env.example" ]; then
    print_status "Creating .env from .env.example..."
    cp .env.example .env
    print_success ".env created (using dev defaults)"
fi

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    print_status "Creating Python virtual environment..."
    python3 -m venv venv
    print_success "Virtual environment created"
fi

# Activate virtual environment
source venv/bin/activate

# Install/update dependencies
if [ -f "requirements.txt" ]; then
    print_status "Installing/updating backend dependencies..."
    pip install --upgrade pip setuptools wheel -q
    pip install -r requirements.txt -q --prefer-binary 2>&1 | grep -v "already satisfied" || true
    print_success "Backend dependencies installed"
else
    print_warning "No requirements.txt found in backend directory"
fi

print_success "Backend setup complete"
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
    print_error "Node.js is not installed. Install via: curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt install -y nodejs"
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

# Start Services
print_status "======================================"
print_status "Starting Services"
print_status "======================================"
echo

# Start Backend
print_status "Creating data backup before starting backend..."
cd "$BACKEND_DIR"
./backup_data.sh
print_status "Starting FastAPI Backend..."
source venv/bin/activate
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!
echo $BACKEND_PID >> "$PID_FILE"
print_success "Backend started (PID: $BACKEND_PID) - http://localhost:8000"
sleep 2

# Start Frontend
print_status "Starting Vite Frontend Dev Server..."
cd "$FRONTEND_DIR"
npm run dev &
FRONTEND_PID=$!
echo $FRONTEND_PID >> "$PID_FILE"
print_success "Frontend started (PID: $FRONTEND_PID) - http://localhost:3000"
sleep 2

echo
print_status "======================================"
print_success "All services are running!"
print_status "======================================"
echo
# Get local IP for network access info (Linux)
LOCAL_IP=$(hostname -I 2>/dev/null | awk '{print $1}' || echo "<your-ip>")
print_status "Backend:     http://localhost:8000"
print_status "Frontend:    http://localhost:3000"
print_status "API Docs:    http://localhost:8000/docs"
echo
print_status "Network:     http://$LOCAL_IP:3000"
print_status "Network API: http://$LOCAL_IP:8000"
echo
print_status "Press Ctrl+C to stop all services"
echo

# Wait for all background processes
wait