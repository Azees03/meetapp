const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const os = require('os');
const path = require('path');
const QRCode = require('qrcode');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
const PORT = process.env.PORT || 3000;

// Middleware for parsing JSON requests
app.use(express.json());

// Function to get the local LAN IP address
function getLocalIpAddress() {
    const interfaces = os.networkInterfaces();
    for (const devName in interfaces) {
        const iface = interfaces[devName];
        for (let i = 0; i < iface.length; i++) {
            const alias = iface[i];
            // Filter out localhost and IPv6
            if (alias.family === 'IPv4' && alias.address !== '127.0.0.1' && !alias.internal) {
                // Ignore virtual adapters (like Docker or WSL bridges if possible), 
                // but for MVP returning the first real one is usually fine.
                // On Windows/Mac, Wi-Fi or Ethernet usually comes first.
                return alias.address;
            }
        }
    }
    return '127.0.0.1'; // Fallback
}

const localIp = getLocalIpAddress();
console.log(`[Networking] Detected LAN IP: ${localIp}`);

// Serve frontend static files
const frontendPath = path.join(__dirname, 'frontend');
app.use(express.static(frontendPath));

// API: Provide Configuration to Frontend
app.get('/api/config', (req, res) => {
    // The frontend needs to know where MediaMTX is.
    // It's on the same server, port 8889.
    res.json({
        streamUrl: `http://${localIp}:8889/openclaw/whep`,
        serverIp: localIp
    });
});

// --- LIVE INSTRUCTIONS / MESSAGE SYSTEM ---
const MAX_MESSAGES = 150;
let messages = [];

io.on('connection', (socket) => {
    console.log(`[Socket] Viewer connected: ${socket.id}`);
    socket.on('disconnect', () => {
        console.log(`[Socket] Viewer disconnected: ${socket.id}`);
    });
});

// API: Get all current messages
app.get('/api/messages', (req, res) => {
    res.json({ messages });
});

// API: Send a new message (Host only)
app.post('/api/messages', (req, res) => {
    const { text } = req.body;
    if (!text || text.trim() === '') {
        return res.status(400).json({ error: 'Message text is required' });
    }

    const newMessage = {
        id: Date.now().toString(),
        text: text.trim(),
        timestamp: new Date().toISOString()
    };

    messages.push(newMessage);
    if (messages.length > MAX_MESSAGES) {
        messages = messages.slice(-MAX_MESSAGES);
    }

    io.emit('new_message', newMessage);
    res.status(201).json({ success: true, message: newMessage });
});

// API: Clear all messages (Host only)
app.delete('/api/messages', (req, res) => {
    messages = [];
    io.emit('clear_messages');
    res.json({ success: true });
});
// ------------------------------------------

// API: Generate QR Code for the viewer URL
app.get('/api/qrcode', async (req, res) => {
    const url = `http://${localIp}:${PORT}/`;
    try {
        const qrImage = await QRCode.toDataURL(url, {
            errorCorrectionLevel: 'H',
            margin: 2,
            color: {
                dark: '#000000',
                light: '#ffffff'
            }
        });
        
        // Return an HTML snippet with the image
        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Join Stream</title>
                <style>
                    body { font-family: sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; background: #f0f2f5; margin: 0; }
                    .card { background: white; padding: 2rem; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); text-align: center; }
                    img { max-width: 300px; width: 100%; height: auto; }
                    h1 { color: #1a1a1a; margin-top: 0; }
                    p { color: #666; font-size: 1.1rem; }
                    .url { font-family: monospace; background: #eee; padding: 0.5rem; border-radius: 4px; display: inline-block; font-size: 1.2rem; font-weight: bold; }
                </style>
            </head>
            <body>
                <div class="card">
                    <h1>Join OpenClaw Stream</h1>
                    <p>Scan to join or visit the URL below:</p>
                    <img src="${qrImage}" alt="QR Code" />
                    <br/><br/>
                    <div class="url">${url}</div>
                </div>
            </body>
            </html>
        `;
        res.send(html);
    } catch (err) {
        console.error('Error generating QR code', err);
        res.status(500).send('Failed to generate QR code');
    }
});

server.listen(PORT, '0.0.0.0', () => {
    console.log('----------------------------------------------------');
    console.log(`🚀 OpenClaw Viewer Server is running!`);
    console.log(`🌍 Network Access : http://${localIp}:${PORT}`);
    console.log(`📱 QR Code Join   : http://${localIp}:${PORT}/api/qrcode`);
    console.log(`🛠️ Host Panel     : http://${localIp}:${PORT}/admin.html`);
    console.log('----------------------------------------------------');
});
