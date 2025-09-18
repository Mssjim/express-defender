const geoip = require('geoip-lite');

function expressDefender(options = {}) {
    const {
        allowedDomains = ['*'],
        allowedCountries = ['*'],
        allowedBots = [
            /Googlebot/i,
            /Bingbot/i,
            /Slurp/i,
            /DuckDuckBot/i
        ],
        log = true
    } = options;

    const getTime = date => `[${date.toISOString().slice(0, 10)} - ${('0' + date.getHours()).slice(-2)}:${('0' + date.getMinutes()).slice(-2)}]`;

    return function (req, res, next) {
        const fromDomain = allowedDomains.includes('*') || allowedDomains.some(domain =>
            req.headers.host === domain || req.headers.host.endsWith(`.${domain}`)
        );
        const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim();
        const isLocalhost = ['::1', '::ffff:127.0.0.1'].includes(ip);
        const ipCountry = geoip.lookup(ip) || {};
        const userAgent = req.headers['user-agent'] || '';
        const fromAllowedCountry = allowedCountries.includes('*') || allowedCountries.includes(ipCountry.country);

        const date = new Date();

        // Output
        req.expressDefender = {
            ip,
            country: ipCountry.country || 'Unknown',
            region: ipCountry.region || 'Unknown',
            city: ipCountry.city || 'Unknown',
            method: req.method,
            url: req.originalUrl,
            fromDomain,
            isBot: allowedBots.some(bot => bot.test(userAgent))
        };

        if (fromDomain && req.expressDefender.isBot) {
            if (log) console.log(`${getTime(date)} \x1b[36mAccess granted: bot - ${req.expressDefender.country}/${req.expressDefender.region} - ${ip} - ${req.method} - ${req.originalUrl}\x1b[0m`);
            return next();
        }

        if (isLocalhost) {
            if (log) console.log(`${getTime(date)} \x1b[36mLocalhost - ${req.method} - ${req.originalUrl}\x1b[0m`);
            return next();
        }

        if (fromDomain && fromAllowedCountry) {
            if (log) console.log(`${getTime(date)} \x1b[30;1m${req.method} - ${req.originalUrl}\x1b[0m`);
            return next();
        }

        if (fromDomain) {
            if (log) console.log(`${getTime(date)} \x1b[31mAccess blocked: unauthorized country - ${req.expressDefender.country}/${req.expressDefender.region} - ${ip} - ${req.method} - ${req.originalUrl}\x1b[0m`);
            return res.status(403).send("Access not allowed from this country");
        }

        if (fromAllowedCountry) {
            if (log) console.log(`${getTime(date)} \x1b[31mAccess blocked: direct IP access - ${req.expressDefender.country}/${req.expressDefender.region} - ${ip} - ${req.method} - ${req.originalUrl}\x1b[0m`);
            return res.status(403).send("Direct IP access not allowed");
        }

        if (log) console.log(`${getTime(date)} \x1b[31mAccess blocked: direct IP and unauthorized country - ${req.expressDefender.country}/${req.expressDefender.region} - ${ip} - ${req.method} - ${req.originalUrl}\x1b[0m`);
        return res.status(403).send("Access allowed only from allowed countries and via the official domain");
    };
}

module.exports = expressDefender;