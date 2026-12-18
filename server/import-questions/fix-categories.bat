@echo off
cd /d "%~dp0.."
if not exist node_modules\pg call npm install
echo Checking the database. Nothing is changed yet.
echo.
node import-questions\fix-categories.mjs
echo.
set /p GO=Type YES to make these changes, or press Enter to stop: 
if /i "%GO%"=="YES" node import-questions\fix-categories.mjs --apply
pause
