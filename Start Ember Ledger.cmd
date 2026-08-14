@echo off
title Ember Ledger LAN Server
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Start-EmberLedger.ps1"
if errorlevel 1 (
  echo.
  echo Ember Ledger could not start. See the message above.
  pause
)
