// Creates an access token for /day/word and /day/suite: npm run token -- <name> [duration, 365d by default]
require('dotenv').config();
const jwt = require('jsonwebtoken');

const [name, expiresIn = '365d'] = process.argv.slice(2);
if (!name || !process.env.API_SECRET_KEY) {
    console.error('Usage: npm run token -- <name> [duration]   (API_SECRET_KEY must be set in .env)');
    process.exit(1);
}
console.log(jwt.sign({ sub: name }, process.env.API_SECRET_KEY, { expiresIn }));
