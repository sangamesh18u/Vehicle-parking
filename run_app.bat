@echo off
echo Starting Vehicle Parking Management System...

echo Checking database...
python database.py

echo Starting Flask API Backend...
start "VPMS Backend" /MIN cmd /c "python api.py"

echo Starting Vite React Frontend...
cd web
start "VPMS Frontend" /MIN cmd /c "npm run dev"

echo System Started!
echo API is running on http://localhost:5000
echo Web UI is running on http://localhost:5173
echo Please open http://localhost:5173 in your browser if it doesn't open automatically.
pause
