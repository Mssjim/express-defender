const express = require('express');
const expressDefender = require('express-defender');

const app = express();

app.use(expressDefender({
    allowedDomains: ['example.com'],
    allowedCountries: ['BR', 'US'],
    allowedBots: [/Googlebot/i, /Bingbot/i],
}));

app.get('/', (req, res) => {
    res.json(req.expressDefender);
});

app.listen(3000, () => console.log('Server running on http://localhost:3000'));
