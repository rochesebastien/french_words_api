const express = require('express');
const router = express.Router();
const WordRepository = require('../controllers/WordRepository');

// The list only changes with a deployment: let the CDN answer instead of the function
const cached = (req, res, next) => {
    res.set('Cache-Control', 'public, max-age=3600, s-maxage=86400');
    next();
};

const parseLength = (req, res, next) => {
    if (!/^\d{1,2}$/.test(req.params.length)) {
        return res.status(400).send({ error: 'The length must be a number' });
    }
    req.wordLength = Number(req.params.length);
    next();
};

// get all the words
router.get('/', cached, (req, res) => res.send(WordRepository.getAllWords()));

// get a random word, with a length or not (?common=true for an everyday word)
router.get(['/random', '/random/:length'], (req, res, next) => (req.params.length ? parseLength(req, res, next) : next()), (req, res) => {
    const { common } = req.query;
    if (common !== undefined && !['true', 'false'].includes(common)) {
        return res.status(400).send({ error: '"common" must be true or false' });
    }
    const word = WordRepository.getRandomWord({ length: req.wordLength, onlyCommon: common === 'true' });
    if (!word) return res.status(404).send({ error: 'No word of this length' });
    res.set('Cache-Control', 'no-store').send(word);
});

// tell if a word exists
router.get('/exists/:word', cached, (req, res) => {
    const { word } = req.params;
    res.send({ word, exists: WordRepository.wordExists(word) });
});

// get the word(s) who have the same length
router.get('/:length', parseLength, cached, (req, res) => {
    res.send(WordRepository.getWordsOfLength(req.wordLength));
});

module.exports = router;
