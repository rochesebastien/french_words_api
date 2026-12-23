const express = require('express');
const router = express.Router();
const authenticateToken = require('../middlewares/authenticateToken');
const PuzzleRepository = require('../controllers/PuzzleRepository');

// These routes give the answers: token only. Games must use /play instead.
router.use(authenticateToken, (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

const toRows = (words) => {
    const changed_date = PuzzleRepository.today();
    return words.map((word, index) => ({ id: index + 1, word, changed_date }));
};

// get word of the day
router.get('/word', (req, res) => res.send(toRows([PuzzleRepository.getWordOfDay()])));

// get suite of the day
router.get('/suite', (req, res) => res.send(toRows(PuzzleRepository.getSuiteOfDay())));

module.exports = router;
