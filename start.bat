@echo off
chcp 65001 >nul
title SmartTravel AI-ERP - Khoi chay He thong Docker Desktop

echo ============================================================================
echo   SMARTTRAVEL AI-ERP - HE THONG QUAN TRI CONG TY LU HANH THONG MINH
echo   CEO: Pham Minh Duong ^| COO: Huynh Tuan Anh ^| 5 AI Department Agents
echo ============================================================================
echo.

echo [1/4] Kiem tra trang thai Docker Desktop...
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo [LOI] Docker Desktop chua duoc khoi dong!
    echo Vui long mo ung dung Docker Desktop tren Windows, cho den khi Engine san sang roi chay lai start.bat.
    pause
    exit /b 1
)

if not exist ".env" (
    echo [2/4] Khoi tao file cau hinh .env tu .env.example...
    copy /Y ".env.example" ".env" >nul
) else (
    echo [2/4] Da tim thay file cau hinh .env hien co.
)

echo [3/4] Dang dong goi va khoi chay container (Frontend :5100, Backend :8100)...
docker compose up -d --build
if %errorlevel% neq 0 (
    echo [LOI] Qua trinh khoi chay Docker Compose gap su co. Vui long kiem tra log!
    pause
    exit /b 1
)

echo [4/4] He thong da san sang! Dang mo trinh duyet tai http://localhost:5100 ...
timeout /t 2 /nobreak >nul
start http://localhost:5100

echo.
echo ============================================================================
echo   TRUY CAP GIAO DIEN WEB  : http://localhost:5100
echo   TAI LIEU API SWAGGER    : http://localhost:8100/docs
echo   DUNG HE THONG           : docker compose stop
echo ============================================================================
pause
