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
| `GET /words/random` | A random word (`?common=true` for an everyday word) |
| `GET /words/random/:length` | Same, with this length |
| `GET /words/exists/:word` | Tells if a word exists: `{ word, exists }` |
| `GET /day/word` 🔒 | A word that changes every day (token required) |
| `GET /day/suite` 🔒 | 5 words that change every day, from 5 to 9 letters (token required) |

The words of the day change at midnight, Paris time.

The [home page](https://french-words-api.vercel.app) documents each route and lets you try it. It is drawn from [`public/openapi.json`](public/openapi.json), which you can also import in Postman or Insomnia.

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

`src/data/common.json` holds the everyday words, used by `?common=true` and by the words of the day: remove or add a word there directly (it must also be in `words.json`).

# Sources

- [Grammalecte](https://grammalecte.net) dictionary, MPL 2.0, through [dictionary-fr](https://www.npmjs.com/package/dictionary-fr)
- [wordfreq](https://github.com/rspeer/wordfreq), used to select the common words

# Copyright & Token
You are free to download this API for your project, but if you do it, please credits me somewhere and link to this repository.   
The 🔒 routes need a token: message me to get one !

---
Roche Sébastien - 2023 
