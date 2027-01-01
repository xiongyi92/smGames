@echo off
chcp 65001 >nul
title XiaoJin Game Hall Installer
cd /d "%~dp0"

set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY (
  where python >nul 2>nul && set "PY=python"
)
if not defined PY (
  echo.
  echo [ERROR] Python 3 was not found. Please install Python 3.8+ first.
  echo.
  pause
  exit /b 1
)

%PY% "%~dp0installer.py" %*
echo.
pause
