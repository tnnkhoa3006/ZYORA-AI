// Conversation context management utilities

const conversationContext = new Map();

function generateSessionId() {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

function normalizeRole(rawRole) {
    const value = String(rawRole || '').toLowerCase().trim();
    if (value === 'user' || value === 'human') return 'user';
    if (value === 'assistant' || value === 'ai' || value === 'bot') return 'assistant';
    // Default to assistant to avoid mislabeling system content as user
    return 'assistant';
}

function getConversationContext(sessionId) {
    if (!conversationContext.has(sessionId)) {
        conversationContext.set(sessionId, {
            history: [],
            currentTopic: null,
            lastInteraction: Date.now()
        });
    }
    return conversationContext.get(sessionId);
}

function addToContext(sessionId, role, content, metadata = {}) {
    const context = getConversationContext(sessionId);
    const normalizedRole = normalizeRole(role);
    context.history.push({
        role: normalizedRole,
        content,
        timestamp: Date.now(),
        metadata
    });

    if (context.history.length > 20) {
        context.history = context.history.slice(-20);
    }

    context.lastInteraction = Date.now();
}

function addUserMessage(sessionId, content, metadata = {}) {
    addToContext(sessionId, 'user', content, metadata);
}

function addAssistantMessage(sessionId, content, metadata = {}) {
    addToContext(sessionId, 'assistant', content, metadata);
}

function clearContext(sessionId) {
    conversationContext.delete(sessionId);
}

function cleanupOldContexts() {
    const oneHourAgo = Date.now() - (60 * 60 * 1000);
    for (const [id, context] of conversationContext.entries()) {
        if (context.lastInteraction < oneHourAgo) {
            conversationContext.delete(id);
        }
    }
}

setInterval(cleanupOldContexts, 30 * 60 * 1000);

module.exports = {
    conversationContext,
    generateSessionId,
    getConversationContext,
    addToContext,
    addUserMessage,
    addAssistantMessage,
    clearContext
};


