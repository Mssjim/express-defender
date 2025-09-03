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
    } = options;

    const getTime = date => `[${('0' + date.getHours()).slice(-2)}:${('0' + date.getMinutes()).slice(-2)}]`;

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


        if (fromDomain && req.expressDefender.isBot) {
            return next();
        }

        if (isLocalhost) {
            return next();
        }

        if (fromDomain && fromAllowedCountry) {
            return next();
        }

        if (fromDomain) {
            return res.status(403).send("Access not allowed from this country");
        }

        if (fromAllowedCountry) {
            return res.status(403).send("Direct IP access not allowed");
        }

        return res.status(403).send("Access allowed only from allowed countries and via the official domain");
    };
}

module.exports = expressDefender;