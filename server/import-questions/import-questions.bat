@echo off
cd /d "%~dp0.."
echo Importing questions. This takes about 25 minutes. Keep this window open.
echo Progress is written to import-questions\import-log.txt
if not exist node_modules\pg call npm install > import-questions\import-log.txt 2>&1
node import-questions\import-questions.mjs --write-db >> import-questions\import-log.txt 2>&1
if errorlevel 1 (echo IMPORT FAILED >> import-questions\import-log.txt) else (echo IMPORT FINISHED >> import-questions\import-log.txt)
type import-questions\import-log.txt
pause
