@echo off
REM Deploy dist folder to gh-pages branch
cd /d "%~dp0"

REM Build first
call npm run build
if errorlevel 1 (
    echo Build failed!
    exit /b 1
)

REM Create a temporary directory for deployment
set DEPLOY_DIR=%TEMP%\gh-pages-deploy-%RANDOM%
mkdir "%DEPLOY_DIR%"

REM Clone only gh-pages branch (shallow)
git clone --branch gh-pages --single-branch --depth 1 https://github.com/AnkamPurvik/Luminia-library.git "%DEPLOY_DIR%"
if errorlevel 1 (
    echo Clone failed, creating fresh gh-pages branch...
    cd /d "%DEPLOY_DIR%"
    git init
    git remote add origin https://github.com/AnkamPurvik/Luminia-library.git
    git checkout -b gh-pages
)

REM Clear old content (keep .git)
cd /d "%DEPLOY_DIR%"
for /f "delims=" %%i in ('dir /b /a-d 2^>nul') do if not "%%i"==".git" del "%%i"
for /d %%i in (*) do if not "%%i"==".git" rmdir /s /q "%%i"

REM Copy new dist content
xcopy /s /e /y /q "%~dp0dist\*" "%DEPLOY_DIR%\"

REM Commit and push
git add -A
git commit -m "deploy: update gh-pages"
git push origin gh-pages --force

REM Cleanup
cd /d "%~dp0"
rmdir /s /q "%DEPLOY_DIR%"

echo.
echo Deployed to gh-pages branch successfully!
