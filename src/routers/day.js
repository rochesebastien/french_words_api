const express = require('express');
const router = express.Router();
const authenticateToken = require('../middlewares/authenticateToken');
const DayRepository = require('../controllers/DayRepository');

// Token only: a word of the day that anyone can read is not worth guessing
router.use(authenticateToken, (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

const toRows = (words) => {
    const changed_date = DayRepository.today();
    return words.map((word, index) => ({ id: index + 1, word, changed_date }));
};

// get word of the day
router.get('/word', (req, res) => res.send(toRows([DayRepository.getWordOfDay()])));

// get suite of the day
router.get('/suite', (req, res) => res.send(toRows(DayRepository.getSuiteOfDay())));

module.exports = router;
