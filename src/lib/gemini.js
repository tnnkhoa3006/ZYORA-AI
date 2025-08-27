const { getConversationContext, addToContext } = require('./context');

async function summarizeWithGemini(text, title, sessionId = null) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("Chưa cấu hình GEMINI_API_KEY trong .env");

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

    let contextPrompt = "";
    if (sessionId) {
        const context = getConversationContext(sessionId);
        if (context.history.length > 0) {
            contextPrompt = "\n\nNgữ cảnh cuộc trò chuyện trước đó:\n";
            context.history.slice(-5).forEach(msg => {
                contextPrompt += `${msg.role === 'user' ? 'Người dùng' : 'AI'}: ${msg.content}\n`;
            });
        }
    }

    const body = {
        contents: [
            { parts: [ { text: `Bạn là chuyên gia về động thực vật. Hãy tóm tắt ngắn gọn thông tin về "${title}" từ đoạn sau:${contextPrompt}\n\n${text}` } ] }
        ]
    };

    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });

    const data = await response.json();
    const summary = data?.candidates?.[0]?.content?.parts?.[0]?.text || "Không có kết quả tóm tắt";

    if (sessionId) {
        addToContext(sessionId, 'user', `Tìm kiếm thông tin về: ${title}`);
        addToContext(sessionId, 'assistant', summary, { title, type: 'search' });
    }

    return summary;
}

async function generateWithGemini(prompt) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("Chưa cấu hình GEMINI_API_KEY trong .env");
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

    const body = { contents: [{ parts: [{ text: prompt }] }] };

    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });

    const data = await response.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
}

module.exports = {
    summarizeWithGemini,
    generateWithGemini
};


