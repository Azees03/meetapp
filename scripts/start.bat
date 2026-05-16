@echo off
echo Starting OpenClaw Masterclass Streaming System...

echo Please enter the IPv4 address to share with viewers (e.g., your Wi-Fi IP).
echo Example: 10.133.10.90
set /p HOST_IP="Enter IP: "

if "%HOST_IP%"=="" (
    echo No IP entered, defaulting to 127.0.0.1
    set HOST_IP=127.0.0.1
)

echo Detected LAN IP: %HOST_IP%
set MTX_WEBRTCADDITIONALHOSTS=%HOST_IP%

cd ..
docker compose up -d --build
echo.
echo Containers are starting...
echo Please wait 5 seconds...
timeout /t 5 /nobreak >nul
echo.
echo MediaMTX and Viewer App are running!
echo Use OBS to stream WHIP to: http://localhost:8889/openclaw/whip
echo Open your browser to: http://localhost:3000
echo.
pause
