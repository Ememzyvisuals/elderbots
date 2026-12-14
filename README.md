# Elderbots

The historic rule-based chatbots, rebuilt in JavaScript, with a Nigerian layer on the same architecture. No LLM, no cost, works offline.

Each bot comes in two layers:

1. **The original:** a faithful port of the real engine and script, tested against the original transcripts.
2. **The Naija version:** the same engine with a new script that speaks Nigerian Pidgin and Nigerian English and knows Nigerian life: names, places, food, events, light and fuel, japa, slang and proverbs.

| Bot | Year | Original layer | Naija layer |
| --- | --- | --- | --- |
| ELIZA | 1966 | The DOCTOR script, word for word | Mama Eliza, a Lagos market auntie |
| PARRY | 1972 | The original 1975 input data and mood model | Pere, a store clerk from Ikeja |

A.L.I.C.E., Racter, a Jabberwacky-style bot and a Dr. Sbaitso-style bot are being added.

## Try it

Needs Node.js 18 or newer. Nothing to install.

```
npm run chat        # Mama Eliza, Naija ELIZA
npm run chat:en     # the original 1966 ELIZA (DOCTOR)
npm run chat:parry  # PARRY (1972)
npm run chat:pere   # Pere, the Naija PARRY
npm run web         # web page at http://localhost:8080/apps/web/
npm test
```

In the terminal chat, add `--teletype` to print slowly like the 1966 Teletype, type `/trace` to see how the last reply was made, `/mood` to see PARRY's fear, anger, mistrust and hurt, and `/quit` to leave.

## A chat with Mama Eliza

```
MAMA ELIZA: Ehen, you don come. I be Mama Eliza. Sit down, wetin dey worry you today?
YOU: How far Mama
MAMA ELIZA: How far! I dey here for you. Wetin dey happen?
YOU: My brother no dey pick my call since last week
MAMA ELIZA: Gist me more about your family.
YOU: E don tey
MAMA ELIZA: Make we yarn more about why your brother no dey pick your call since last week.
YOU: I think say he dey vex with me
MAMA ELIZA: You really think say he dey vex with you?
YOU: I chop amala yesterday
MAMA ELIZA: Amala! You get taste o. Na who cook am?
```

## A chat with Pere

```
YOU: Wetin be your name?
PERE: Pere. Pere Ebiowei.
YOU: Why you dey hospital?
PERE: My mind no settle.
YOU: Wetin the bet agent do?
PERE: E no pay me. Na wetin e do be that.
YOU: Go on
PERE: One bet agent no pay me my money.
YOU: You dey fear the cabal?
PERE: I no dey fear the cabal.
YOU: Why?
PERE: You know, dem know me.
```

## Using the engine in your own code

```js
import { Eliza } from '@elderbots/core';
import { elizaNaija } from '@elderbots/brains';

const bot = new Eliza(elizaNaija.script, elizaNaija.options);
console.log(bot.greeting());
console.log(bot.respond('I dey tire for this Lagos traffic'));
```

Or open any brain by name with the right engine:

```js
import { openBot } from '@elderbots/brains/open.js';

const pere = openBot('parryNaija');
console.log(pere.respond('How far?'));
console.log(pere.mood); // { fear, anger, mistrust, hurt }
```

## Repository layout

| Path | What it is |
| --- | --- |
| `packages/core` | The engine. Tiny, no dependencies. |
| `packages/brains` | Brains: ELIZA scripts, PARRY reply files and settings. See its README to edit or extend them. |
| `packages/npc-kit` | Coming later: game NPCs for three.js, Godot and Unity. |
| `packages/museum` | Coming later: a 3D museum where you pick an era and a machine. |
| `apps/terminal` | Terminal chat. |
| `apps/web` | Plain web chat page. |
| `originals/eliza-1966` | Weizenbaum's original MAD-SLIP source code for reference. |
| `originals/parry-1972` | Colby's original PARRY source and data files (MLISP, Stanford), from the CMU AI Repository. |
| `tools` | Build scripts that bundle the brains and the PARRY data. |

## How faithful is it

ELIZA was written in MAD-SLIP for the IBM 7094 at MIT. The source code was found in Weizenbaum's MIT archive in 2021 and released into the public domain (CC0) by his estate (elizagen.org). The port follows that code and the 1966 CACM paper, including the details the paper leaves out: the SLIP HASH that picks a memory, the counter that decides when a memory comes back, BUT as a clause break, and the built-in fallback messages. Those details were worked out by Anthony Hay's public domain C++ reconstruction (github.com/anthay/ELIZA), whose test conversations are used here.

The test suite replays the conversation printed in the January 1966 paper ("Men are all alike." to the boyfriend memory) and 89 more reference exchanges. Every reply matches word for word.

### PARRY

PARRY was written by Kenneth Colby and his team at Stanford, in MLISP on the PDP-10. The source in `originals/parry-1972` is the later version (about 1975) kept in the CMU AI Repository. The port loads its data files directly: 3549 sentence patterns, 1196 compound patterns, 1857 synonyms, 182 idioms and the 645-entry concept table. The engine follows the original code for the parts that matter: cleaning and splitting the input, matching patterns with words left out, follow-up questions (why, how long, where), the four moods (fear, anger, mistrust, hurt) with the original update formulas, the flare topics that lead from horses to bookies to the Mafia, the delusion story, and the angry and fearful replies.

One thing is missing from the archive: the file that held PARRY's reply text (PDAT). So the English replies are a reconstruction. Where a line appears in the January 1973 PARRY and DOCTOR session printed in RFC 439, it is used word for word ("I went to the track at Bay Meadows a while back.", "A bookie didn't pay me off once.", "You know, they know me."). The rest follow the persona in the concept table: Pat Smith, 28, a stock clerk at Sears in San Jose, two weeks in the VA hospital in Palo Alto. The tests check that the data loads in full and that the conversations run as written, not that they match a lost file.

## Credits

- Joseph Weizenbaum: ELIZA and the DOCTOR script (1966).
- Jeff Shrager and the ELIZA archaeology team: recovery of the original code.
- Anthony Hay: CACM script transcription and the reference reconstruction.
- Kenneth Colby, Sylvia Weber, Franklin Hilf and Horace Enea: PARRY (Stanford, 1971 to 1975).
- Vint Cerf: RFC 439, the printed PARRY and DOCTOR session.
- Mark Kantrowitz: the CMU Artificial Intelligence Repository that kept the PARRY source.

## Licence

Not chosen yet. This repository is private.
