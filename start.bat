cd /d "%~dp0"
start "" /min cmd /c "timeout /t 3 >nul & start http://localhost:3000"
npm start
pause