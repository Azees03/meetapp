document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('message-form');
    const messageInput = document.getElementById('message-input');
    const clearBtn = document.getElementById('clear-btn');
    const historyList = document.getElementById('history-list');

    // Load initial history
    fetchHistory();

    // Send a new message
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = messageInput.value.trim();
        if (!text) return;

        const submitBtn = form.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.innerText = 'Sending...';

        try {
            const res = await fetch('/api/messages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text })
            });

            if (res.ok) {
                messageInput.value = '';
                await fetchHistory();
            } else {
                alert('Failed to send message.');
            }
        } catch (err) {
            console.error(err);
            alert('Error sending message.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerText = 'Send to Viewers';
            messageInput.focus();
        }
    });

    // Clear all messages
    clearBtn.addEventListener('click', async () => {
        if (!confirm('Are you sure you want to clear all messages for all viewers?')) return;

        clearBtn.disabled = true;
        try {
            const res = await fetch('/api/messages', { method: 'DELETE' });
            if (res.ok) {
                await fetchHistory();
            } else {
                alert('Failed to clear messages.');
            }
        } catch (err) {
            console.error(err);
            alert('Error clearing messages.');
        } finally {
            clearBtn.disabled = false;
        }
    });

    // Fetch and render history
    async function fetchHistory() {
        try {
            const res = await fetch('/api/messages');
            const data = await res.json();
            renderHistory(data.messages);
        } catch (err) {
            console.error('Failed to fetch history', err);
        }
    }

    function renderHistory(messages) {
        historyList.innerHTML = '';
        if (messages.length === 0) {
            historyList.innerHTML = '<p style="color: #888;">No messages sent yet.</p>';
            return;
        }

        // Render in reverse order (newest on top in admin panel)
        const reversed = [...messages].reverse();

        reversed.forEach(msg => {
            const div = document.createElement('div');
            div.className = 'message-item';
            
            const time = new Date(msg.timestamp).toLocaleTimeString();
            
            div.innerHTML = `
                <div class="message-meta">Sent at ${time}</div>
                <pre class="message-text">${escapeHtml(msg.text)}</pre>
            `;
            historyList.appendChild(div);
        });
    }

    // Helper to prevent XSS in admin UI
    function escapeHtml(unsafe) {
        return unsafe
             .replace(/&/g, "&amp;")
             .replace(/</g, "&lt;")
             .replace(/>/g, "&gt;")
             .replace(/"/g, "&quot;")
             .replace(/'/g, "&#039;");
    }
});
