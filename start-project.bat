@echo off
setlocal
set "ROOT=%~dp0"

where node >nul 2>nul
if errorlevel 1 (
    echo Node.js is required. Install Node.js LTS and try again.
    pause
    exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
    echo npm is required. Install Node.js LTS and try again.
    pause
    exit /b 1
)

where docker >nul 2>nul
if errorlevel 1 (
    echo Docker Desktop is required to start Redis.
    pause
    exit /b 1
)

docker info >nul 2>nul
if errorlevel 1 (
    echo Docker Desktop is not running. Start it and try again.
    pause
    exit /b 1
)

for %%F in (
    "frontend\.env"
    "backend\gateway\.env"
    "backend\services\auth\.env"
    "backend\services\billing\.env"
    "backend\services\interview\.env"
    "backend\services\resume\.env"
    "backend\services\roadmap\.env"
    "backend\services\auth\serviceAccountKey.json"
) do (
    if not exist "%ROOT%%%~F" (
        echo Required configuration file is missing: %%~F
        pause
        exit /b 1
    )
)

for %%P in (
    frontend
    backend\gateway
    backend\services\auth
    backend\services\billing
    backend\services\interview
    backend\services\resume
    backend\services\roadmap
) do (
    if not exist "%ROOT%%%P\node_modules" (
        echo Installing dependencies for %%P...
        pushd "%ROOT%%%P"
        call npm ci
        if errorlevel 1 (
            popd
            echo Dependency installation failed for %%P.
            pause
            exit /b 1
        )
        popd
    )
)

docker compose -f "%ROOT%backend\docker-compose.yml" up -d redis
if errorlevel 1 (
    echo Failed to start Redis with Docker Compose.
    pause
    exit /b 1
)

set /a "attempt=0"
:waitForRedis
docker compose -f "%ROOT%backend\docker-compose.yml" exec -T redis redis-cli ping 2>nul | findstr /x "PONG" >nul
if not errorlevel 1 goto redisReady
set /a "attempt+=1"
if %attempt% geq 30 (
    echo Redis did not become ready. Check Docker Desktop and try again.
    pause
    exit /b 1
)
timeout /t 1 /nobreak >nul
goto waitForRedis

:redisReady
start "MultiAI Auth" /D "%ROOT%backend\services\auth" cmd /k "npm run dev"
start "MultiAI Billing" /D "%ROOT%backend\services\billing" cmd /k "npm run dev"
start "MultiAI Interview" /D "%ROOT%backend\services\interview" cmd /k "npm run dev"
start "MultiAI Resume" /D "%ROOT%backend\services\resume" cmd /k "npm run dev"
start "MultiAI Roadmap" /D "%ROOT%backend\services\roadmap" cmd /k "npm run dev"
start "MultiAI Gateway" /D "%ROOT%backend\gateway" cmd /k "npm run dev"
start "MultiAI Frontend" /D "%ROOT%frontend" cmd /k "npm run dev"

echo All services were launched. Open the URL shown in the frontend terminal.
exit /b 0
