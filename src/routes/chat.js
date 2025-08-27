const express = require('express');
const router = express.Router();
const { getConversationContext, addToContext, generateSessionId } = require('../lib/context');
const { classifyAnimalIntent } = require('../lib/classifier');
const { generateWithGemini } = require('../lib/gemini');

router.post('/', async (req, res) => {
    try {
        const { message, sessionId } = req.body;
        if (!message) return res.status(400).json({ error: 'Thiếu message' });

        const currentSessionId = sessionId || generateSessionId();
        const context = getConversationContext(currentSessionId);

        let contextPrompt = "";
        if (context.history.length > 0) {
            contextPrompt = "\n\nNgữ cảnh cuộc trò chuyện trước đó:\n";
            context.history.slice(-10).forEach(msg => {
                contextPrompt += `${msg.role === 'user' ? 'Người dùng' : 'AI'}: ${msg.content}\n`;
            });
        }

        const chatIntent = await classifyAnimalIntent(message);
        if (!chatIntent.isAnimal) {
            const brief = String(message).slice(0, 200);
            const reply = chatIntent.confidence >= 0.3
                ? `Bạn đang hỏi về: "${brief}". Bạn có đang muốn nói đến một loài động vật cụ thể không? Vui lòng cho biết tên loài (ví dụ: tinh tinh, Panthera leo) để mình trả lời chính xác.`
                : `Bạn vừa hỏi về: "${brief}". Đây là website tìm hiểu về động vật, nên mình không giải thích các thông tin khác. Bạn nên tìm kiếm trên các website khác cho chủ đề này.`;

            addToContext(currentSessionId, 'user', message);
            addToContext(currentSessionId, 'assistant', reply, { type: chatIntent.confidence >= 0.3 ? 'clarify' : 'policy_refusal' });

            return res.json({ answer: reply, sessionId: currentSessionId, contextLength: context.history.length + 2 });
        }

        const prompt = `Bạn là trợ lý chỉ chuyên về động vật. Chỉ trả lời các câu hỏi liên quan đến động vật (phân loại, sinh học, tập tính, môi trường sống, bảo tồn). Nếu câu hỏi không liên quan, từ chối lịch sự và nhắc đây là website tìm hiểu về động vật. Trả lời bằng tiếng Việt, chính xác và súc tích.${contextPrompt}\n\nNgười dùng: ${message}\n\nAI:`;

        const answer = await generateWithGemini(prompt) || 'Xin lỗi, tôi không thể trả lời câu hỏi này.';

        addToContext(currentSessionId, 'user', message);
        addToContext(currentSessionId, 'assistant', answer, { type: 'chat' });

        res.json({ answer, sessionId: currentSessionId, contextLength: context.history.length });
    } catch (error) {
        console.error('Lỗi server:', error);
        res.status(500).json({ error: 'Lỗi server', details: error.message });
    }
});

module.exports = router;


