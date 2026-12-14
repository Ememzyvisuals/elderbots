# Elderbots

The historic rule-based chatbots, rebuilt in JavaScript, with a Nigerian layer on the same architecture. No LLM, no cost, works offline.

Each bot comes in two layers:

1. **The original:** a faithful port of the real engine and script, tested against the original transcripts.
2. **The Naija version:** the same engine with a new script that speaks Nigerian Pidgin and Nigerian English and knows Nigerian life: names, places, food, events, light and fuel, japa, slang and proverbs.

| Bot | Year | Original layer | Naija layer |
| --- | --- | --- | --- |
| ELIZA | 1966 | The DOCTOR script, word for word | Mama Eliza, a Lagos market auntie |
| PARRY | 1972 | The original 1975 input data and mood model | Pere, a store clerk from Ikeja |
| Racter | 1984 | The MS-DOS data files, run on a rebuilt INRAC machine | Akpos, a Naija raconteur |
| A.L.I.C.E. | 1995 | The 2011 ALICE AIML set, all 99,515 categories | Ada, a Lagos girl who speaks Pidgin |
| Dr. Sbaitso | 1991 | A recreation of the Sound Blaster doctor: name first, capitals, speech, SAY, PARITY ERROR (the original is not public) | Dokita Sabi, a Computer Village sound card doctor |
| Jabber | 1997 | A learning bot in the style of Jabberwacky (the original is not public) | Amebo, the gossip of the street |

## Try it

Needs Node.js 18 or newer. Nothing to install.

```
npm run chat        # Mama Eliza, Naija ELIZA
npm run chat:en     # the original 1966 ELIZA (DOCTOR)
npm run chat:parry  # PARRY (1972)
npm run chat:pere   # Pere, the Naija PARRY
npm run chat:racter # Racter (1984)
npm run chat:sbaitso # Dr. Sbaitso style (1991)
npm run chat:sabi   # Dokita Sabi, the Naija Dr. Sbaitso
npm run chat:akpos  # Akpos, the Naija Racter
npm run chat:alice  # A.L.I.C.E. (1995)
npm run chat:ada    # Ada, the Naija A.L.I.C.E.
npm run chat:jabber # Jabber, in the style of Jabberwacky
npm run chat:amebo  # Amebo, the Naija learning bot
npm run web         # web page at http://localhost:8080/apps/web/
npm run museum      # then open http://localhost:8080/apps/museum/ (3D museum) or /apps/museum/chat.html (Modern chat)
npm run npc-server  # NPC server for Godot, Unity and other engines (port 7701)
npm test
```

## The website: 3D museum and Modern chat

`apps/museum` is the Elderbots website. It has two ways in:

- **The museum** (`index.html`): pick an era and chat on the machine people used then. 1966 ELIZA prints on a Teletype Model 33, 1972 PARRY answers on a green-screen terminal, 1991 Dr. Sbaitso talks on a DOS PC, and 1995 A.L.I.C.E. chats in a Windows 95 window. Each machine is a 3D model refined in Blender, with era fonts on its screen or paper. Switch between Original and Naija at the top right.
- **Modern chat** (`chat.html`): the same bots in a modern chat window, with a side menu, a model picker for all twelve bots, dictation where the browser has it, and replies read aloud. Works on phones and desktops.

`npm run build:site` builds a static copy into `dist/`. `vercel.json` is set up so Vercel can build and serve it.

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

A.L.I.C.E. and Ada load a large brain, so open them with `loadBot`, which works for every bot:

```js
import { loadBot } from '@elderbots/brains/open.js';

const ada = await loadBot('aliceNaija');
console.log(ada.respond('Wetin be your name?'));
```

## Repository layout

| Path | What it is |
| --- | --- |
| `packages/core` | The engine. Tiny, no dependencies. |
| `packages/brains` | Brains: ELIZA scripts, PARRY reply files and settings. See its README to edit or extend them. |
| `packages/npc-kit` | Game NPCs: JS and three.js helpers, a local server for Godot, Unity and other engines, engine scripts and a three.js demo. |
| `apps/terminal` | Terminal chat. |
| `apps/web` | Plain web chat page. |
| `apps/museum` | The website: the 3D museum and Modern chat, with the machine models, fonts and a copy of three.js. |
| `originals/eliza-1966` | Weizenbaum's original MAD-SLIP source code for reference. |
| `originals/racter-1984` | Racter's MS-DOS data files (21 .RAC files, 1984 to 1985). |
| `originals/alice-2011` | The ALICE AIML set from the ALICE A.I. Foundation (aiml-en-us-foundation-alice). |
| `originals/parry-1972` | Colby's original PARRY source and data files (MLISP, Stanford), from the CMU AI Repository. |
| `tools` | Build scripts that bundle the brains and the PARRY data, and build the website. |

## How faithful is it

ELIZA was written in MAD-SLIP for the IBM 7094 at MIT. The source code was found in Weizenbaum's MIT archive in 2021 and released into the public domain (CC0) by his estate (elizagen.org). The port follows that code and the 1966 CACM paper, including the details the paper leaves out: the SLIP HASH that picks a memory, the counter that decides when a memory comes back, BUT as a clause break, and the built-in fallback messages. Those details were worked out by Anthony Hay's public domain C++ reconstruction (github.com/anthay/ELIZA), whose test conversations are used here.

The test suite replays the conversation printed in the January 1966 paper ("Men are all alike." to the boyfriend memory) and 89 more reference exchanges. Every reply matches word for word.

### PARRY

