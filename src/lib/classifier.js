const { searchWiki, getWikiCategories } = require('./wiki');

function isAnimalRelated(input) {
    if (!input) return false;
    const text = String(input).toLowerCase();

    const animalKeywords = [
        'động vật', 'thú', 'chim', 'cá', 'bò sát', 'lưỡng cư', 'côn trùng', 'động vật có vú', 'thú ăn thịt', 'thú ăn cỏ',
        'sinh học', 'tập tính', 'môi trường sống', 'săn mồi', 'chuỗi thức ăn', 'hệ sinh thái',
        'animal', 'animals', 'mammal', 'bird', 'fish', 'reptile', 'amphibian', 'insect', 'arachnid', 'habitat', 'wildlife'
    ];

    const commonAnimals = [
        'hổ', 'sư tử', 'báo', 'voi', 'tê giác', 'hà mã', 'gấu', 'gấu trúc', 'gấu trúc đỏ', 'giraffe', 'zebra', 'penguin',
        'panda', 'lion', 'tiger', 'leopard', 'cheetah', 'elephant', 'rhino', 'hippo', 'bear', 'wolf', 'fox', 'dog', 'cat',
        'eagle', 'falcon', 'owl', 'shark', 'whale', 'dolphin', 'octopus', 'jellyfish', 'butterfly', 'ant', 'bee', 'snake', 'crocodile', 'alligator', 'tinh tinh'
    ];

    const tokens = [...animalKeywords, ...commonAnimals];
    return tokens.some(k => text.includes(k));
}

function scoreAnimalByCategories(categories) {
    if (!categories || !categories.length) return 0;
    const positiveSignals = [
        'động vật', 'loài', 'họ (động vật)', 'chi (động vật)', 'giới động vật', 'phân loại học', 'sinh vật',
        'animals', 'mammals', 'birds', 'fishes', 'reptiles', 'amphibians', 'insects', 'arachnids', 'species', 'fauna'
    ];
    const negativeSignals = [
        'người', 'nhân vật', 'bài hát', 'phim', 'địa danh', 'công nghệ', 'công ty', 'software', 'album', 'television', 'city', 'country'
    ];

    let score = 0;
    for (const cat of categories) {
        if (positiveSignals.some(s => cat.includes(s))) score += 0.25;
        if (negativeSignals.some(s => cat.includes(s))) score -= 0.2;
    }
    return Math.max(0, Math.min(1, score));
}

function scoreAnimalByText(text) {
    if (!text) return 0;
    const lower = text.toLowerCase();
    let score = 0;
    const animalTerms = [
        'loài', 'chi', 'họ', 'bộ', 'lớp', 'giới', 'tên khoa học', 'môi trường sống', 'tập tính', 'săn mồi', 'bảo tồn', 'phân bố',
        'species', 'genus', 'family', 'order', 'class', 'kingdom', 'scientific name', 'habitat', 'behavior', 'predator', 'prey', 'conservation', 'distribution'
    ];
    if (animalTerms.some(t => lower.includes(t))) score += 0.4;
    const binomialRegex = /\b[A-Z][a-z]+\s+[a-z]{3,}\b/;
    if (binomialRegex.test(text)) score += 0.3;
    return Math.max(0, Math.min(1, score));
}

async function classifyAnimalIntent(rawInput) {
    const input = String(rawInput || '').trim();
    if (!input) return { isAnimal: false, confidence: 0, reason: 'empty' };

    const quick = isAnimalRelated(input);
    let score = quick ? 0.4 : 0;

    let info = null;
    let langUsed = 'vi';
    try {
        info = await searchWiki(input, 'vi');
    } catch {}
    if (!info) {
        try {
            info = await searchWiki(input, 'en');
            langUsed = 'en';
        } catch {}
    }

    if (info) {
        const cats = await getWikiCategories(info.title, langUsed);
        const catScore = scoreAnimalByCategories(cats);
        const textScore = scoreAnimalByText(info.extract || '');
        score = Math.max(score, Math.min(1, catScore + textScore));
        return {
            isAnimal: score >= 0.5,
            confidence: score,
            reason: 'wiki-supported',
            bestMatchTitle: info.title,
            lang: langUsed
        };
    }

    return { isAnimal: score >= 0.5, confidence: score, reason: 'heuristic' };
}

module.exports = {
    isAnimalRelated,
    classifyAnimalIntent
};


