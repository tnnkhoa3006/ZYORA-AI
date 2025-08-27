const express = require('express');
const router = express.Router();
const { getConversationContext, clearContext } = require('../lib/context');

router.get('/:sessionId', (req, res) => {
    try {
        const { sessionId } = req.params;
        const context = getConversationContext(sessionId);
        res.json({
            sessionId,
            historyLength: context.history.length,
            lastInteraction: context.lastInteraction,
            history: context.history.slice(-10)
        });
    } catch (error) {
        console.error('Lỗi server:', error);
        res.status(500).json({ error: 'Lỗi server', details: error.message });
    }
});

router.delete('/:sessionId', (req, res) => {
    try {
        const { sessionId } = req.params;
        clearContext(sessionId);
        res.json({ message: 'Đã xóa ngữ cảnh thành công', sessionId });
    } catch (error) {
        console.error('Lỗi server:', error);
        res.status(500).json({ error: 'Lỗi server', details: error.message });
    }
});

module.exports = router;


