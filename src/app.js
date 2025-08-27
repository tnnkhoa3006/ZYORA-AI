require('dotenv').config();
const express = require('express');
const cors = require('cors');

const searchRoute = require('./routes/search');
const expandRoute = require('./routes/expand');
const chatRoute = require('./routes/chat');
const contextRoute = require('./routes/context');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.json({ service: 'zyora-app-ai', status: 'ok' });
});

app.use('/search', searchRoute);
app.use('/expand', expandRoute);
app.use('/chat', chatRoute);
app.use('/context', contextRoute);

module.exports = app;


