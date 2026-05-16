#!/bin/bash
echo "Starting OpenClaw Masterclass Streaming System..."

# Auto-detect the host IPv4 address
if [ "$(uname)" == "Darwin" ]; then
    export HOST_IP=$(ipconfig getifaddr en0)
else
    export HOST_IP=$(hostname -I | awk '{print $1}')
fi

echo "Detected LAN IP: $HOST_IP"
export MTX_WEBRTCADDITIONALHOSTS=$HOST_IP

cd ..
docker compose up -d --build
echo ""
echo "Containers are starting..."
sleep 5
echo ""
echo "MediaMTX and Viewer App are running!"
echo "Use OBS to stream WHIP to: http://localhost:8889/openclaw/whip"
echo "Open your browser to: http://localhost:3000"
echo ""
