@echo off
if not exist "backend\venv" (
    echo Creating virtual environment...
    python -m venv backend\venv
)

call backend\venv\Scripts\activate
pip install -r backend\requirements.txt

echo Starting server...
cd backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
