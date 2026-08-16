@echo off
title Pinggy Local Tunnel (Port 3000)
echo ========================================================
echo   TEROWONGAN PUBLIK PINGGY - RAT CONTROL (PORT 3000)
echo ========================================================
echo.
echo Menghubungkan ke Pinggy... Link HTTPS publik Anda akan
echo muncul di bawah ini (contoh: https://xxxxx.a.pinggy.link)
echo.
ssh -o StrictHostKeyChecking=no -p 443 -R0:localhost:3000 a.pinggy.io
pause
