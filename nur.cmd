@echo off
rem nur apps ni ishga tushirish (konsol oynasisiz)
if not exist "%~dp0dist\index.html" (cd /d "%~dp0" && call npm run build)
start "" "%~dp0node_modules\electron\dist\electron.exe" "%~dp0."
