const express = require('express');
const router = express.Router();
const { getConversationContext, addToContext } = require('../lib/context');
const { classifyAnimalIntent } = require('../lib/classifier');
const { generateWithGemini } = require('../lib/gemini');

router.get('/', async (req, res) => {
    try {
        const { title, text, question, sessionId } = req.query;
        if (!title || !text) return res.status(400).json({ error: 'Thiếu title, text' });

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

        if (question) {
            const intent = await classifyAnimalIntent(`${title || ''} ${question}`.trim());
            if (!intent.isAnimal) {
                if (intent.confidence >= 0.3) {
                    return res.json({
                        answer: `Bạn đang hỏi về "${String(question).slice(0, 160)}". Bạn có thể cho biết rõ tên loài hoặc nội dung liên quan đến động vật mà bạn cần tìm?`,
                        sessionId
                    });
                }
                const brief = String(question).slice(0, 160);
                return res.json({
                    answer: `Bạn vừa hỏi về: "${brief}". Đây là website chuyên về động vật nên mình không đi sâu vào các chủ đề khác. Vui lòng tìm kiếm trên các website khác để có thông tin phù hợp.`,
                    sessionId
                });
            }
        }

        const safeTitle = title || 'chủ đề động vật';
        const prompt = question
            ? `Bạn chỉ được trả lời về động vật, sinh học của động vật, môi trường sống, phân loại, tập tính. Nếu câu hỏi lệch chủ đề phải từ chối lịch sự và nhắc người dùng đây là website tìm hiểu về động vật.\n\nNgười dùng hỏi thêm về "${safeTitle}": ${question}\n\nDựa vào thông tin:\n${text}${contextPrompt}`
            : `Bạn chỉ được trả lời về động vật, sinh học của động vật, môi trường sống, phân loại, tập tính. Nếu yêu cầu lệch chủ đề phải từ chối lịch sự và nhắc người dùng đây là website tìm hiểu về động vật.\n\nHãy viết thêm chi tiết về "${safeTitle}" dựa vào đoạn sau:\n\n${text}${contextPrompt}`;

        const answer = await generateWithGemini(prompt);

        if (sessionId) {
            const userQuestion = question || `Mở rộng thông tin về ${title}`;
            addToContext(sessionId, 'user', userQuestion);
            addToContext(sessionId, 'assistant', answer || 'Không có kết quả tóm tắt', { title, type: 'expand' });
        }

        res.json({ answer: answer || 'Không có kết quả tóm tắt', sessionId });
    } catch (error) {
        console.error('Lỗi server:', error);
        res.status(500).json({ error: 'Lỗi server', details: error.message });
    }
});

module.exports = router;


