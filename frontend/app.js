document.addEventListener('DOMContentLoaded', async () => {
    const videoElement = document.getElementById('video-player');
    const loadingOverlay = document.getElementById('loading');
    const statusText = document.getElementById('status-text');
    const container = document.querySelector('.video-container');
    
    // Buttons
    const btnUnmute = document.getElementById('btn-unmute');
    const btnPip = document.getElementById('btn-pip');
    const btnFullscreen = document.getElementById('btn-fullscreen');

    let peerConnection = null;
    let streamUrl = null;
    let reconnectTimeout = null;

    // 1. Determine Stream URL dynamically based on current browser location
    const serverHost = window.location.hostname;
    streamUrl = `http://${serverHost}:8889/openclaw/whep`;
    console.log("Using WHEP URL:", streamUrl);
    initWebRTC();

    // 2. Initialize WebRTC WHEP
    async function initWebRTC() {
        if (peerConnection) {
            peerConnection.close();
        }
        
        loadingOverlay.classList.add('active');
        statusText.innerText = "Connecting to Stream...";

        peerConnection = new RTCPeerConnection({
            iceServers: [] // No STUN needed on LAN — host candidates only
        });

        peerConnection.addTransceiver('video', { direction: 'recvonly' });
        peerConnection.addTransceiver('audio', { direction: 'recvonly' });

        const remoteStream = new MediaStream();
        videoElement.srcObject = remoteStream;

        peerConnection.ontrack = (event) => {
            console.log("Track received:", event.track.kind);
            remoteStream.addTrack(event.track);
            loadingOverlay.classList.remove('active');
        };

        peerConnection.onconnectionstatechange = () => {
            console.log("Connection state:", peerConnection.connectionState);
            if (peerConnection.connectionState === 'disconnected' || peerConnection.connectionState === 'failed') {
                showError("Stream disconnected. Reconnecting...");
                scheduleReconnect();
            } else if (peerConnection.connectionState === 'connected') {
                loadingOverlay.classList.remove('active');
            }
        };

        try {
            const offer = await peerConnection.createOffer();
            await peerConnection.setLocalDescription(offer);

            // Wait for ICE gathering to complete before sending the offer (simplest WHEP approach)
            await new Promise((resolve) => {
                if (peerConnection.iceGatheringState === 'complete') {
                    resolve();
                } else {
                    const checkState = () => {
                        if (peerConnection.iceGatheringState === 'complete') {
                            peerConnection.removeEventListener('icegatheringstatechange', checkState);
                            resolve();
                        }
                    };
                    peerConnection.addEventListener('icegatheringstatechange', checkState);
                    // Timeout after 2 seconds to not block forever if STUN is slow
                    setTimeout(resolve, 2000); 
                }
            });

            console.log("Sending SDP Offer to WHEP endpoint...");
            const response = await fetch(streamUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/sdp' },
                body: peerConnection.localDescription.sdp
            });

            if (response.ok) {
                const answerSdp = await response.text();
                await peerConnection.setRemoteDescription({
                    type: 'answer',
                    sdp: answerSdp
                });
                console.log("WebRTC Negotiation Successful");
            } else {
                throw new Error(`WHEP Server returned ${response.status}`);
            }
        } catch (err) {
            console.error("WebRTC Error:", err);
            showError("Stream is offline or server unreachable.");
            scheduleReconnect();
        }
    }

    function scheduleReconnect() {
        if (reconnectTimeout) clearTimeout(reconnectTimeout);
        reconnectTimeout = setTimeout(initWebRTC, 3000);
    }

    function showError(msg) {
        statusText.innerText = msg;
        statusText.classList.add('error-text');
        loadingOverlay.classList.add('active');
    }

    // 3. UI Controls

    // Auto-hide controls when idle
    let idleTimeout;
    function resetIdle() {
        container.classList.remove('idle');
        clearTimeout(idleTimeout);
        idleTimeout = setTimeout(() => {
            container.classList.add('idle');
        }, 3000);
    }
    
    document.addEventListener('mousemove', resetIdle);
    document.addEventListener('touchstart', resetIdle);
    document.addEventListener('keydown', resetIdle);
    resetIdle();

    // Mute/Unmute
    btnUnmute.addEventListener('click', () => {
        videoElement.muted = !videoElement.muted;
        if (videoElement.muted) {
            btnUnmute.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                    <line x1="23" y1="9" x2="17" y2="15"></line>
                    <line x1="17" y1="9" x2="23" y2="15"></line>
                </svg>`;
        } else {
            btnUnmute.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                </svg>`;
        }
    });

    // Picture-in-Picture
    if (!document.pictureInPictureEnabled) {
        btnPip.style.display = 'none';
    }

    btnPip.addEventListener('click', async () => {
        try {
            if (document.pictureInPictureElement) {
                await document.exitPictureInPicture();
            } else {
                await videoElement.requestPictureInPicture();
            }
        } catch (err) {
            console.error("PiP Error:", err);
            alert("Picture-in-Picture failed. Note: PiP requires HTTPS or localhost.");
        }
    });

    videoElement.addEventListener('enterpictureinpicture', () => {
        btnPip.style.color = 'var(--accent-color)';
    });

    videoElement.addEventListener('leavepictureinpicture', () => {
        btnPip.style.color = 'white';
    });

    // Fullscreen
    btnFullscreen.addEventListener('click', () => {
        if (!document.fullscreenElement) {
            container.requestFullscreen().catch(err => {
                console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
            });
        } else {
            document.exitFullscreen();
        }
    });

});
