# ODDFISH

**Seven prompts a day. Obvious answers barely sink you. Odd ones reach the trench floor.**

ODDFISH is an 8-bit daily trivia dive. Each prompt asks you to *name something*, and every correct answer counts, but rarer answers are worth more. Every point sinks your little yellow sub 10 metres deeper, past kelp, a shipwreck, glowing jellies and a whale fall, down to the trench floor at 7,000 m.

Every prompt hides exactly **two KRAKEN answers**. Find one and something enormous wakes up.

## How to play

- **Daily Dive:** 7 prompts, the same for everyone, 25 seconds each. One scored dive per day; a new one starts at midnight Eastern Time. Keep your streak alive.
- Type any correct answer. Capitals, accents, "the", plurals and small typos are forgiven. If an answer isn't in the logbook, try another before the timer runs out.
- Rarer answers score more:

| Tier | Points | Depth | What it means |
|---|---|---|---|
| Minnow | 10 | 100 m | The answer everyone gives |
| Clever Clam | 15 | 150 m | The "clever" pick everyone else thought of too |
| Mackerel | 30 | 300 m | A solid, well-known answer |
| Moray | 60 | 600 m | Real knowledge |
| Anglerfish | 85 | 850 m | A deep cut |
| **KRAKEN** | **100** | **1,000 m** | One of the two rarest finds |

A perfect 700 reaches the **trench floor (7,000 m)**. The zones on the way down are Sunlight (0–200 m), Twilight (to 1,000 m), Midnight (to 4,000 m), Abyss (to 6,000 m) and the Hadal Trench.

## Modes

- **Daily Dive:** the shared daily challenge. It rotates through all 112 prompts in a new order each cycle.
- **Free Dive:** unlimited random 7-prompt dives.
- **Themed Packs:** Word Reef (words), Silver Screen (movies & TV), Sports Trench, Atlas Depths (geography), Sonar Sounds (music), Wild Things (animals), The Galley (food & drink), Lab & Cosmos (science & space). 14 prompts each.
- **Depth Charge:** a pass-and-play party game for 2–8 people. Name an answer to pass the sea mine before its hidden fuse blows. No repeats, a KRAKEN answer earns an extra life, and the last diver floating wins.
- **Archive:** replay any past Daily Dive.
- **Leaderboard:** today's deepest divers, best dive, total depth and krakens caught.
- **Logbook:** streaks, averages, catches by tier and best depth per pack.
- **Share:** copy an emoji-grid result for your group chat.

## Files

```
index.html            page shell
css/style.css         pixel styling
js/questions.js       the question bank (112 prompts, ~9,900 accepted answers)
js/matcher.js         answer matching (aliases, plurals, typo tolerance)
js/leaderboard.js     online / local leaderboard
js/config.js          optional Supabase keys for an online board outside Claude
js/game.js            the game: ocean scene, dive engine, KRAKEN animation, modes
tools/check-questions.js  validates the question bank
docs/research.md      research notes on the rare-answer trivia format
```

No build step and no dependencies. It is plain HTML, CSS and JavaScript.

## Run it locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Put it on GitHub Pages

In this repo: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / root → Save**. After a minute the game is live at `https://<your-username>.github.io/<repo-name>/`.

## Online leaderboard

- **Inside Claude** (the published artifact), the leaderboard uses the artifact's built-in shared database automatically. Everyone who can open the game reads the board. Posting a score needs Contributor access or higher, so share the artifact with friends as **Contributors**.
- **On GitHub Pages or any other host**, connect a free [Supabase](https://supabase.com) project:
  1. Create a project, open the **SQL editor** and run:

     ```sql
     create table oddfish_lb (
       player_id text primary key,
       name text not null default 'Diver',
       date text, score int, depth int, tiers text,
       best int default 0, total int default 0, dives int default 0,
       krakens int default 0, streak int default 0,
       updated_at timestamptz default now()
     );
     alter table oddfish_lb enable row level security;
     create policy "anyone can read" on oddfish_lb for select using (true);
     create policy "anyone can post" on oddfish_lb for insert
       with check (char_length(name) <= 18 and score between 0 and 700);
     create policy "anyone can update" on oddfish_lb for update using (true)
       with check (char_length(name) <= 18 and score between 0 and 700);
     ```
  2. Copy the **Project URL** and the public **anon key** (Project settings → API) into `js/config.js`.
  3. Commit and push. The board switches online automatically.

  This setup is fine for friends. Because there are no accounts, a determined player could edit someone else's row; add Supabase Auth if you need it locked down.
- With neither set up, scores stay on the player's own device.

## Editing questions

Each prompt in `js/questions.js` is:

```js
["packId", "Name a type of shark", "shark", "minnow,answers|clever clam|mackerel|moray|anglerfish|kraken one,kraken two"]
```

- Six tiers separated by `|`, from most common to rarest. Answers are separated by `,`, and spellings of one answer by `/` (`t-rex/tyrannosaurus rex`).
- The third field lists words matching ignores: `shark` lets "tiger" match "tiger shark". A leading `^` strips a prefix, so `^mount` lets "fuji" match "mount fuji".
- Every prompt needs **exactly two** KRAKEN answers.

After editing, run the checker. It catches duplicate answers, the wrong number of KRAKEN answers and answers that collide through typo matching:

```bash
node tools/check-questions.js
```

## Answer data credits

Hand-curated lists were extended with these open datasets. Imported answers sit in the Anglerfish tier and are marked strict (`~`): short names must be spelled exactly.

- [dariusk/corpora](https://github.com/dariusk/corpora) (CC0): dog breeds, dinosaurs, fruits, vegetables, herbs and spices, breads, pizza toppings, music genres, instruments, scientists, gemstones, rivers, seas
- [Natural Earth](https://www.naturalearthdata.com) (public domain): islands, mountain ranges, deserts
- [plotly/datasets volcano_db](https://github.com/plotly/datasets) (Smithsonian Global Volcanism Program data): volcanoes
- [github-linguist/linguist](https://github.com/github-linguist/linguist) (MIT): programming languages
- [paiv/fci-breeds](https://github.com/paiv/fci-breeds): FCI dog breeds
- [teijo/iba-cocktails](https://github.com/teijo/iba-cocktails): IBA cocktails
- [KostaSav/hp-api](https://github.com/KostaSav/hp-api): Harry Potter characters
- [akabab/starwars-api](https://github.com/akabab/starwars-api): Star Wars characters

To test answer matching after editing questions: `node tools/check-questions.js` and `node tools/test-typing.js`.

## Credits

ODDFISH is an independent fan-made game inspired by the rare-answer daily trivia format popularised by Krillion. It is not affiliated with or endorsed by Krillion or its creator. All names, pixel art, sounds and questions here are original.
