 // ================================
// STATE & CONFIG
// ================================

function maskApiKey(key) {
    if (key.length <= 10) return "********";
    
    const start = key.slice(0, 4); // gsk_
    const end = key.slice(-4); // Y2K
    return `${start}***************${end}`;
}

let userGroqKey = null;
let isUnlocked = false;

let chatHistory = [
    {
        role: "system",
        content: "You are a helpful and professional AI assistant. Respond in Indonesian unless asked otherwise."
    }
];

const chatContainer = document.getElementById('chatContainer');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const typingIndicator = document.getElementById('typingIndicator');

// ================================
// MARKDOWN CONFIG
// ================================

marked.setOptions({
    highlight: (code) => hljs.highlightAuto(code).value,
    breaks: true
});

// ================================
// AUTO RESIZE INPUT
// ================================

userInput.addEventListener('input', () => {
    userInput.style.height = 'auto';
    userInput.style.height = userInput.scrollHeight + 'px';
    sendBtn.disabled = !userInput.value.trim();
});

// ================================
// MAIN SEND MESSAGE
// ================================

async function sendMessage() {
    const text = userInput.value.trim();
    if (!text) return;

    if (!isUnlocked) {
    appendMessage('user', maskApiKey(text));
} else {
    appendMessage('user', text);
}
    userInput.value = '';
    userInput.style.height = 'auto';
    sendBtn.disabled = true;

    // ============================
    // 🔒 BELUM UNLOCK → CEK API KEY
    // ============================
    if (!isUnlocked) {
        typingIndicator.style.display = 'block';

        try {
            const testRequest = await fetch(
                'https://api.groq.com/openai/v1/chat/completions',
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${text}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        model: 'llama-3.1-8b-instant',
                        messages: [
                            { role: "user", content: "ping" }
                        ],
                        max_tokens: 1
                    })
                }
            );

            typingIndicator.style.display = 'none';

            if (!testRequest.ok) throw new Error("INVALID_KEY");

            userGroqKey = text;
            isUnlocked = true;

            appendMessage(
                'ai',
                "✅ **API key valid.**\nSekarang kamu sudah bisa ngobrol dengan AI ini."
            );

        } catch (err) {
            typingIndicator.style.display = 'none';

            appendMessage(
                'ai',
                "❌ **API key tidak valid.**\nPastikan Groq API key kamu benar."
            );
        }

        return;
    }

    // ============================
    // 🔓 SUDAH UNLOCK → CHAT NORMAL
    // ============================

    typingIndicator.style.display = 'block';

    chatHistory.push({
        role: "user",
        content: text
    });

    try {
        const response = await fetch(
            'https://api.groq.com/openai/v1/chat/completions',
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${userGroqKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: 'llama-3.1-8b-instant',
                    messages: chatHistory,
                    temperature: 0.7
                })
            }
        );

        const data = await response.json();
        const aiReply = data.choices[0].message.content;

        typingIndicator.style.display = 'none';

        appendMessage('ai', aiReply);

        chatHistory.push({
            role: "assistant",
            content: aiReply
        });

    } catch (error) {
        typingIndicator.style.display = 'none';

        appendMessage(
            'ai',
            "⚠️ Terjadi kesalahan saat menghubungi Groq API."
        );
    }
}

// ================================
// APPEND MESSAGE
// ================================

function appendMessage(sender, content) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${sender}-message`;

    const htmlContent =
        sender === 'ai'
            ? marked.parse(content)
            : content.replace(/\n/g, '<br>');

    msgDiv.innerHTML = `
        <div class="message-content">
            ${htmlContent}
        </div>
    `;

    chatContainer.appendChild(msgDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;

    msgDiv.querySelectorAll('pre code').forEach((el) => {
        hljs.highlightElement(el);
    });
}

// ================================
// EVENTS
// ================================

sendBtn.addEventListener('click', sendMessage);

userInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

// ================================
// INITIAL MESSAGE
// ================================

window.onload = () => {
    appendMessage(
        'ai',
        "🔒 **AI ini terkunci.**\nSilakan masukkan **Groq API Key** kamu untuk mulai."
    );
};