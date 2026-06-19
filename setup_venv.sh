#!/usr/bin/env bash
# ============================================
# Smart Vision Aid — Virtual Environment Setup
# ============================================
# Run this script from the project root directory.
# It creates a virtual environment, activates it,
# and installs all dependencies.
# ============================================

set -e

echo ""
echo "============================================"
echo "  Smart Vision Aid - Environment Setup"
echo "============================================"
echo ""

# Check Python is available
if ! command -v python3 &> /dev/null; then
    echo "[ERROR] python3 is not installed or not in PATH."
    echo "        Please install Python 3.11+ first."
    exit 1
fi

# Create virtual environment
echo "[1/4] Creating virtual environment..."
python3 -m venv venv

# Activate virtual environment
echo "[2/4] Activating virtual environment..."
source venv/bin/activate

# Upgrade pip
echo "[3/4] Upgrading pip..."
pip install --upgrade pip

# Install dependencies
echo "[4/4] Installing dependencies..."
pip install -r requirements.txt

echo ""
echo "============================================"
echo "  Setup Complete!"
echo "============================================"
echo ""
echo "Next steps:"
echo "  1. Copy .env.example to .env and add your OpenAI API key:"
echo "       cp .env.example .env"
echo ""
echo "  2. Activate the environment (if not already):"
echo "       source venv/bin/activate"
echo ""
echo "  3. Run the system on an image:"
echo "       python main.py --source path/to/image.jpg"
echo ""
echo "  4. Or start the API server:"
echo "       uvicorn server:app --host 0.0.0.0 --port 8000"
echo ""
echo "NOTE: The YOLO and Depth Anything models will be"
echo "      downloaded automatically on first run."
echo "============================================"
echo ""
