@echo off
chcp 65001 >nul
title XiaoJin Game Hall
cd /d "%~dp0"

set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY (
  where python >nul 2>nul && set "PY=python"
)
if not defined PY (
  echo.
  echo [ERROR] Python 3 was not found.
  echo Please install Python 3.8 or newer from https://www.python.org/downloads/
  echo and tick "Add python.exe to PATH" during setup, then run this file again.
  echo.
  pause
  exit /b 1
)

%PY% "%~dp0launcher.py" %*
if errorlevel 1 (
  echo.
  echo Game Hall exited with an error. Press any key to close this window.
  pause >nul
)
