@echo off
title Deploy to Firebase Hosting
echo ========================================================
echo   MENGUNGGAH RAT-CONTROL KE FIREBASE HOSTING
echo ========================================================
echo.

echo [Langkah 1/2] Melakukan Login ke Akun Google Firebase...
echo (Browser akan otomatis terbuka untuk meminta izin login akun Google Anda)
echo.
call .\node_modules\.bin\firebase.cmd login

echo.
echo ========================================================
echo [Langkah 2/2] Memulai Deployment ke project: testing-r4t
echo ========================================================
echo.
call .\node_modules\.bin\firebase.cmd deploy --only hosting

echo.
echo ========================================================
echo   PROSES DEPLOY SELESAI!
echo ========================================================
echo Tekan tombol apa saja untuk menutup jendela ini...
pause >nul
