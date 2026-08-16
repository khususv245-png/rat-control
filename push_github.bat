@echo off
title Push to GitHub Repository
echo ========================================================
echo   PUSH PROYEK RAT-CONTROL KE GITHUB
echo ========================================================
echo.

set /p REPO_URL="Masukkan URL Repositori GitHub Anda (contoh: https://github.com/username/rat-control.git): "

if "%REPO_URL%"=="" (
    echo [ERROR] URL Repositori tidak boleh kosong!
    pause
    exit /b
)

echo.
echo [1/3] Menghubungkan remote origin ke %REPO_URL%...
git remote remove origin 2>nul
git remote add origin %REPO_URL%

echo [2/3] Memastikan branch utama adalah 'main'...
git branch -M main

echo [3/3] Mengunggah (Push) file ke GitHub...
git push -u origin main

echo.
echo ========================================================
echo   PROSES PUSH SELESAI!
echo ========================================================
pause
