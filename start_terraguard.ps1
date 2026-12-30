# Start TerraGuard Backend (FastAPI) and Frontend (Vite)
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Write-Host "Starting TerraGuard Backend on http://127.0.0.1:8000 ..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"

Write-Host "Starting TerraGuard Frontend on http://localhost:5173 ..."
$env:PATH = "C:\Program Files\nodejs;$env:PATH"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:PATH = 'C:\Program Files\nodejs;' + `$env:PATH; cd '$root\frontend'; & 'C:\Program Files\nodejs\npm.cmd' run dev"
