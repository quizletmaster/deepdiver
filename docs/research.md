# How Krillion turns rare answers into depth

Krillion (krillion.io) is a free daily browser trivia game. A pseudonymous solo developer called "kp" released it on 15 July 2026. Every day, all players get the same **seven "Name a…" prompts**. They have **25 seconds per prompt** to type an answer, and each accepted answer is scored by how rare it is on a hand-curated list. There are six tiers: **Plankton 10, Too Clever 15, Schooler 30, Rare 60, Deep Cut 85 and One in a Krillion 100**. **Every point is 10 m of dive depth**, so a perfect 700-point run reaches **7,000 m**. Rarity is not counted from the crowd. The official FAQ says answer sets are pooled from dictionaries, wikis and encyclopedias. Some prompts are scored against a word-familiarity database; others get "LLM assistance and a manual pass". Autocorrect also checks aliases. The top "gem" is picked partly because it is satisfying to find, not only because it is rare. Around the daily game sit several extras. ∞Unlimited (the Endless Dive) and the Archive come with a one-time unlock of about $5 that also removes ads. There are four themed packs of 30 games each; only Words & Language is free, in beta, and a Music pack is "coming soon". Puffer Party is a real-time "hot potato" multiplayer mode. My Krillion holds your stats and nine "dive buddies" unlocked by streaks, and there is a friends-only daily leaderboard. The look is "aquatic pixel art", with theme colour `#050a14` and a pixel fish icon for each tier (Deep Cut is an anglerfish). In this pass I read the server-rendered pages of krillion.io directly, including the full FAQ, plus a fan scrape of the official friends API. The client-rendered game screens were not visible, so **tier colours, animations, sounds, fonts and the exact share string are still unknown**. A recreation has to design those originally anyway. Every Minecraft, space and "Infinite" variant is unofficial and changes the rules.

## Three evidence grades separate fact from folklore

The brief says krillion.io could not be fetched, and that is only half true. The shell proxy does refuse krillion.io. But on 4 Dec 2026 the web-fetch tool returned the server-rendered HTML of krillion.io/, /faq, /account, /packs, /party, /privacy and /friends. The researcher behind `modes_packs_and_social.md` had read most of these already. Those pages show the menu, the metadata, the complete FAQ, the stats labels, the dive-buddy roster, the pack list and the privacy policy. The game itself draws in the browser after load ("descending…" is all the shell shows). So **no one on the team saw a prompt screen, the timer, a tier reveal, the results page or the share text**. Every claim below carries one of four grades.

