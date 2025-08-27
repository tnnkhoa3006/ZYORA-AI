const axios = require('axios');

async function searchWiki(keyword, lang = 'vi') {
    const searchUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(keyword)}&utf8=&format=json`;
    const res = await axios.get(searchUrl);
    if (!res.data.query.search.length) return null;

    const title = res.data.query.search[0].title;
    const contentUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages&exintro&titles=${encodeURIComponent(title)}&format=json&utf8=1&pithumbsize=500`;
    const contentRes = await axios.get(contentUrl);
    const pages = contentRes.data.query.pages;
    const pageId = Object.keys(pages)[0];
    const extract = (pages[pageId].extract || '').replace(/<[^>]+>/g, '');
    const image = pages[pageId].thumbnail ? pages[pageId].thumbnail.source : null;

    return {
        title,
        extract,
        image,
        url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`
    };
}

async function getWikiCategories(title, lang = 'vi') {
    try {
        const url = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=categories&cllimit=max&titles=${encodeURIComponent(title)}&format=json&utf8=1`;
        const res = await axios.get(url);
        const pages = res?.data?.query?.pages || {};
        const pageId = Object.keys(pages)[0];
        const cats = pages?.[pageId]?.categories || [];
        return cats.map(c => c.title.toLowerCase());
    } catch (e) {
        return [];
    }
}

module.exports = {
    searchWiki,
    getWikiCategories
};


