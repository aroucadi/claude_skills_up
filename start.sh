#!/usr/bin/env bash
# FOUNDRY Quickstart Launcher for macOS / Linux
set -e

if command -v python3 >/dev/null 2>&1; then
    exec python3 quickstart.py
elif command -v python >/dev/null 2>&1; then
    exec python quickstart.py
elif command -v npm >/dev/null 2>&1; then
    echo "Python not found, falling back to npm run dev..."
    npm install && npm run dev
else
    echo "Error: Neither Python 3 nor Node.js was found on PATH."
    echo "Please install Python 3 or Node.js to run FOUNDRY."
    exit 1
fi
