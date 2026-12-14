# Elderbots

The historic rule-based chatbots, rebuilt in JavaScript, with a Nigerian layer on the same architecture. No LLM, no cost, works offline.

Each bot comes in two layers:

1. **The original:** a faithful port of the real engine and script, tested against the original transcripts.
2. **The Naija version:** the same engine with a new script that speaks Nigerian Pidgin and Nigerian English and knows Nigerian life: names, places, food, events, light and fuel, japa, slang and proverbs.

First up is ELIZA (Joseph Weizenbaum, MIT, 1966). PARRY, a Dr. Sbaitso-style bot and A.L.I.C.E. come later.

## Try it

Needs Node.js 18 or newer. Nothing to install.

```
npm run chat        # Mama Eliza, Naija ELIZA
npm run chat:en     # the original 1966 ELIZA (DOCTOR)
npm run web         # web page at http://localhost:8080/apps/web/
npm test
```

In the terminal chat, add `--teletype` to print slowly like the 1966 Teletype, type `/trace` to see how the last reply was made, and `/quit` to leave.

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

## Using the engine in your own code

```js
import { Eliza } from '@elderbots/core';
import { elizaNaija } from '@elderbots/brains';

const bot = new Eliza(elizaNaija.script, elizaNaija.options);
console.log(bot.greeting());
console.log(bot.respond('I dey tire for this Lagos traffic'));
```

## Repository layout

| Path | What it is |
| --- | --- |
| `packages/core` | The engine. Tiny, no dependencies. |
| `packages/brains` | Rule scripts: original DOCTOR and Naija ELIZA. See its README to edit or extend them. |
| `packages/npc-kit` | Coming later: game NPCs for three.js, Godot and Unity. |
| `packages/museum` | Coming later: a 3D museum where you pick an era and a machine. |
| `apps/terminal` | Terminal chat. |
| `apps/web` | Plain web chat page. |
| `originals/eliza-1966` | Weizenbaum's original MAD-SLIP source code for reference. |

## How faithful is it

ELIZA was written in MAD-SLIP for the IBM 7094 at MIT. The source code was found in Weizenbaum's MIT archive in 2021 and released into the public domain (CC0) by his estate (elizagen.org). The port follows that code and the 1966 CACM paper, including the details the paper leaves out: the SLIP HASH that picks a memory, the counter that decides when a memory comes back, BUT as a clause break, and the built-in fallback messages. Those details were worked out by Anthony Hay's public domain C++ reconstruction (github.com/anthay/ELIZA), whose test conversations are used here.

The test suite replays the conversation printed in the January 1966 paper ("Men are all alike." to the boyfriend memory) and 89 more reference exchanges. Every reply matches word for word.

## Credits

- Joseph Weizenbaum: ELIZA and the DOCTOR script (1966).
- Jeff Shrager and the ELIZA archaeology team: recovery of the original code.
- Anthony Hay: CACM script transcription and the reference reconstruction.

## Licence

Not chosen yet. This repository is private.
