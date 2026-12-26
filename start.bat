@echo off
cd /d "%~dp0"
echo 星詠みの魔導盤 (Astral Deck RPG) を起動しています...
start "" http://localhost:5173/
npm run dev -- --host
pause
