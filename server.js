require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// ====== HÀM TÌM KIẾM TRÊN WIKIPEDIA ======
async function searchWiki(keyword, lang = 'vi') {
    const searchUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(keyword)}&utf8=&format=json`;
    const res = await axios.get(searchUrl);
    if (!res.data.query.search.length) return null;

    const title = res.data.query.search[0].title;
    const contentUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages&exintro&titles=${encodeURIComponent(title)}&format=json&utf8=1&pithumbsize=500`;
    const contentRes = await axios.get(contentUrl);
    const pages = contentRes.data.query.pages;
    const pageId = Object.keys(pages)[0];
    const extract = pages[pageId].extract.replace(/<[^>]+>/g, '');
    const image = pages[pageId].thumbnail ? pages[pageId].thumbnail.source : null;

    return {
        title,
        extract,
        image,
        url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`
    };
}

// ====== HÀM TÓM TẮT BẰNG GEMINI ======
async function summarizeWithGemini(text, title) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("Chưa cấu hình GEMINI_API_KEY trong .env");

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

    const body = {
        contents: [
            {
                parts: [
                    {
                        text: `Bạn là chuyên gia về động thực vật. Hãy tóm tắt ngắn gọn thông tin về "${title}" từ đoạn sau:\n\n${text}`
                    }
                ]
            }
        ]
    };

    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });

    const data = await response.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || "Không có kết quả tóm tắt";
}

// ====== API /search ======
app.get('/search', async (req, res) => {
    try {
        const keyword = req.query.keyword;
        if (!keyword) return res.status(400).json({ error: 'Thiếu keyword' });

        // Tìm kiếm trên Wikipedia (VN trước, EN sau)
        let info = await searchWiki(keyword, 'vi');
        if (!info) info = await searchWiki(keyword, 'en');
        if (!info) return res.status(404).json({ error: 'Không tìm thấy thông tin' });

        // Gọi Gemini để tóm tắt
        const summary = await summarizeWithGemini(info.extract, info.title);

        res.json({
            title: info.title,
            summary,
            image: info.image,
            source: info.url
        });
    } catch (err) {
        console.error("Lỗi server:", err);
        res.status(500).json({ error: 'Lỗi server', details: err.message });
    }
});

app.get('/expand', async (req, res) => {
    try {
        const { title, text, question } = req.query;
        if (!title || !text) return res.status(400).json({ error: 'Thiếu title, text' });

        const prompt = question
            ? `Người dùng hỏi thêm về "${title}": ${question}\n\nDựa vào thông tin:\n${text}`
            : `Hãy viết thêm chi tiết về "${title}" dựa vào đoạn sau:\n\n${text}`;

        const apikey = process.env.GEMINI_API_KEY;
        if (!apikey) throw new Error("Chưa cấu hình GEMINI_API_KEY trong .env");
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apikey}`;

        const body = {
            contents: [{ parts: [{ text: prompt }] }]
        }

        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });

        const data = await response.json();
        const answer = data?.candidates?.[0]?.content?.parts?.[0]?.text || "Không có kết quả tóm tắt";
        res.json(answer);
    } catch (error) {
        console.error("Lỗi server:", error);
        res.status(500).json({ error: 'Lỗi server', details: error.message });
    }
})

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(` AI Server chạy tại http://localhost:${PORT}`));
