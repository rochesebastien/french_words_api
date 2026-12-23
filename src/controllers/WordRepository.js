const { words } = require('../data/words.json');
const { words: common } = require('../data/common.json');

function groupByLength(list) {
  const groups = new Map();
  for (const word of list) {
    if (!groups.has(word.length)) groups.set(word.length, []);
    groups.get(word.length).push(word);
  }
  return groups;
}

const dictionary = new Set(words);
const byLength = groupByLength(words);
const commonByLength = groupByLength(common);

const getAllWords = () => words;
const getWordsOfLength = (length) => byLength.get(length) || [];
const getCommonWords = (length) => commonByLength.get(length) || [];

// The dictionary has neither accents nor uppercase letters
const normalize = (word) => word.toLowerCase()
  .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
  .normalize('NFD').replace(/\p{M}/gu, '');
const wordExists = (word) => dictionary.has(normalize(word));

// undefined when no word has this length
function getRandomWord({ length, onlyCommon = false } = {}) {
  const list = length === undefined
    ? (onlyCommon ? common : words)
    : (onlyCommon ? getCommonWords(length) : getWordsOfLength(length));
  return list[Math.floor(Math.random() * list.length)];
}

module.exports = { getAllWords, getWordsOfLength, getCommonWords, wordExists, getRandomWord }
