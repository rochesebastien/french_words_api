# French Words API
[![](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/fr)
[![](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://wikipedia.org/wiki/JavaScript)
[![](https://img.shields.io/badge/npm-CB3837?style=for-the-badge&logo=npm&logoColor=white)](https://www.npmjs.com/)
[![](https://img.shields.io/badge/Express.js-404D59?style=for-the-badge)](https://expressjs.com)
[![](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com)


This API gives you access to all French language words (without accent).  
It was made for another personal project that you can see here:

- https://github.com/rochesebastien/mutos  
- https://mutosgame.vercel.app


# Features

About 421,000 French words, inflected forms included, without accents.

| Route | Description |
| --- | --- |
| `GET /words` | All the words |
| `GET /words/:length` | All the words with this length |
| `GET /words/random` | A random word |
| `GET /words/random/:length` | A random word with this length |
| `GET /play/day` | Word of the day to guess: `{ id, length, first, tries }` |
| `GET /play/suite` | Suite of the day to guess: 5 puzzles, from 5 to 9 letters |
| `GET /play/infinite?length=6&tries=6` | A random puzzle (`length` from 5 to 9, `tries` from 4 to 8) |
| `POST /play/guess` | The referee: marks each letter of the guesses (well placed, misplaced, absent) |
| `GET /day/word` 🔒 | The word of the day itself (token required) |
| `GET /day/suite` 🔒 | The suite of the day itself (token required) |

The words of the day change at midnight, Paris time.

The [home page](https://french-words-api.vercel.app) documents each route and lets you try it. It is drawn from [`public/openapi.json`](public/openapi.json), which you can also import in Postman or Insomnia.

### Playing a puzzle

Send every guess since the first one; the server keeps nothing between two requests.

```bash
curl -X POST https://french-words-api.vercel.app/play/guess \
  -H 'Content-Type: application/json' \
  -d '{ "id": "day:2026-01-31", "guesses": ["maison", "mouton"] }'
```

- `{ "valid": false }`: one of the guesses is not in the dictionary
- `{ "valid": true, "status": "playing", "marks": [["found", "absent", "exist", ...], ...] }`: `status` becomes `won` or `lost`, and `solution` is then added

# Get started

If you want you can use it on your side locally. To run it, you simply need to follow this steps : 

### Clone
 
First you need to clone this repo, so open a terminal and copy paste this : 
 ```bash
git clone https://github.com/rochesebastien/french_words_api
```

### Install dependencies
 ```bash
cd french_words_api
npm install
```

### Configure
Copy `.env.example` to `.env` and set `API_SECRET_KEY`. It signs the access tokens and picks the words of the day: without it, only the `/words` routes work.

# Running environnements
In this API, you have to type of environnement :

- **DEV** : restarts the API when a file changes
 ```bash
npm run dev
```
- **PROD** : just using node to start entry file index.js, use it on production : 
 ```bash
npm run start
```

# Maintenance

- `npm test` : run the tests
- `npm run token -- <name> [duration]` : create an access token (valid 365 days by default). Changing `API_SECRET_KEY` revokes them all
- `npm run words:update` : add the words of `dictionary-fr` and of `src/data/extra-words.txt` to `src/data/words.json`

`src/data/answers.json` holds the common words the puzzles are picked from: remove or add a word there directly (it must also be in `words.json`).

# Sources

- [Grammalecte](https://grammalecte.net) dictionary, MPL 2.0, through [dictionary-fr](https://www.npmjs.com/package/dictionary-fr)
- [wordfreq](https://github.com/rspeer/wordfreq), used to select the common words

# Copyright & Token
You are free to download this API for your project, but if you do it, please credits me somewhere and link to this repository.   
The 🔒 routes need a token: message me to get one !

---
Roche Sébastien - 2023 
