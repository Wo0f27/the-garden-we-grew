@echo off
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
    py -3 preview.py
) else (
    where python >nul 2>nul
    if errorlevel 1 (
        echo Python 3 is required for this local preview. See PREVIEW.md.
    ) else (
        python preview.py
    )
)
pause
