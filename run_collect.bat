@echo off
rem OutPick daily collector - Task Scheduler runs this file.
chcp 65001 > nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
if not exist data mkdir data
echo ===== %date% %time% ===== >> data\log.txt
python collect.py >> data\log.txt 2>&1
