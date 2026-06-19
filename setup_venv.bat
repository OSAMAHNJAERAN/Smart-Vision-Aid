@echo off
REM ============================================
REM Smart Vision Aid — Virtual Environment Setup
REM ============================================
REM Run this script from the project root directory.
REM It creates a virtual environment, activates it,
REM and installs all dependencies.
REM ============================================

echo.
echo ============================================
echo   Smart Vision Aid - Environment Setup
echo ============================================
echo.

REM Check Python is available
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH.
    echo         Please install Python 3.11+ from https://python.org
    pause
    exit /b 1
)

REM Create virtual environment
echo [1/4] Creating virtual environment...
python -m venv venv
if errorlevel 1 (
    echo [ERROR] Failed to create virtual environment.
    pause
    exit /b 1
)

REM Activate virtual environment
echo [2/4] Activating virtual environment...
call venv\Scripts\activate.bat

REM Upgrade pip
echo [3/4] Upgrading pip...
python -m pip install --upgrade pip

REM Install dependencies
echo [4/4] Installing dependencies...
pip install -r requirements.txt
if errorlevel 1 (
    echo [ERROR] Failed to install some dependencies.
    echo         Check your internet connection and try again.
    pause
    exit /b 1
)

echo.
echo ============================================
echo   Setup Complete!
echo ============================================
echo.
echo Next steps:
echo   1. Copy .env.example to .env and add your OpenAI API key:
echo        copy .env.example .env
echo.
echo   2. Run the system on an image:
echo        python main.py --source path\to\image.jpg
echo.
echo   3. Or start the API server:
echo        uvicorn server:app --host 0.0.0.0 --port 8000
echo.
echo NOTE: The YOLO and Depth Anything models will be
echo       downloaded automatically on first run.
echo ============================================
echo.
pause
