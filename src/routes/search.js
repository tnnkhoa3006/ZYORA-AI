const express = require('express');
const router = express.Router();
const { generateSessionId } = require('../lib/context');
const { classifyAnimalIntent } = require('../lib/classifier');
const { searchWiki } = require('../lib/wiki');
const { summarizeWithGemini } = require('../lib/gemini');

router.get('/', async (req, res) => {
    try {
        const keyword = req.query.keyword;
        const sessionId = req.query.sessionId || generateSessionId();
        if (!keyword) return res.status(400).json({ error: 'Thiếu keyword' });

        const intent = await classifyAnimalIntent(keyword);
        if (!intent.isAnimal) {
            if (intent.confidence >= 0.3) {
                return res.status(200).json({
                    title: 'Cần làm rõ chủ đề',
                    summary: `Bạn đang hỏi về "${String(keyword).slice(0, 120)}". Bạn có đang muốn tìm về một loài động vật, ví dụ: tên thường gọi hoặc tên khoa học? Hãy cung cấp thêm tên loài để mình hỗ trợ chính xác.`,
                    image: null,
                    source: '',
                    sessionId
                });
            }
            const brief = String(keyword).slice(0, 120);
            return res.status(200).json({
                title: 'Ngoài phạm vi chủ đề',
                summary: `Bạn vừa hỏi về: "${brief}". Đây là website tìm hiểu về động vật nên mình không cung cấp chi tiết về chủ đề khác. Bạn nên tìm kiếm trên các website khác cho thông tin phù hợp.`,
                image: null,
                source: '',
                sessionId
            });
        }

        let info = await searchWiki(keyword, 'vi');
        if (!info) info = await searchWiki(keyword, 'en');
        if (!info) return res.status(404).json({ error: 'Không tìm thấy thông tin' });

        const summary = await summarizeWithGemini(info.extract, info.title, sessionId);
        res.json({ title: info.title, summary, image: info.image, source: info.url, sessionId });
    } catch (err) {
        console.error('Lỗi server:', err);
        res.status(500).json({ error: 'Lỗi server', details: err.message });
    }
});

module.exports = router;


