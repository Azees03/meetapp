# OpenClaw Masterclass - Realtime Local Streaming

This is an ultra-low latency, local LAN streaming system designed for the OpenClaw Masterclass. It allows an instructor to stream their screen using OBS to ~150 participants connected to the same Wi-Fi, without routing traffic over the public internet.

## Features
- **Ultra-low Latency**: Sub-second latency using WebRTC (WHIP for ingest, WHEP for playback).
- **Zero Configuration Joining**: Attendees scan a dynamically generated QR code pointing to the server's local LAN IP.
- **Lightweight Viewer**: Distraction-free Vanilla JS frontend that runs efficiently on any device.
- **Picture-in-Picture (PiP)**: Attendees can pop the video out and continue coding in their IDE.
- **Dockerized**: Easy setup using Docker Compose.

---

## 🚀 Setup Instructions

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed on the presenter/server laptop.
- [OBS Studio](https://obsproject.com/) installed on the presenter laptop.

### 1. Start the Server
Run the startup script based on your OS:

**Windows:**
Double click `scripts/start.bat` or run:
```cmd
cd scripts
start.bat
```

**Mac/Linux:**
```bash
cd scripts
chmod +x start.sh
./start.sh
```

*(Alternatively, just run `docker compose up -d --build` in the root directory).*

### 2. Configure OBS Studio
We need to configure OBS to push a WHIP (WebRTC HTTP Ingestion Protocol) stream to our local MediaMTX server.

1. Open **OBS Studio**.
2. Go to **Settings -> Stream**.
3. Set **Service** to `WHIP`. *(You may need to click "Show All" in the dropdown to find WHIP)*
4. Set **Server** to: `http://localhost:8889/openclaw/whip`
5. Leave **Bearer Token** blank.
6. Click **OK**.
7. Click **Start Streaming**.

### 3. Join as a Viewer
Open your browser and navigate to `http://localhost:3000`. You will see the live stream.

To allow participants to join:
1. Navigate to `http://localhost:3000/api/qrcode` on the host machine.
2. Project this QR code on the physical screen in the venue.
3. Participants can scan it with their phones or type the URL shown below it into their laptop browsers.

---

## 🎛️ Recommended Optimization Settings

To support 150 concurrent users on a local Wi-Fi network, optimize your OBS settings to reduce bandwidth while maintaining readability.

### OBS Video Settings (Settings -> Video)
- **Base (Canvas) Resolution**: 1920x1080
- **Output (Scaled) Resolution**: 1280x720 (Recommended for bandwidth savings) or 1920x1080 (If Gigabit Wi-Fi is confirmed).
- **Common FPS Values**: `30` (Screen sharing does not require 60fps and saves 50% bandwidth).

### OBS Output Settings (Settings -> Output -> Streaming)
- **Video Encoder**: Hardware (NVENC, Apple VT, or QuickSync). *Do not use x264 (Software) to save battery/CPU.*
- **Rate Control**: CBR
- **Bitrate**: `2500 Kbps` to `4000 Kbps`. 
  *Note: 150 users * 3Mbps = ~450 Mbps of LAN traffic. Ensure your Access Points are connected via Gigabit Ethernet.*

### Wi-Fi / Networking Recommendations
- The streaming server/laptop **MUST** be connected to the main router via an Ethernet cable, not Wi-Fi. Only the participants should be on Wi-Fi.
- Ensure APs have Client Isolation **disabled** (so clients can talk to the server).
- WebRTC uses UDP. Ensure no local firewalls are blocking UDP ports `8189`.

---

## 🛠️ Troubleshooting

**Issue:** "The stream works on localhost, but my phone/other laptop can't connect."
*Fix:* Windows Firewall is likely blocking port 3000 or UDP port 8189. Add an inbound rule in Windows Defender Firewall allowing traffic on these ports, or temporarily disable the Private Network firewall.

**Issue:** "Picture-in-Picture isn't working on the attendees' laptops."
*Fix:* WebRTC and PiP often require a Secure Context (HTTPS or localhost). If browsers block it over the raw LAN IP (e.g., `192.168.1.50`), attendees may need to bypass the security warning. Future scaling could involve a local DNS entry (e.g., `openclaw.local`) or generating a self-signed cert.

**Issue:** "The video buffers or drops out for many users."
*Fix:* This is a Wi-Fi congestion issue. Lower the OBS bitrate to `1500 Kbps`, drop FPS to `24`, and output resolution to `720p`.

---

## 📈 Future Scaling Roadmap
1. **Admin Dashboard:** Add a React frontend for the presenter to see how many people are connected.
2. **mDNS Support:** Implement a Bonjour/mDNS broadcaster so users can just go to `http://openclaw.local` instead of IP addresses.
3. **Screen Selector:** Allow switching between multiple camera/screen feeds by querying MediaMTX paths.
