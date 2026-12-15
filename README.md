<div align="center">

<img src="docs/media/banner.png" alt="Elderbots: the chatbots of 1966 to 1995, rebuilt rule by rule, on a Teletype, a green-screen terminal, a DOS PC and a Windows 95 PC" width="100%">

<p>
  <a href="https://ememzyvisuals.github.io/elderbots/"><img src="docs/media/badges/live-demo.svg" alt="Live demo"></a>
  <a href="LICENSE"><img src="docs/media/badges/licence.svg" alt="MIT licence"></a>
  <img src="docs/media/badges/llm.svg" alt="No LLM">
  <img src="docs/media/badges/dependencies.svg" alt="Zero dependencies">
  <img src="docs/media/badges/bots.svg" alt="12 bots">
</p>

**[Try it in your browser](https://ememzyvisuals.github.io/elderbots/)** &nbsp;|&nbsp; [The bots](#the-bots) &nbsp;|&nbsp; [How it works](#how-it-works) &nbsp;|&nbsp; [Run it yourself](#run-it-yourself) &nbsp;|&nbsp; [Game NPCs](#elderbots-as-game-npcs)

</div>

<br>

Talk to the chatbots of 1966 to 1995, rebuilt rule by rule, with a Naija version of each.

ELIZA, PARRY, Racter, Dr. Sbaitso, A.L.I.C.E. and a Jabberwacky style learning bot, rebuilt in plain JavaScript from their original scripts and data. Every bot also has a Naija layer: the same engine and the same rules, with a new script that speaks Nigerian Pidgin and Nigerian English and knows Nigerian life. No LLM, no API key, no cost, and it works offline.

## The museum

Sit at the machine people really chatted on. Each one is a 3D model refined in Blender, with era fonts on its paper or screen. Drag to turn it, zoom in close, and switch between the original bot and its Naija version.

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/media/machine-1966.gif" alt="1966: ELIZA on a Teletype Model 33" width="100%"><br><b>1966</b> &nbsp; ELIZA and Mama Eliza on a Teletype Model 33</td>
    <td width="50%" align="center"><img src="docs/media/machine-1972.gif" alt="1972: PARRY on a green-screen terminal" width="100%"><br><b>1972</b> &nbsp; PARRY and Pere on a green-screen terminal</td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/media/machine-1991.gif" alt="1991: Dr. Sbaitso on a DOS PC" width="100%"><br><b>1991</b> &nbsp; Dr. Sbaitso and Dokita Sabi on a DOS PC</td>
    <td width="50%" align="center"><img src="docs/media/machine-1995.gif" alt="1995: A.L.I.C.E. on a Windows 95 PC" width="100%"><br><b>1995</b> &nbsp; A.L.I.C.E. and Ada on a Windows 95 PC</td>
  </tr>
</table>

![The museum on a desktop: Dokita Sabi, the Naija Dr. Sbaitso, on a 1991 DOS PC, with the conversation beside it](docs/screenshots/museum-desktop-light-1991-dokita-sabi.png)

<table>
  <tr>
    <th width="33%">Modern chat</th>
    <th width="33%">On a phone</th>
    <th width="33%">Dark mode</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/chat-mobile-light-ada-jollof.png" alt="Ada, the Naija A.L.I.C.E., in Modern chat on a phone"></td>
    <td><img src="docs/screenshots/museum-mobile-light-1966-mama-eliza.png" alt="Mama Eliza on the 1966 Teletype, on a phone"></td>
    <td><img src="docs/screenshots/museum-mobile-dark-1972-pere.png" alt="Pere, the Naija PARRY, on a 1972 green-screen terminal in dark mode"></td>
  </tr>
</table>

## The bots

Each bot comes in two layers:

1. **The original:** a faithful port of the real engine and script, tested against the original transcripts.
2. **The Naija version:** the same engine with a new script that speaks Nigerian Pidgin and Nigerian English and knows Nigerian life: names, places, food, events, light and fuel, japa, slang and proverbs.

| Bot | Year | Original layer | Naija layer |
| --- | --- | --- | --- |
| ELIZA | 1966 | The DOCTOR script, word for word | Mama Eliza, a Lagos market auntie |
| PARRY | 1972 | The original 1975 input data and mood model | Pere, a store clerk from Ikeja |
| Racter | 1984 | The MS-DOS data files, run on a rebuilt INRAC machine | Akpos, a Naija raconteur |
| Dr. Sbaitso | 1991 | A recreation: name first, capitals, speech, PARITY ERROR (the original is not public) | Dokita Sabi, a Computer Village sound card doctor |
| A.L.I.C.E. | 1995 | The 2011 ALICE AIML set, all 99,515 categories | Ada, a Lagos girl who speaks Pidgin |
| Jabber | 1997 | A learning bot in the style of Jabberwacky (the original is not public) | Amebo, the gossip of the street |

## How it works

There is no model and no training. Each bot is a hand-written script of patterns and answers, run by a small engine that copies the original program's tricks.

```mermaid
flowchart LR
  A([You type a line]) --> B[Engine<br>ELIZA, PARRY, Racter,<br>Sbaitso, AIML or Jabber]
  S1[(Original script)] --> B
  S2[(Naija script)] --> B
  B --> C([Reply])
  C --> T[Terminal]
  C --> M[3D museum]
  C --> W[Modern chat]
  C --> N[Game NPCs]
```

The engines live in `packages/core`, the scripts in `packages/brains`, and the website in `apps/museum`. See [Repository layout](#repository-layout) for the rest.

## The website: 3D museum and Modern chat

The website has two ways in:

- **The museum:** pick a year at the top and chat on the machine people used then. 1966 ELIZA prints on a Teletype Model 33, 1972 PARRY answers on a green-screen terminal, 1991 Dr. Sbaitso talks on a DOS PC, and 1995 A.L.I.C.E. chats in a Windows 95 window. Each machine is a 3D model refined in Blender, with era fonts on its screen or paper. Switch between Original and Naija, go close up, zoom and turn the machine.
- **Modern chat:** all twelve bots in a modern chat window, with a side menu, a model picker, dictation where the browser has it, and replies read aloud.

![Modern chat on a desktop, with Ada and the model picker](docs/screenshots/chat-desktop-light-ada-jollof.png)

Both have a light and a dark mode and work on phones and desktops. The site is static: the bots run in your browser and nothing is sent to a server.

## Run it yourself

Needs Node.js 18 or newer. There is nothing to install.

```
git clone https://github.com/Ememzyvisuals/elderbots.git
cd elderbots
npm run museum      # then open http://localhost:8080/apps/museum/
```

Or chat in the terminal:

```
npm run chat        # Mama Eliza, Naija ELIZA
npm run chat:en     # the original 1966 ELIZA (DOCTOR)
npm run chat:parry  # PARRY (1972)
npm run chat:pere   # Pere, the Naija PARRY
npm run chat:racter # Racter (1984)
npm run chat:akpos  # Akpos, the Naija Racter
npm run chat:sbaitso # Dr. Sbaitso style (1991)
npm run chat:sabi   # Dokita Sabi, the Naija Dr. Sbaitso
npm run chat:alice  # A.L.I.C.E. (1995)
npm run chat:ada    # Ada, the Naija A.L.I.C.E.
npm run chat:jabber # Jabber, in the style of Jabberwacky
npm run chat:amebo  # Amebo, the Naija learning bot
npm test
```

In the terminal chat, add `--teletype` to print slowly like the 1966 Teletype, type `/trace` to see how the last reply was made, `/mood` to see PARRY's fear, anger, mistrust and hurt, and `/quit` to leave.

Other commands:

```
npm run web         # a plain web chat page at http://localhost:8080/apps/web/
npm run npc-server  # NPC server for Godot, Unity and other engines (port 7701)
npm run build:site  # build the website into dist/ (GitHub Pages and Vercel serve this)
```

## Elderbots as game NPCs

`packages/npc-kit` turns any bot into a character in your game: helpers for the web and three.js, a small local server that Godot, Unity and other engines can talk to, ready engine scripts, and a three.js demo of a small Lagos compound where you walk up to Mama Eliza, Pere or Dokita Sabi and talk. The bots are tiny and run without a network, so they cost nothing per player. See `packages/npc-kit/README.md`.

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

## Contributing

Issues and pull requests are welcome, above all:

- new Naija lines and better Pidgin for any bot (the scripts are plain text in `packages/brains/scripts`),
- a layer in another language on the same engines,
- more era machines for the museum.

Run `npm test` before you send a change. The original layers are tested against the original transcripts, so a change must keep those replies word for word.

## Licence

The Elderbots code is under the [MIT licence](LICENSE), copyright Ememzyvisuals.

The original material in `originals/` keeps its own licence: the ELIZA source is public domain (CC0) from Weizenbaum's estate, and the ALICE AIML set is under the GNU GPL, as its files say. The A.L.I.C.E. brain in `packages/brains/aiml/` is built from that set, so it and Ada, who loads it, stay under the GPL.
