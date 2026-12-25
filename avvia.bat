@echo off
cd /d "%~dp0"
start "" http://localhost:8080/
py -3.13 -m http.server 8080 --bind 127.0.0.1
pause
