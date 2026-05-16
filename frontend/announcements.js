document.addEventListener('DOMContentLoaded', () => {
    // Isolated logic for Instructor Notes
    const panel = document.getElementById('announcement-panel');
    const list = document.getElementById('announcement-list');
    const btnNotes = document.getElementById('btn-notes');
    const btnCloseNotes = document.getElementById('btn-close-notes');
    const unreadBadge = document.getElementById('unread-badge');

    // Only proceed if the panel exists
    if (!panel || !list) return;

    // State
    let isPanelOpen = false;

    // Connect to Socket.IO running on the same host and port
    const socket = io();

    // Fetch initial history on load
    fetchHistory();

    // Event Listeners for Sidebar Toggle
    btnNotes.addEventListener('click', () => {
        isPanelOpen = !isPanelOpen;
        if (isPanelOpen) {
            showPanel();
            hideUnreadBadge();
        } else {
            hidePanel();
        }
    });

    btnCloseNotes.addEventListener('click', () => {
        isPanelOpen = false;
        hidePanel();
    });

    // Listen for new messages
    socket.on('new_message', (msg) => {
        appendMessage(msg);
        handleNewMessageNotification();
    });

    // Listen for clear events
    socket.on('clear_messages', () => {
        list.innerHTML = '';
        hideUnreadBadge();
    });

    async function fetchHistory() {
        try {
            const res = await fetch('/api/messages');
            const data = await res.json();
            
            if (data.messages && data.messages.length > 0) {
                list.innerHTML = '';
                data.messages.forEach(msg => appendMessage(msg));
                // Do NOT open panel automatically on load based on history,
                // keep it hidden until clicked.
            }
        } catch (err) {
            console.error('Failed to fetch initial messages', err);
        }
    }

    function appendMessage(msg) {
        const div = document.createElement('div');
        div.className = 'viewer-message';
        
        const time = new Date(msg.timestamp).toLocaleTimeString();
        
        div.innerHTML = `
            <div class="viewer-message-time">${time}</div>
            <pre class="viewer-message-text">${escapeHtml(msg.text)}</pre>
        `;
        
        list.appendChild(div);
        
        // Auto scroll to bottom
        list.scrollTop = list.scrollHeight;
    }

    function handleNewMessageNotification() {
        if (!isPanelOpen) {
            showUnreadBadge();
            playChime();
        }
    }

    function showPanel() {
        panel.classList.remove('hidden');
    }

    function hidePanel() {
        panel.classList.add('hidden');
    }

    function showUnreadBadge() {
        unreadBadge.classList.remove('hidden');
    }

    function hideUnreadBadge() {
        unreadBadge.classList.add('hidden');
    }

    function playChime() {
        try {
            // Generate a simple beep using Web Audio API
            // This is clean and requires no external audio files
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();

            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 note
            oscillator.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 0.1);

            gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime); // low volume
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);

            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);

            oscillator.start();
            oscillator.stop(audioCtx.currentTime + 0.3);
        } catch (e) {
            console.warn("Audio chime failed (likely due to no user interaction yet)", e);
        }
    }

    function escapeHtml(unsafe) {
        return unsafe
             .replace(/&/g, "&amp;")
             .replace(/</g, "&lt;")
             .replace(/>/g, "&gt;")
             .replace(/"/g, "&quot;")
             .replace(/'/g, "&#039;");
    }
});
