const { words } = require('../data/words.json');

const dictionary = new Set(words);
const byLength = new Map();
for (const word of words) {
  if (!byLength.has(word.length)) byLength.set(word.length, []);
  byLength.get(word.length).push(word);
}

const getAllWords = () => words;
const getWordsOfLength = (length) => byLength.get(length) || [];
const wordExists = (word) => dictionary.has(word);

// undefined when no word has this length
function getRandomWord(length) {
  const list = length === undefined ? words : getWordsOfLength(length);
  return list[Math.floor(Math.random() * list.length)];
}

module.exports = { getAllWords, getWordsOfLength, wordExists, getRandomWord }
