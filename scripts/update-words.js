/**
 * Adds to src/data/words.json the words of:
 *  - the French dictionary of Grammalecte (npm package dictionary-fr, MPL 2.0), with every inflected form
 *  - src/data/extra-words.txt, for the recent words that this dictionary does not have yet
 * Nothing is ever removed, except duplicates. Usage: npm run words:update
 */
const fs = require('fs');
const path = require('path');

const DATA = path.join(__dirname, '../src/data');
const DICTIONARY = path.dirname(require.resolve('dictionary-fr'));
const readLines = (file) => fs.readFileSync(file, 'utf8').split('\n');

const normalize = (word) => word
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/\p{M}/gu, '');

// Hunspell suffixes: "SFX flag strip add/flags condition". The prefixes are only elisions (l', d'...) and units.
const suffixes = {};
for (const line of readLines(path.join(DICTIONARY, 'index.aff'))) {
    const [type, flag, strip, add, condition] = line.split(/\s+/);
    if (type !== 'SFX' || condition === undefined) continue;
    (suffixes[flag] ??= []).push({
        strip: strip === '0' ? '' : strip,
        add: add.split('/')[0].replace(/^0$/, ''),
        condition: new RegExp(`${condition}$`),
    });
}

function* inflect(entry) {
    const [word, flags = ''] = entry.trim().split(/[\s]/)[0].split('/');
    // Proper nouns, symbols and acronyms start with (or contain) an uppercase letter
    if (word !== word.toLowerCase()) return;
    const list = flags.match(/../g) || [];
    if (list.includes('{}')) return; // forbidden word
    if (!list.includes('()')) yield word;
    for (const flag of list) {
        for (const { strip, add, condition } of suffixes[flag] || []) {
            if (word.endsWith(strip) && condition.test(word)) yield word.slice(0, word.length - strip.length) + add;
        }
    }
}

const current = JSON.parse(fs.readFileSync(path.join(DATA, 'words.json'), 'utf8')).words;
const words = new Set(current.map(normalize));
const before = words.size;

// Under 4 letters the dictionary mostly has units and abbreviations (km, cf, dr...): extra-words.txt has the real ones
for (const entry of readLines(path.join(DICTIONARY, 'index.dic')).slice(1)) {
    for (const word of inflect(entry)) {
        const normalized = normalize(word);
        if (/^[a-z]{4,}$/.test(normalized) && /[aeiouy]/.test(normalized)) words.add(normalized);
    }
}
for (const line of readLines(path.join(DATA, 'extra-words.txt'))) {
    if (line.trim() && !line.startsWith('#')) words.add(normalize(line.trim()));
}

const sorted = [...words].sort();
fs.writeFileSync(path.join(DATA, 'words.json'), JSON.stringify({ words: sorted }, null, 0).replace(/","/g, '",\n"') + '\n');
console.log(`${current.length} entries (${before} unique) -> ${sorted.length} words, ${sorted.length - before} added`);
