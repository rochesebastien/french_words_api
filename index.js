const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
require('dotenv').config();

// Routes
const DayRouter = require('./src/routers/day')
const PlayRouter = require('./src/routers/play')
const WordRouter = require('./src/routers/word')

const app = express();

// Public API: any origin may read it, no cookie or credential is involved
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ methods: ['GET', 'POST'] }));
app.use(compression()); // /words weighs more than the 4.5 MB Vercel allows for a response
app.use(express.json({ limit: '2kb' }));

//Front end
app.use(express.static(path.join(__dirname, 'public')));

// routers
app.use('/day', DayRouter);
app.use('/play', PlayRouter);
app.use('/words', WordRouter);

app.use((req, res) => res.status(404).send({ error: 'Not found' }));

// Details stay in the logs: the client only gets what it can act on
app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).send({ error: status < 500 ? err.message : 'Internal error' });
});

if (require.main === module) {
    const port = process.env.API_PORT || 3000;
    app.listen(port, () => console.log(`French Words API is running on http://localhost:${port}`));
}

// Export the Express API
module.exports = app;
