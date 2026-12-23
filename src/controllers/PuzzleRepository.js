const { createHmac, randomInt } = require('crypto');
const { words: answers } = require('../data/answers.json');
const { wordExists } = require('./WordRepository');

const DAY_LENGTH = 6;
const SUITE_LENGTHS = [5, 6, 7, 8, 9];
const DEFAULT_TRIES = 6;
const FIRST_DAY = '2024-01-01';

const httpError = (status, message) => Object.assign(new Error(message), { status });

/**
 * The answers are not stored anywhere: each mode reads the pool in an order that only
 * API_SECRET_KEY can rebuild, and the day number is the position in it. No database, no cron,
 * no "update" route to protect, and no repeated word until the whole pool has been played.
 */
const pools = new Map();
function pool(mode, length) {
  const secret = process.env.API_SECRET_KEY;
  if (!secret) throw httpError(503, 'API_SECRET_KEY is not configured');

  const key = `${mode}:${length}`;
  if (!pools.has(key)) {
    const rank = (word) => createHmac('sha256', secret).update(`${key}:${word}`).digest('hex');
    pools.set(key, answers
      .filter(word => word.length === length)
      .map(word => [rank(word), word])
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([, word]) => word));
  }
  return pools.get(key);
}

// The day changes at midnight in Paris, whatever the timezone of the server
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date());

function dailyWord(mode, length, date) {
  const list = pool(mode, length);
  const day = Math.round((Date.parse(date) - Date.parse(FIRST_DAY)) / 86400000);
  return list[day % list.length];
}

const getWordOfDay = (date = today()) => dailyWord('day', DAY_LENGTH, date);
const getSuiteOfDay = (date = today()) => SUITE_LENGTHS.map(length => dailyWord('suite', length, date));

// Reads a puzzle id, and refuses the ones of the days to come
function resolve(id) {
  const daily = /^(?:day|suite):(\d{4}-\d\d-\d\d)(?::([0-4]))?$/.exec(id);
  if (daily) {
    const [, date, index] = daily;
    const time = Date.parse(date);
    const real = !Number.isNaN(time) && new Date(time).toISOString().startsWith(date);
    if (real && date >= FIRST_DAY && date <= today()) {
      if (id.startsWith('day') && index === undefined) return { answer: getWordOfDay(date), tries: DEFAULT_TRIES };
      if (id.startsWith('suite') && index) return { answer: getSuiteOfDay(date)[index], tries: DEFAULT_TRIES };
    }
  }
  const infinite = /^infinite:([5-9]):([4-8]):(\d{1,5})$/.exec(id);
  if (infinite) {
    const [, length, tries, index] = infinite.map(Number);
    const answer = pool('infinite', length)[index];
    if (answer) return { answer, tries };
  }
  throw httpError(404, 'Unknown puzzle');
}

// What a player is allowed to know before the first guess
function describe(id) {
  const { answer, tries } = resolve(id);
  return { id, length: answer.length, first: answer[0], tries };
}

const getDayPuzzle = () => describe(`day:${today()}`);

function getSuitePuzzles() {
  const date = today();
  return SUITE_LENGTHS.map((_, index) => describe(`suite:${date}:${index}`));
}

const getInfinitePuzzle = (length, tries) =>
  describe(`infinite:${length}:${tries}:${randomInt(pool('infinite', length).length)}`);

// found: right place, exist: elsewhere in the word (never more often than the word contains it), absent
function mark(guess, answer) {
  const left = {};
  for (let i = 0; i < answer.length; i++) {
    if (guess[i] !== answer[i]) left[answer[i]] = (left[answer[i]] || 0) + 1;
  }
  return [...guess].map((letter, i) => {
    if (letter === answer[i]) return 'found';
    if (left[letter] > 0) {
      left[letter]--;
      return 'exist';
    }
    return 'absent';
  });
}

/**
 * Takes every guess since the first one, so that the server has nothing to remember.
 * The solution is only sent once the game is over.
 */
function play(id, guesses) {
  const { answer, tries } = resolve(id);
  const isWord = guess => typeof guess === 'string' && guess.length === answer.length && /^[a-z]+$/.test(guess);
  if (!Array.isArray(guesses) || !guesses.length || guesses.length > tries || !guesses.every(isWord)) {
    throw httpError(400, `"guesses" must hold 1 to ${tries} words of ${answer.length} letters, a-z only`);
  }
  if (!guesses.every(wordExists)) return { valid: false };

  const status = guesses.includes(answer) ? 'won' : guesses.length === tries ? 'lost' : 'playing';
  return {
    valid: true,
    status,
    marks: guesses.map(guess => mark(guess, answer)),
    ...(status !== 'playing' && { solution: answer }),
  };
}

module.exports = { today, getWordOfDay, getSuiteOfDay, getDayPuzzle, getSuitePuzzles, getInfinitePuzzle, mark, play }
