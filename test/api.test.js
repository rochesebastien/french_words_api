process.env.API_SECRET_KEY = 'test-secret';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const app = require('../index');
const { words } = require('../src/data/words.json');
const { words: common } = require('../src/data/common.json');
const { getWordOfDay, getSuiteOfDay } = require('../src/controllers/DayRepository');

let server, url;
before(() => new Promise(resolve => {
    server = app.listen(0, () => { url = `http://localhost:${server.address().port}`; resolve(); });
}));
after(() => server.close());

const get = (path, headers) => fetch(url + path, { headers });

test('words: no duplicate, and every common word is in the dictionary', () => {
    const dictionary = new Set(words);
    assert.equal(dictionary.size, words.length);
    assert.deepEqual(common.filter(word => !dictionary.has(word)), []);
    assert.ok(words.every(word => /^[a-z' -]+$/.test(word)));
});

test('the word of the day changes every day and does not repeat for a year', () => {
    const dates = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
    assert.equal(new Set(dates.map(getWordOfDay)).size, 365);
    assert.deepEqual(getSuiteOfDay('2026-01-01').map(word => word.length), [5, 6, 7, 8, 9]);
});

test('the words of the day need a valid token, and the old public routes are gone', async () => {
    assert.equal((await get('/day/word')).status, 401);
    assert.equal((await get('/day/word', { Authorization: jwt.sign({}, 'other') })).status, 403);
    assert.equal((await get('/day/word', { Authorization: jwt.sign({}, '', { algorithm: 'none' }) })).status, 403);
    const token = jwt.sign({}, 'test-secret');
    for (const header of [token, `Bearer ${token}`]) {
        const [row] = await (await get('/day/word', { Authorization: header })).json();
        assert.equal(row.word, getWordOfDay());
    }
    for (const path of ['/day/word/update', '/day/suite/update']) {
        assert.equal((await get(path, { Authorization: token })).status, 404);
    }
    assert.equal((await get('/auth/token')).status, 404);
});

test('words by length', async () => {
    const all = await get('/words');
    assert.equal(all.headers.get('content-encoding'), 'gzip');
    assert.equal((await all.json()).length, words.length);
    assert.ok((await (await get('/words/6')).json()).every(word => word.length === 6));
    assert.equal((await get('/words/abc')).status, 400);
});

test('random words', async () => {
    assert.equal((await (await get('/words/random/7')).text()).length, 7);
    assert.ok(common.includes(await (await get('/words/random/7?common=true')).text()));
    assert.ok(common.includes(await (await get('/words/random?common=true')).text()));
    assert.equal((await get('/words/random/60')).status, 404);
    assert.equal((await get('/words/random/abc')).status, 400);
    assert.equal((await get('/words/random?common=oui')).status, 400);
});

test('exists: ignores accents and case', async () => {
    const exists = async (word) => (await (await get(`/words/exists/${encodeURIComponent(word)}`)).json()).exists;
    for (const word of ['maison', 'ÉTÉ', 'Cœur', 'sous-verge']) assert.equal(await exists(word), true, word);
    for (const word of ['zzzzzz', '<script>', 'constructor']) assert.equal(await exists(word), false, word);
});
