const { createHmac } = require('crypto');
const { getCommonWords } = require('./WordRepository');

const DAY_LENGTH = 6;
const SUITE_LENGTHS = [5, 6, 7, 8, 9];
const FIRST_DAY = '2024-01-01';

/**
 * The words of the day are not stored anywhere: each list reads the common words in an order that
 * only API_SECRET_KEY can rebuild, and the day number is the position in it. No database, no cron,
 * no "update" route to protect, and no repeated word until the whole list has been used.
 */
const lists = new Map();
function list(name, length) {
  const secret = process.env.API_SECRET_KEY;
  if (!secret) throw Object.assign(new Error('API_SECRET_KEY is not configured'), { status: 503 });

  const key = `${name}:${length}`;
  if (!lists.has(key)) {
    const rank = (word) => createHmac('sha256', secret).update(`${key}:${word}`).digest('hex');
    lists.set(key, getCommonWords(length)
      .map(word => [rank(word), word])
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([, word]) => word));
  }
  return lists.get(key);
}

// The day changes at midnight in Paris, whatever the timezone of the server
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date());

function dailyWord(name, length, date) {
  const words = list(name, length);
  const day = Math.round((Date.parse(date) - Date.parse(FIRST_DAY)) / 86400000);
  return words[day % words.length];
}

const getWordOfDay = (date = today()) => dailyWord('day', DAY_LENGTH, date);
const getSuiteOfDay = (date = today()) => SUITE_LENGTHS.map(length => dailyWord('suite', length, date));

module.exports = { today, getWordOfDay, getSuiteOfDay }