PARRY was written by Kenneth Colby and his team at Stanford, in MLISP on the PDP-10. The source in `originals/parry-1972` is the later version (about 1975) kept in the CMU AI Repository. The port loads its data files directly: 3549 sentence patterns, 1196 compound patterns, 1857 synonyms, 182 idioms and the 645-entry concept table. The engine follows the original code for the parts that matter: cleaning and splitting the input, matching patterns with words left out, follow-up questions (why, how long, where), the four moods (fear, anger, mistrust, hurt) with the original update formulas, the flare topics that lead from horses to bookies to the Mafia, the delusion story, and the angry and fearful replies.

One thing is missing from the archive: the file that held PARRY's reply text (PDAT). So the English replies are a reconstruction. Where a line appears in the January 1973 PARRY and DOCTOR session printed in RFC 439, it is used word for word ("I went to the track at Bay Meadows a while back.", "A bookie didn't pay me off once.", "You know, they know me."). The rest follow the persona in the concept table: Pat Smith, 28, a stock clerk at Sears in San Jose, two weeks in the VA hospital in Palo Alto. The tests check that the data loads in full and that the conversations run as written, not that they match a lost file.

### Racter

Racter was written by William Chamberlain and Thomas Etter in the INRAC language and sold for MS-DOS by Mindscape in 1984. INRAC was never documented and the original interpreter is lost, so `packages/core/src/inrac.js` is a new INRAC machine built from Greg Kennedy's reverse engineering notes and from the data files themselves. It runs the 21 original .RAC files unchanged: the interview, the question parser that takes your question apart and answers it, the word lists with their verb and noun forms, the jokes, stories and aphorisms, and the leading questions. A few opcodes are still not understood; the machine skips them and notes them in its trace.

Akpos is the Naija Racter. He runs on the same machine with the same code. Nineteen of the files are replaced by Naija versions in `packages/brains/scripts/naija-racter`: the interview and his remarks in Pidgin, Nigerian people in the word lists (Fela, Moremi, Okonkwo, Queen Amina, the danfo driver), Nigerian food, places and things, and proverbs in place of the aphorisms. His answers come out half Pidgin and half Racter's own strange English, which suits him.

### A.L.I.C.E.

A.L.I.C.E. was started by Richard Wallace in 1995 and runs on AIML, a pattern language in XML. The engine in `packages/core/src/aiml.js` is a full AIML 1.0 interpreter: the Graphmaster tree with `_`, words and `*` in that order, `that` and `topic` matching, and the template tags the ALICE set uses (srai, star, set and get, condition, random, person, gender, think and the rest). It loads the 2011 ALICE set from the ALICE A.I. Foundation unchanged, all 99,515 categories. The set is under the GNU GPL, as its files say.

Ada is the Naija layer. It loads the whole ALICE set first and puts about 460 new categories on top. Some turn Pidgin into English so ALICE's own answers still work ("Wetin be your name?" goes to WHAT IS YOUR NAME), and some answer as a Lagos girl would: greetings in Pidgin, Yoruba, Igbo and Hausa, jollof, NEPA, danfo, Fela and Wizkid, sapa, proverbs. Her own facts (born in Yaba, likes jollof) are bot properties in `packages/brains/alice-brains.js`, and her categories are in `packages/brains/scripts/naija-alice`.

### Dr. Sbaitso and Dokita Sabi

Dr. Sbaitso came free with Creative Labs' Sound Blaster card in 1991. Inside it was an ELIZA-family program; what people remember is the session around it. It asked your name, greeted you with a long speech, answered in capital letters on a blue DOS screen and read every line aloud through the card. SAY made it speak your words, and swearing at it a few times caused a PARITY ERROR and a restart. Its program and its lines were never published, so `packages/core/src/sbaitso.js` rebuilds that session on top of the ELIZA engine, with new scripts in the same format (`sbaitso-en-1991.eliza`, `sbaitso-naija-dokita-sabi.eliza`). `bot.lastSpoken` holds the line to read aloud; the web page speaks it with the browser's voice. Dokita Sabi does the same in Pidgin and knows NEPA, fuel queues, JAMB, ASUU, japa, sapa and danfo. Insult it with mumu or olodo three times and NEPA takes its head.

### Jabber and Amebo

Jabberwacky (Rollo Carpenter, from 1988, on the web from 1997) has no rules about language. It keeps every conversation, and when you say something it finds a moment when it said something like that itself, then answers with what the person said back. Its code was never published, so Jabber is a new bot that works the same way, in `packages/core/src/jabber.js`. It starts from a small set of seed conversations (`packages/brains/scripts/jabber-en.txt`) and learns every answer people give it. Amebo starts from Pidgin chat (`jabber-naija.txt`) and does the same: whatever you tell Amebo, the next person may hear. `bot.export()` gives what a bot has learned and `bot.load(data)` gives it back; the web page keeps it in the browser.

## Credits

- Joseph Weizenbaum: ELIZA and the DOCTOR script (1966).
- Jeff Shrager and the ELIZA archaeology team: recovery of the original code.
- Anthony Hay: CACM script transcription and the reference reconstruction.
- Kenneth Colby, Sylvia Weber, Franklin Hilf and Horace Enea: PARRY (Stanford, 1971 to 1975).
- Vint Cerf: RFC 439, the printed PARRY and DOCTOR session.
- William Chamberlain and Thomas Etter: Racter and INRAC (1983 to 1985).
- Greg Kennedy: INRAC reverse engineering. fergusq: the copy of the Racter data files.
- Rollo Carpenter: Jabberwacky, the idea Jabber and Amebo follow.
- Creative Labs: Dr. Sbaitso (1991), the session Dr. Sbaitso and Dokita Sabi recreate.
- Richard Wallace and the ALICE A.I. Foundation: A.L.I.C.E. and AIML (1995 to 2011).
- Mark Kantrowitz: the CMU Artificial Intelligence Repository that kept the PARRY source.

## Licence

Not chosen yet. This repository is private.
