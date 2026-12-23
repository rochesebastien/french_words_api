const express = require('express');
const router = express.Router();
const PuzzleRepository = require('../controllers/PuzzleRepository');

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

// get what is public about the word of the day (length, first letter...)
router.get('/day', (req, res) => res.send(PuzzleRepository.getDayPuzzle()));

// same for each word of the suite of the day
router.get('/suite', (req, res) => res.send(PuzzleRepository.getSuitePuzzles()));

// get a random puzzle
router.get('/infinite', (req, res) => {
    const { length = '6', tries = '6' } = req.query;
    if (!/^[5-9]$/.test(length) || !/^[4-8]$/.test(tries)) {
        return res.status(400).send({ error: '"length" goes from 5 to 9 and "tries" from 4 to 8' });
    }
    res.send(PuzzleRepository.getInfinitePuzzle(Number(length), Number(tries)));
});

// check the guesses of a player : { id, guesses: ["maison", ...] }
router.post('/guess', (req, res) => {
    const { id, guesses } = req.body || {};
    res.send(PuzzleRepository.play(String(id), guesses));
});

module.exports = router;
