process.env.API_SECRET_KEY = 'test-secret';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const app = require('../index');
const { words } = require('../src/data/words.json');
const { words: answers } = require('../src/data/answers.json');
const { mark, getWordOfDay, getSuiteOfDay, today } = require('../src/controllers/PuzzleRepository');

let server, url;
before(() => new Promise(resolve => {
    server = app.listen(0, () => { url = `http://localhost:${server.address().port}`; resolve(); });
}));
after(() => server.close());

const get = (path, headers) => fetch(url + path, { headers });
const guess = (body) => fetch(`${url}/play/guess`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
});
const dayId = () => `day:${today()}`;
const wrongWords = (n) => answers.filter(w => w.length === 6 && w !== getWordOfDay()).slice(0, n);

test('words: no duplicate, and every answer is an accepted word', () => {
    const dictionary = new Set(words);
    assert.equal(dictionary.size, words.length);
    assert.deepEqual(answers.filter(word => !dictionary.has(word)), []);
    assert.ok(words.every(word => /^[a-z' -]+$/.test(word)));
});

test('mark: a repeated letter is never signaled more often than the answer contains it', () => {
    assert.deepEqual(mark('elle', 'mele'), ['exist', 'absent', 'found', 'found']);
    assert.deepEqual(mark('salle', 'balai'), ['absent', 'found', 'found', 'absent', 'absent']);
});

test('the word of the day changes every day and does not repeat for a year', () => {
    const dates = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
    assert.equal(new Set(dates.map(getWordOfDay)).size, 365);
    assert.deepEqual(getSuiteOfDay('2026-01-01').map(word => word.length), [5, 6, 7, 8, 9]);
});

test('answers need a valid token, and the old public routes are gone', async () => {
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

test('puzzles do not contain their answer', async () => {
    const day = await (await get('/play/day')).json();
    assert.deepEqual(day, { id: dayId(), length: 6, first: getWordOfDay()[0], tries: 6 });
    const suite = await (await get('/play/suite')).json();
    assert.deepEqual(suite.map(p => p.length), [5, 6, 7, 8, 9]);
    assert.ok(suite.every(p => Object.keys(p).length === 4));
});

test('guess: the solution only comes at the end of the game', async () => {
    const wrong = wrongWords(6);
    const playing = await (await guess({ id: dayId(), guesses: wrong.slice(0, 5) })).json();
    assert.equal(playing.status, 'playing');
    assert.equal(playing.marks.length, 5);
    assert.ok(!('solution' in playing));

    const lost = await (await guess({ id: dayId(), guesses: wrong })).json();
    assert.equal(lost.status, 'lost');
    assert.equal(lost.solution, getWordOfDay());

    const won = await (await guess({ id: dayId(), guesses: [wrong[0], getWordOfDay()] })).json();
    assert.equal(won.status, 'won');
    assert.deepEqual(await (await guess({ id: dayId(), guesses: ['zzzzzz'] })).json(), { valid: false });
});

test('guess: refuses the days to come and malformed requests', async () => {
    const guesses = wrongWords(1);
    for (const id of ['day:2999-01-01', 'day:2026-02-31', 'day:2020-01-01', `${dayId()}:1`, `suite:${today()}`, 'infinite:9:6:99999', 'x']) {
        assert.equal((await guess({ id, guesses })).status, 404, id);
    }
    for (const bad of [undefined, [], 'maison', [1], ['abc'], wrongWords(7)]) {
        assert.equal((await guess({ id: dayId(), guesses: bad })).status, 400);
    }
    const res = await fetch(`${url}/play/guess`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
    assert.equal(res.status, 400);
});

test('infinite: follows the options, refuses the others', async () => {
    const puzzle = await (await get('/play/infinite?length=8&tries=4')).json();
    assert.equal(puzzle.length, 8);
    assert.equal(puzzle.tries, 4);
    assert.match(puzzle.id, /^infinite:8:4:\d+$/);
    for (const query of ['length=30', 'tries=99', 'length=5&length=6']) {
        assert.equal((await get(`/play/infinite?${query}`)).status, 400, query);
    }
});

test('words routes', async () => {
    const all = await get('/words');
    assert.equal(all.headers.get('content-encoding'), 'gzip');
    assert.equal((await all.json()).length, words.length);
    assert.ok((await (await get('/words/6')).json()).every(word => word.length === 6));
    assert.equal((await (await get('/words/random/7')).text()).length, 7);
    assert.equal((await get('/words/random/60')).status, 404);
    assert.equal((await get('/words/abc')).status, 400);
});
