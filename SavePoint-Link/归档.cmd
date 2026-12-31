@echo off
setlocal
chcp 65001 >nul
pwsh.exe -NoProfile -STA -File "%~dp0archive.ps1" "%~1"
if errorlevel 1 pause
