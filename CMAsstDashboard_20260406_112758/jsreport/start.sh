#!/bin/bash
# Start JsReport report server
# Studio available at http://localhost:5488

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
  echo "Installing JsReport dependencies..."
  npm install
fi

echo "Starting JsReport on http://localhost:5488 ..."
node server.js