| Grade | Meaning | Main sources |
|---|---|---|
| **Official** | Read on krillion.io in Dec 2026, or returned by the official `/api/friends` endpoint | krillion.io pages; [krillion-stats scrape](https://github.com/zfine416/krillion-stats) |
| **Press** | Independent outlets describing the official game | [Wikipedia](https://en.wikipedia.org/wiki/Krillion), [Beebom](https://beebom.com/puzzle/krillion/), [MobileSyrup](https://mobilesyrup.com/2026/11/30/trivia-game-krillion-dive-deep-rare-answers/), [TechWiser](https://techwiser.com/krillion-answers-today/) |
| **Guide** | SEO guides and directories that paraphrase the FAQ, sometimes out of date | [aiidelist](https://aiidelist.com/blog/krillion-game-guide-how-to-play-rare-answers), [SimilarLabs](https://similarlabs.com/blog/krillion-unlimited-guide), [mokigame](https://mokigame.com/guides/krillion-puffer-party) |
| **Clone** | Fan games with their own rules; never the spec | krillion.cc, krilion.app, krillion.lol, playdaily.org and others |

## Seven prompts, 25 seconds, one scored dive a day

The site's meta description is the rulebook in miniature: **"Seven prompts a day, same for everyone. Rare answers sink you deeper. Obvious ones barely count. One in a krillion."** The page title is "Krillion · the daily dive" ([krillion.io](https://krillion.io/)). Prompts are open category requests, always phrased "Name a/an…", and answers are typed, not picked from a list ([Beebom](https://beebom.com/puzzle/krillion/)). The **25-second timer** is press-grade, not official. Every independent outlet agrees on it: Beebom writes "You have 25 seconds to input an answer", and MobileSyrup notes that "with only 25 seconds to answer, you can't easily run to Google" ([MobileSyrup](https://mobilesyrup.com/2026/11/30/trivia-game-krillion-dive-deep-rare-answers/)). But no official page I could read states it. The other figures in the notes come from elsewhere. About 20 seconds is the rule on the independent krillion.org ([Peerlist](https://peerlist.io/chaodit/project/krillion--play-and-explore-rareanswer)). Six questions at 20 seconds is the rule on the unaffiliated krillionio.com ([aiidelist](https://aiidelist.com/blog/krillion-game-guide-how-to-play-rare-answers)). And "15 seconds each" appears in the title of a Threads post that nobody could open ([Threads](https://www.threads.com/@brentbushnell/post/Ddl9j_lHIwo/krillion-seven-prompts-seconds-each-the-rarer-your-answer-the-deeper-you-dive/)), so it may describe an early build.

Players get **one attempt at the daily challenge** and need no account ([Beebom](https://beebom.com/puzzle/krillion/)). The official My Krillion page says **"each new day starts at midnight Eastern Time"**, that streaks count consecutive daily dives, and that "archive replays don't extend your streak" ([krillion.io/account](https://krillion.io/account)). Dives are numbered one per day: **#78 on 1 Oct** ([krilliongame.com](https://krilliongame.com/krillion-answers/2026-10-01/)), **#131 on 23 Nov** ([TheWordFinder](https://www.thewordfinder.com/misc-solvers/krillion-answers/2026-11-23/)), **#139 on 1 Dec** ([GameRant](https://gamerant.com/krillion-answers-today-december-1-2026-dive-139/)) and **#140 on 2 Dec 2026** ([TechWiser](https://techwiser.com/krillion-answers-today/)). Counting back puts Dive #1 on 16 July, the day after Wikipedia's 15 July release date ([Wikipedia](https://en.wikipedia.org/wiki/Krillion)).

The score is a **plain sum, and a missed prompt scores zero**. A fan repo scrapes the official friends API every hour. The API returns each answer's tier and points ([krillion-stats](https://github.com/zfine416/krillion-stats)). In the saved data, one player's 520 is exactly 85+85+60+60+85+60+85. Another player's 330 includes an empty answer stored with no tier and 0 points ([all.json](https://raw.githubusercontent.com/zfine416/krillion-stats/main/docs/data/all.json)). Neither that data nor any guide shows multipliers, time bonuses or streak bonuses ([aiidelist](https://aiidelist.com/blog/krillion-game-guide-how-to-play-rare-answers)).

### Matching is alias-aware fuzzy lookup against a fixed list

The FAQ is unusually frank about answer checking ([krillion.io/faq](https://krillion.io/faq)). Answer sets are built "by aggregating datasets (dictionaries, wiki pages, encyclopedias, whatever sources the question calls for)", then merged and cleaned. "Some questions have thousands of accepted answers", and many of them have aliases. **"Autocorrect checks those aliases too, so being a letter or two off one of them can turn your guess into something you weren't expecting."** The FAQ's own example is the reverse of how the notes summarised it. The fish **Threebanded Sheephead** has "sea donkey" as an alias, so typing "sea monkey" can autocorrect into it. When a fair answer is missing, the developer's explanation is simply "Because I didn't find it, sorry." The FAQ documents no live AI fallback. So an unlisted but valid answer is rejected. The AI check for unlisted answers belongs to the PlayDaily clone ([SimilarLabs](https://similarlabs.com/blog/krillion-unlimited-guide)).

Prompt boundaries are strict: an "EU member state" prompt excludes Switzerland even though it is European ([aiidelist](https://aiidelist.com/blog/krillion-game-guide-how-to-play-rare-answers)). The scraped data also shows the leniency players complain about. "Italy" scored Schooler on "Name a country where at least 50% of people speak English". A two-letter "Su" scored Deep Cut on a space-object prompt ([all.json](https://raw.githubusercontent.com/zfine416/krillion-stats/main/docs/data/all.json)). Both fit the criticism that the checker sometimes rejects right answers and accepts wrong ones ([Her Campus](https://www.hercampus.com/?p=2311898); [Wikipedia](https://en.wikipedia.org/wiki/Krillion)). Stored answers come back under canonical display names such as "Saint Kitts and Nevis" and "ZeroZeroZero".

Guest daily answers are "checked and then discarded". Answers from the free practice dive are recorded to tune scoring ([krillion.io/privacy](https://krillion.io/privacy)). Friends cannot see a day's answers until midnight ET ([krillion-stats](https://github.com/zfine416/krillion-stats)).

Several things remain **undocumented anywhere**: whether you can resubmit after a rejection, whether a skip button exists, how plurals, case, leading articles and diacritics are handled, and what message appears for an invalid answer. The best guide evidence is a tip to retry "a clearer spelling… before the timer expires" ([aiidelist](https://aiidelist.com/blog/krillion-game-guide-how-to-play-rare-answers)). That implies resubmission works until time runs out, but it is unconfirmed.

## Six curated tiers price every answer from 10 to 100

The scraped API data confirms four tier keys and their points: `plankton` 10, `schooler` 30, `rare` 60 and `deepcut` 85. The other two tiers did not appear in that sample. Their values, Too Clever 15 and One in a Krillion 100, rest on unanimous press and guide reporting ([Wikipedia](https://en.wikipedia.org/wiki/Krillion); [Beebom](https://beebom.com/puzzle/krillion/); [TechWiser](https://techwiser.com/krillion-answers-today/)). Official pages back the names independently. Three dive buddies are named after tiers, the root page loads an asset at `tiers/krillion.png`, and the FAQ uses "too clever", "deep cuts" and "the Krillion" as terms.

| Tier (common → rare) | Points | Depth | API key | Linked art or unlock | Grade |
|---|---|---|---|---|---|
| Plankton | 10 | 100 m | `plankton` | none known | Official |
| Too Clever | 15 | 150 m | not in sample | FAQ defines it | Name official; points press |
| Schooler | 30 | 300 m | `schooler` | "Schooler" buddy, 5-day streak | Official |
| Rare | 60 | 600 m | `rare` | "Rare Squid" buddy, 14 days | Official |
| Deep Cut | 85 | 850 m | `deepcut` | pixel anglerfish icon; "Deep Cut Angler" buddy, 30 days | Official + press |
| One in a Krillion | 100 | 1,000 m | not in sample | `tiers/krillion.png`; FAQ calls it "the gem" | Asset official; points press |

Sources: [all.json](https://raw.githubusercontent.com/zfine416/krillion-stats/main/docs/data/all.json), [krillion.io/account](https://krillion.io/account), [krillion.io](https://krillion.io/), [MobileSyrup](https://mobilesyrup.com/2026/11/30/trivia-game-krillion-dive-deep-rare-answers/), [Beebom](https://beebom.com/puzzle/krillion/).

**Rarity is an editorial label, not a vote share.** The FAQ answers "how is rarity determined?" with "Depends on the question." Some prompts "can be scored entirely mechanically against a familiarity database of how often a word or name actually turns up in what people read and write." Others "get a combination of LLM assistance and a manual pass." The top tier is chosen differently. "The Krillion isn't chosen on rarity alone. Past a certain depth, rarity gets hard to disambiguate, so the gem is also picked for fun factor: the answer that's most satisfying to land on." It "should be something at least a few of you actually get" ([krillion.io/faq](https://krillion.io/faq)). That is why a Krillion can be less obscure than some Deep Cuts.

Wikipedia says there is "usually only one One in a Krillion answer, though it can range anywhere from 0-3" ([Wikipedia](https://en.wikipedia.org/wiki/Krillion)). Read in context this is per prompt, and TechWiser lists exactly one per prompt for Dive #140. Clones such as Krillion Infinite, Minecraft Krillion and Krillion Space claim crowd-measured rarity instead ([SimilarLabs](https://similarlabs.com/zh/p/krillion); [beatcopgame](https://beatcopgame.com/?p=74208)). That is a real design fork, not the original's method.

**"Too Clever" is a soft penalty, not a rejection.** The FAQ defines it in full as "the go-to 'obscure' pick that isn't actually that obscure" ([krillion.io/faq](https://krillion.io/faq)). Wikipedia says it "only appears occasionally" ([Wikipedia](https://en.wikipedia.org/wiki/Krillion)). At 15 points it pays more than the obvious answer but less than an honest middling one. It punishes the stock answer people reach for when they try to sound clever.

**Tier colours exist, but nobody recorded the palette.** Players describe results as colour-coded: "I was quite surprised that Forretress was red", "my beloved Jake Guentzel was only red", and "mostly purples and reds" ([Bulbagarden](https://bulbagarden.net/threads/the-krillion-thread.311931/)). "Only red" implies red sits below the tier that fan hoped for. That contradicts the notes' inference that red marks the rare end, and the order of red versus purple cannot be pinned down. A **colourblind-mode setting** exists ([krillion.io/privacy](https://krillion.io/privacy)), which confirms that colour carries tier meaning. Each tier also has its own pixel-art fish ([MobileSyrup](https://mobilesyrup.com/2026/11/30/trivia-game-krillion-dive-deep-rare-answers/)).

### Real prompts show the grammar and the tier spread

The scraped friends data gives real tier labels for two full daily sets: 11 Nov and 30 Nov 2026 ([all.json](https://raw.githubusercontent.com/zfine416/krillion-stats/main/docs/data/all.json)).

| Prompt (date) | Plankton | Schooler | Rare | Deep Cut |
|---|---|---|---|---|
| Name a named object in space that's bigger than Earth's Moon (like Jupiter) — 11 Nov | Saturn | Milky Way | Orion Nebula | — |
| Name a country where at least 50% of people speak English — 11 Nov | — | South Africa | — | Solomon Islands; Saint Kitts and Nevis |
| Name a one-word animal that starts with T — 11 Nov | — | — | Tapir; Tarpon; Trilobite | — |
| Name something that has a needle — 11 Nov | — | Speedometer | Ball pump; Blood collection set | — |
| Name an original movie or show from Netflix, Prime Video, Apple TV, or Disney+ — 11 Nov | The Mandalorian | — | — | ZeroZeroZero; Tehran; Nocturne |
| Name a character from Mario, Zelda, Donkey Kong, Sonic, or Kirby — 11 Nov | — | Knuckles; Toad | — | Sphynx; Sam |
| Name a bone or joint in the human body — 30 Nov | Femur | — | — | Vomer |
| Name a country ending in -ia — 30 Nov | — | Albania | Tanzania | — |
| Name something used to do laundry — 30 Nov | — | Dryer sheets | Starch | — |
| Name a part of a musical instrument — 30 Nov | — | Snare drum | Truss rod | — |
| Name something a weather forecast predicts — 30 Nov | — | — | Dew point | — |

TechWiser lists the One in a Krillion answers for every prompt in Dive #140 (2 Dec) ([TechWiser](https://techwiser.com/krillion-answers-today/)):

| Prompt | One in a Krillion answer |
|---|---|
| Name a shoe brand | Karhu |
| Name a country that shares a land border with exactly one or two other countries | Equatorial Guinea |
| Name a website or app where you can list something for sale | BeatStars |
| Name a military term for a group of soldiers (like army) | Forlorn hope |
| Name a sports team whose logo contains blue | SC Paderborn |
| Name a superhero with no superpowers (enhanced strength, stamina, reflexes, and senses are OK) | Superbarrio Gómez |
| Name an animal without legs (no fish) | Ocean quahog |

Wikipedia adds "Name a bird that lives in or by water" and "Name a field of study that ends in -graphy" ([Wikipedia](https://en.wikipedia.org/wiki/Krillion)). The pattern is consistent. A prompt is "Name a/an" plus a category. Often it adds a restricting clause ("whose logo contains blue") or a spelling rule ("ending in -ia"). Sometimes a parenthetical gives an anchor ("like Jupiter"), an exclusion ("no fish") or a relaxation ("…are OK").

Plankton answers are the first thing anyone says (Saturn, Femur). Schooler answers are well-known second picks. Rare answers take real knowledge (Truss rod, Dew point). Deep Cuts are specialist knowledge (Vomer, Solomon Islands). The Krillion is a real but niche entity that is fun to land on: a Finnish shoe brand, a Mexican real-life "superhero".

## Every point sinks the diver 10 metres toward a 7,000 m floor

Depth is score on a different scale: "every point adding 10 meters to your dive depth" ([Beebom](https://beebom.com/puzzle/krillion/)). Players "begin at the ocean's surface" and go deeper with each answer ([MobileSyrup](https://mobilesyrup.com/2026/11/30/trivia-game-krillion-dive-deep-rare-answers/)). So a single answer moves the diver between **100 m (Plankton) and 1,000 m (Krillion)**, and the maximum is **700 points = 7,000 m**. aiidelist's benchmarks: seven Rares give 4,200 m, seven Deep Cuts give 5,950 m, and a typical mixed run (10, 30, 60, 85, 15, 100, 60) gives 3,600 m ([aiidelist](https://aiidelist.com/blog/krillion-game-guide-how-to-play-rare-answers)). Real friend-league scores of 520 and 445 equal 5,200 m and 4,450 m ([all.json](https://raw.githubusercontent.com/zfine416/krillion-stats/main/docs/data/all.json)). One student writer describes friends sharing scores and mentions averages above 300 ([Her Campus](https://www.hercampus.com/?p=2311898)).

Guides speak of reaching "the trench floor", but no source defines it. **No official depth zones, landmarks or creatures along the descent are documented.** SimilarLabs could not confirm the depth conversion from signed-out checks at all ([SimilarLabs](https://similarlabs.com/blog/krillion-unlimited-guide)). The most likely reading is that the trench floor is simply the 7,000 m end of a perfect dive.

For an original build, real ocean zones fit this range naturally: sunlit, twilight, midnight, abyssal, then hadal trenches below about 6,000 m. Clones already do this. UnlimitedKrillion renames its tiers Surface, Reef, Twilight, Midnight and Abyss ([SimilarLabs](https://similarlabs.com/blog/krillion-unlimited-guide)), and krillioninfinite.org labels depths "Midnight zone" and "Hadal zone" ([krillioninfinite.org](https://krillioninfinite.org/krillion-categories)). Other clones change the scale itself: krillion.games uses 2 m per point, and PlayDaily's Endless ocean extends 250 km ([SimilarLabs](https://similarlabs.com/blog/krillion-unlimited-guide)).

## Nine menu items wrap the daily ritual in paid and social layers

The official menu sits under the heading "Dive in". Two external links follow it: "Merch: Tees, sweats & caps" (shop.krillion.io, tagged `utm_campaign=merch_launch`) and "Try Chainle: Fun word association game made by my little brother" ([krillion.io/account](https://krillion.io/account)).

| Menu label | Route | What it is |
|---|---|---|
| Daily dive | `/` | The free 7-prompt daily |
| ∞Unlimited | `/unlimited/classic` | Paid endless play ("The Endless Dive") |
| Puffer Party | `/party` | Real-time multiplayer hot potato |
| ⟲ Archive | `/archive` | Paid replays of past dailies |
| Themed packs | `/packs` | Four packs of 30 games, one more coming |
| My Krillion | `/account` | The "logbook": stats, streaks, dive buddies, sync |
| Friends | `/friends` | Invites and a friends-only daily leaderboard |
| Settings | no URL (in-page panel) | Sound, colourblind mode, character |
| FAQ | `/faq` | Developer Q&A |

### Unlimited and Archive sit behind one $5 unlock

Unlimited "adds extra trivia rounds beyond the daily set" as "an optional paid unlock". Archive replays past challenges and needs "the required unlock" ([Beebom](https://beebom.com/puzzle/krillion/)). MobileSyrup puts the price at **$5 to "remove ads and access additional features, like an 'unlimited' mode or the archive"** ([MobileSyrup](https://mobilesyrup.com/2026/11/30/trivia-game-krillion-dive-deep-rare-answers/)). SimilarLabs saw a one-time US$5 unlock on the Archive screen with a restore option ([SimilarLabs listing](https://similarlabs.com/p/krillion-official)). Signed out, Unlimited opened as "Classic" → "Endless Dive #1" with a **"Begin Descent"** button ([SimilarLabs](https://similarlabs.com/blog/krillion-unlimited-guide)). My Krillion counts completed dives for "The Endless Dive" ([krillion.io/account](https://krillion.io/account)). The privacy policy also mentions a "free practice dive" ([krillion.io/privacy](https://krillion.io/privacy)). How many free Unlimited dives come before the paywall is unconfirmed. The FAQ confirms that **"any unlock, for any pack, turns ads off across the whole site"** and that a linked Google account carries it to other devices ([krillion.io/faq](https://krillion.io/faq)).

### Four themed packs swap the dive for their own journeys

| Pack | Kicker | Tagline | Size | Button | Status |
|---|---|---|---|---|---|
| Words & Language (English) | Free for now · BETA | fill the notebook, word by word | 30 chapters | OPEN THE NOTEBOOK → | Free beta; "answers & scoring may have issues" |
| At the Movies | Now showing | a night drive down the boulevard | 30 pictures | TAKE THE DRIVE → | Paid per Beebom/aiidelist; no price shown |
| Sports | Game on | run the gauntlet, court to podium | 30 games | TAKE THE TUNNEL ↓ | Paid; no price shown |
| Geography | Passport ready | around the world in seven answers | 30 expeditions | SET OUT → | Paid; no price shown |
| Music | — | from the charts to the deep cuts | — | — | COMING SOON |

Source: [krillion.io/packs](https://krillion.io/packs). Each pack replaces depth with its own progress metaphor. In Words & Language "you're writing a novel", and rarer answers add more words ([MobileSyrup](https://mobilesyrup.com/2026/11/30/trivia-game-krillion-dive-deep-rare-answers/)). Geography's "around the world in seven answers" suggests seven prompts per game, which is an inference. Games load at `/lexicon?game=N` and `/movies?game=N`. The page also links a "Restore" flow and an Archive card saying each daily dive is aired and can be resurfaced ([krillion.io/packs](https://krillion.io/packs)). The FAQ says more packs will follow, but "right now the focus is on perfecting answer set curation and rarity selection" ([krillion.io/faq](https://krillion.io/faq)). **There are no official Minecraft, Pokémon, food or anime packs.** Those catalogues belong to clones such as krillion.cc and krillioninfinite.org.

### Puffer Party is BombParty with a pufferfish

The official page reads: **"Name an answer and pass the puffer before it pops. Play with friends or join a public room. Last one floating wins."** ([krillion.io/party](https://krillion.io/party)). The FAQ gives the clock rules ([krillion.io/faq](https://krillion.io/faq)). The hidden fuse is random, **"between 10 and 30 seconds under the default settings"**. One timer is shared across the room "and keeps counting down as the puffer gets passed around". With 20 seconds left, "the next person inherits those 20 seconds"; with "fewer than 8 seconds left, it goes back to 8". "After a pop, a new random fuse starts." kp credits hot potato and **"JKLM's BombParty"** as inspiration and calls the randomness "intentional, not a glitch". The press adds the rest. You face "up to 10 other players". There is a "rated" mode. You can play in private rooms or with random players. Rare answers fill a meter that earns an extra life ([MobileSyrup](https://mobilesyrup.com/2026/11/30/trivia-game-krillion-dive-deep-rare-answers/)). Missing a turn pops the puffer and costs a life, and "the player who loses all their lives first loses the game" ([Beebom](https://beebom.com/puzzle/krillion/)). A fan guide adds Quick Play matchmaking and 4-character room codes, and notes the mode was in free beta in mid-November and does not count toward streaks ([mokigame](https://mokigame.com/guides/krillion-puffer-party)). The mode runs on Cloudflare with Turnstile bot checks. It stores a rating and an optional feedback note, and "feedback notes… do not appear in room chat", which implies rooms have chat ([krillion.io/privacy](https://krillion.io/privacy)).

### My Krillion, Friends and Discord carry the streak and the bragging

My Krillion's tagline is "Your dives. One history. Every device." It tracks **Current streak, Best streak, Daily dives and Best daily score**. Its "earned dive buddies" are the only achievement system found, unlocked by streak length ([krillion.io/account](https://krillion.io/account)):

| Buddy | Streak needed |
|---|---|
| The Krill | Default |
| Schooler | 5 days |
| Rare Squid | 14 |
| Deep Cut Angler | 30 |
| Evil Krill | 45 |
| Hackmanite | 60 |
| Fossil Krill | 75 |
| Mantis Shrimp | 100 |
| Leviathan | 150 |

The selected character is stored in the browser, and streaks are computed from synced history ([krillion.io/privacy](https://krillion.io/privacy)).

**Identity is guest-first.** A random anonymous player ID lives in local storage. Optional Google sign-in through Firebase syncs history across devices. Friends uses a username you choose. Friends features are invite links (which you can replace), blocking, and a leaderboard that "shows only you and your friends". **"Share my answers with friends" is on by default**, and your score stays visible even with it off. The only global comparison is a **"better than X% of divers"** percentile drawn from "a scoreboard of anonymous ids, not people" ([krillion.io/privacy](https://krillion.io/privacy)). The friends page header reads "BETTER WITH COMPANY" ([krillion.io/friends](https://krillion.io/friends)). Its API returns only today's board ([krillion-stats](https://github.com/zfine416/krillion-stats)). I found no all-time or global named leaderboard.

A separate **Discord Activity** stores progress under your Discord ID and keeps channel standings. It posts optional channel recaps that "contain no answers", and loads no ads or analytics ([krillion.io/privacy](https://krillion.io/privacy)). Settings holds "sound and colorblind mode" plus the selected character (same source).

The money comes from three places. Mediavine ads and Google Analytics run on the free game. A Stripe checkout sells the unlock and sets a one-year `krillion_session` cookie (same source). And a US-only merch store, "Krillion Supply", sells a Core Sample Hoodie ($60), Daily Dive Club Sweatshirt ($52), Golden Tee ($36), Rare Specimen Tee ($36) and Krill Dad Cap ($30) ([shop.krillion.io](https://shop.krillion.io/collections/all)).

## A deep-sea pixel look that nobody has fully documented

Only a handful of visual facts are confirmed. MobileSyrup praises "a wonderful aquatic pixel art aesthetic" and pixel-art fish icons per tier, naming "the deep cut's anglerfish" ([MobileSyrup](https://mobilesyrup.com/2026/11/30/trivia-game-krillion-dive-deep-rare-answers/)). An unofficial share extension renders cards "in Krillion's deep-sea pixel style" ([Share Kit](https://chromewebstore.google.com/detail/share-kit-for-krillion/klmgbnndhaikcgeegbghpncohgfbmooi)). The root HTML declares **theme-color `#050a14`**, a near-black navy, and loads `tiers/krillion.png`, `gen/party/puffer-0.png` and a 1200×630 `og.png` ([krillion.io](https://krillion.io/)). The "-0" in the puffer filename hints at numbered sprite frames or inflation states, though that is an inference. The visible shell text is an all-caps "KRILLION" wordmark, "Menu", "Dive in", a lowercase tagline "one in a krillion.", a **"descending…"** loading line, and ∞ and ⟲ glyphs on menu items. A `next-size-adjust` meta tag points to Next.js's built-in font optimisation, but the font family itself is unknown. One newcomer "assumed it was about fishing" from the visuals alone ([Bulbagarden](https://bulbagarden.net/threads/the-krillion-thread.311931/)).

The character cast is ocean creatures of rising strangeness. The **krill** is the default buddy and namesake, and also sits on the merch cap. The **pufferfish** is Puffer Party's ticking bomb and is described as the thing "to pass" ([SimilarLabs listing](https://similarlabs.com/p/krillion-official)). After them come squid, anglerfish and mantis shrimp, a "Leviathan", and oddities such as Evil Krill, Fossil Krill and Hackmanite, a mineral. **Fonts, the wider palette, tier badge art other than the anglerfish, animations and sound design are all undocumented.** A sound toggle exists in Settings, but no source describes any audio.

### Screen flow and the share string

Pieced together, the flow runs like this. The menu ("Dive in", with "descending…" while loading) leads into the Daily Dive. Then come seven cycles of prompt text, a 25-second countdown and a typed answer, each followed by a tier, points and depth gained ([TechWiser](https://techwiser.com/krillion-answers-today/)). A results page shows how your answers compared with other players and is "super easy to share" ([MobileSyrup](https://mobilesyrup.com/2026/11/30/trivia-game-krillion-dive-deep-rare-answers/)). It has a **"Copy result"** button. A fan extension that adds a panel under that button says Krillion's own share is a **header line plus "seven emojis"**, and that its own output matches "the header and emoji row… exactly" ([Share Kit](https://chromewebstore.google.com/detail/share-kit-for-krillion/klmgbnndhaikcgeegbghpncohgfbmooi)). That extension's image card shows "score, depth, verdict, the percentile curve… a dive log and your catch". This is a strong hint at the results page's contents, but it is not an observation of the page.

**The verbatim header, the emoji for each tier and whether a link is appended were never captured.** The clone krillion.game shares points, depth and tier emojis with the answers hidden ([SimilarLabs](https://similarlabs.com/blog/krillion-unlimited-guide)), which is the genre convention. Whether a how-to-play onboarding screen exists is also unknown. The privacy policy's line that ads "may not be showing yet while the site is onboarded" refers to Mediavine's ad setup, not a tutorial ([krillion.io/privacy](https://krillion.io/privacy)).

## One pseudonymous developer, 140 dives and a swarm of clones

The FAQ answers "is krillion developed by a team?" with "No, just me." Under "Who are you" it says: "I'm kp… The name's just a pseudonym for now… I'm a **23-year-old American CS grad**." kp added that entry "because other people are claiming to be me, and Google's AI search is currently listing some random dude who made a copycat clone as Krillion's creator." The FAQ lists business@krillion.io and support@krillion.io. It promises an app "eventually". It also points players to a **subreddit** for feedback ([krillion.io/faq](https://krillion.io/faq)). An October guide quoted an age of 22, so the FAQ has since been updated ([aiidelist](https://aiidelist.com/blog/krillion-creator-kp-ai-technology)).

Wikipedia gives a **15 July 2026** release, inspiration from the UK quiz show ***Pointless***, and a name formed from "krill" and "million". It reports about **6 million daily players** as of November 2026, mostly Gen Z, and more than **1.4 million TikTok clips** ([Wikipedia](https://en.wikipedia.org/wiki/Krillion)). Those numbers are not attributed to kp. SimilarLabs' traffic estimates roughly agree: about 3.0M visits in August, 31.6M in September and 154.5M in October 2026 ([SimilarLabs listing](https://similarlabs.com/p/krillion-official)). October's figure works out to about 5M a day. Coverage arrived in November, with features in Her Campus ([Her Campus](https://www.hercampus.com/?p=2311898)) and MobileSyrup, a YPulse Viral List mention ([YPulse](https://www.ypulse.com/?p=190268)), daily answer pages at GameRant and TechWiser, and a kottke post in December ([kottke](https://kottke.org/26/12/0050093-this-game)). The privacy policy took effect on 23 Sep 2026 ([krillion.io/privacy](https://krillion.io/privacy)). The sister game **Chainle** (chainle.io), by kp's younger brother, is a five-round daily word-association game scored up to 1,000 points per round ([aiidelist](https://aiidelist.com/blog/how-to-create-chainle-daily-game)).

One source in the notes deserves suspicion. A Product Hunt listing carries a comment from an unnamed account saying "I built Krillion". The listing was posted by an unrelated hunter account and had two upvotes ([hunted.space](https://hunted.space/product/krillion)). Given kp's complaint about impostors, treat that comment as unverified, not as "the maker's own" statement.

**No clone is official.** The only official properties are krillion.io (with its Discord Activity) and Chainle.

| Variant | Where | What it changes | Stance on the original |
|---|---|---|---|
| Minecraft Krillion | krillion.cc/krillion-minecraft/ | Minecraft prompts (mobs, biomes, items, enchantments); keeps the six official tiers, 25 s, 10 m/pt; cut-offs reportedly shift with each day's answers | Fan-made; disclaims Mojang/Microsoft only ([Minecraft.How](https://minecraft.how/blog/post/minecraft-krillion-guide); [beatcopgame](https://beatcopgame.com/?p=74208)) |
| Outlier's Minecraft version | playkrillion.net | Clean UI, "a cute cat inside a UFO" as your character | Says no affiliation with Mojang or the original ([Beebom](https://beebom.com/minecraft-krillion-trivia-game-launched/)) |
| Minellion / Minecrillion | minellion.io (by YouTuber Hydro) / itch.io | Minecraft dailies; Minecrillion has an archive | Fan ([RosenBerry Rooms](https://www.rosenberryrooms.com/?p=372700)) |
| Bedrock add-on (TrayePlays) | Minecraft Bedrock | A "Play Krillion" item that redirects to the official game | Fan; one source says such add-ons don't work as advertised ([Beebom](https://beebom.com/minecraft-krillion-trivia-game-launched/); [RosenBerry Rooms](https://www.rosenberryrooms.com/?p=372700)) |
| Krillion Space | krilion.app (one "l") | Space re-theme: answers warp your ship, wrong answers damage the hull; a daily "transmission" at 00:00 UTC alternates crowd-scored rarity days with three-try deduction days; endless voyage past 17 Solar System stops; six pilot archetypes; fox copilot "Kit"; ghost duels and crew leaderboards | Independent ([Peerlist](https://peerlist.io/palashbagchi/project/krillion-space--daily-space-trivia-game); [SimilarLabs](https://similarlabs.com/p/krilion-app); [Kotaku](https://kotaku.com/games/krillion-space)) |
| Krillion Infinite (a) | krillion.lol | Crowd-scored daily where a wrong answer costs time; Infinite mode with a 45 s oxygen timer that runs only while typing, +8–16 s per correct answer; 210 questions | Independent ([SimilarLabs](https://similarlabs.com/zh/p/krillion)) |
| Krillion Infinite (b) | krillioninfinite.org ("Rarest Answer Practice") | 385 prompts, 30,791 answers, 16 themes, a Noillirk-style reverse mode, shared 1v1 challenges | "Not affiliated with… Krillion" ([krillioninfinite.org](https://krillioninfinite.org/krillion-categories)) |
| PlayDaily "Krillion Unlimited" | playdaily.org/krillion | Classic 7×25 s; Endless with 3 air tanks; rooms up to 40 players with 5–50 prompts and 5–60 s set by the host; ranked 1v1 at 15 s; AI check for unlisted answers | Independent ([SimilarLabs](https://similarlabs.com/p/playdaily-krillion)) |
| Noillirk, now Crowdict | PlayDaily family | Reverse rule: the most common answer wins; a krill rises on balloons | Spin-off ([webiano](https://webiano.digital/noillirks-name-is-its-sibling-game-spelled-backwards-and-so-is-its-rule/); [Wikipedia](https://en.wikipedia.org/wiki/Krillion)) |
| krillion.game / krillion.games | — | 3 s prompt preview then 25 s, with a tier-emoji share / 50 prompts, 3 lives, 2 m per point | Independent ([SimilarLabs](https://similarlabs.com/p/krillion-game); [SimilarLabs](https://similarlabs.com/p/krillion-games)) |
| UnlimitedKrillion.com | — | Five tiers (Surface 10 → Abyss 100) with no Too Clever; 23 packs, 1,002 prompts | Fan ([SimilarLabs](https://similarlabs.com/blog/krillion-unlimited-guide)) |
| krillion.org / krillionio.com | — | About 20 s per prompt; 6×20 s on krillionio.com | "Operating independently" ([Peerlist](https://peerlist.io/chaodit/project/krillion--play-and-explore-rareanswer); [aiidelist](https://aiidelist.com/blog/krillion-game-guide-how-to-play-rare-answers)) |
| Farout – Krillion Trivia Dive | iOS (Code Stellar LLC) | Paid unlimited dives and archive | Doesn't mention krillion.io ([game-solver](https://game-solver.com/?p=791227)) |

The clones show where players found the original lacking. They offer free unlimited play, ranked multiplayer and crowd-measured rarity, and they work the "Krillion" name hard as a search keyword. I found no trademark statements or takedowns.

## Twelve corrections to the research notes

Neither note cut off by the rate limit contains instructions or injected content. Their substance mostly holds up when checked against the live pages. These points needed fixing.

| Claim in the notes | What checking showed |
|---|---|
| krillion.io could not be fetched | The shell proxy blocks it, but web-fetch returned the HTML of /, /faq, /account, /packs, /party, /privacy and /friends; only the client-rendered game is unseen |
| The Product Hunt "I built Krillion" comment is the maker's own (top authority in `core_rules_and_scoring.md`) | Unnamed commenter, unrelated hunter, 2 upvotes, text copied from the meta description, and kp's FAQ warns of impostors; treat as unverified |
| kp is 22 | The FAQ now says 23 |
| "sea donkey" was matched to "sea monkey" | The other way round: "sea donkey" is an alias of Threebanded Sheephead, so typing "sea monkey" can autocorrect into it |
| The privacy policy implies a first-run onboarding flow | The "onboarding" is Mediavine's ad onboarding |
| Red marks the rare end of the tier colours | A player wrote "only red", so red is not the top tier; the order is unknown |
| Themed packs are free during beta | Only Words & Language is marked "Free for now · BETA" |
| At the Movies has 30 "stages" | The official page says 30 "pictures" |
| "Krillion Infinite" means krillion.lol | At least two different sites use the name |
| `#050a14` and `tiers/krillion.png` are unverified | Both are in the root HTML (theme-color meta and asset path) |
| There is no mainstream press and no player numbers | Wikipedia, Beebom, MobileSyrup, kottke and GameRant all cover it; Wikipedia cites about 6M daily players |
| The FAQ says multiplayer is coming "eventually" | That FAQ entry is stale; the same FAQ documents Puffer Party's fuse |

The 18 July domain date on SimilarLabs falls after both the 15 July release and Dive #1 on 16 July, so directory dates should not anchor a timeline.

## Rebuilding it means keeping the rules and replacing the identity

The parts a recreation can lift are mechanical: seven daily prompts with a 25-second timer and a midnight reset, alias-aware fuzzy matching (one or two letters of tolerance) against a curated list, six pre-assigned point values including a sub-middle "too clever" penalty tier, score × 10 = metres, one-shot dailies, streak-unlocked companions, a friends-only daily board and an emoji-row share. The parts that make Krillion *Krillion* are its identity layer, and those need original replacements: the name and the "one in a krillion" pun, the tier names Plankton, Schooler, Deep Cut and One in a Krillion, the dive-buddy roster, the Puffer Party name and puffer sprite, the pixel fish art, and copy such as "descending…", "Dive in" and "Begin Descent". As a general point, not legal advice, game rules are usually treated differently from names, art and text. The clone landscape also shows that kp watches copycats. A distinct name plus re-themed tiers, the way Krillion Space and UnlimitedKrillion did it, is the safer path.

The undocumented parts free you to design: the tier colour ramp (pair each colour with a label and icon, as the official colourblind mode implies), the share header, the reveal and celebration animations, the sound, and the retry rule. The hard part is the content, not the code. The FAQ admits that some prompts have "thousands of accepted answers" and that missing answers come from missed sources. One clone needed about 83 accepted answers per prompt across 1,002 prompts ([SimilarLabs](https://similarlabs.com/blog/krillion-unlimited-guide)).

## Conclusion

Krillion is closer to an edited quiz than a crowd game. Its rarity is a judgement made before the prompt airs, using a familiarity corpus, an LLM-assisted pass and a human eye for which answer is fun to find. That one choice explains its strengths and its main complaints. It allows instant scoring with no cold start and lets the developer reward "satisfying" over merely obscure. It also produces rejected valid answers, accepted wrong ones and a Western tilt, all of which players notice. The clones that market "real" crowd rarity are betting on that seam, and the reverse game Noillirk shows the same scoring engine can be flipped to reward conformity.

For anyone rebuilding it, the useful finding is how small the protected surface is compared with the work involved. The rules fit on a card. The scraped API data shows that a simple per-answer record of tier key and points, with a null answer scoring 0, is enough to drive scoring, leaderboards and shares. What took kp months is the answer-set curation, alias tables and tier assignments, and that is exactly where an original version must spend its effort. It is also where it can set itself apart.
