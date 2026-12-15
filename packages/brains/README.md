# @elderbots/brains

Each brain is a plain text rule file in `scripts/`, in the same format Joseph Weizenbaum used for ELIZA in 1966. Anyone can edit one with a text editor.

| Brain | File | Language |
| --- | --- | --- |
| ELIZA (DOCTOR), 1966 | `eliza-en-doctor-1966.eliza` | English, the original script from the January 1966 CACM paper |
| Naija ELIZA (Mama Eliza) | `eliza-naija-mama-eliza.eliza` | Nigerian Pidgin and Nigerian English |

After editing a script, run `npm run build:brains` to refresh `index.js`, then `npm test`.

## How a rule works

```
(KEYWORD [= SUBSTITUTE] [PRECEDENCE] [DLIST(/TAG)]
    ((PATTERN) (REPLY) (REPLY) ...)
    ((PATTERN) (REPLY) ...)
    [(=OTHERKEYWORD)])
```

- **Keywords:** the bot looks for keywords in what you type. The one with the highest precedence number wins.
- **Pattern:** `0` matches any number of words, `(*SAD TIRED VEX)` matches one of those words, `(/PLACE)` matches any word tagged PLACE.
- **Reply:** a number puts back that part of the pattern. The bot cycles through the replies in order.
- **Substitution:** `(I = YOU ...)` swaps words before matching, so "I dey tire" is seen as "YOU DEY TIRE". This is how the bot turns your words around.
- **Links:** `(=MONEY)` hands the input to the MONEY rule. `(NEWKEY)` tries the next keyword.
- **MEMORY:** remembers something you said after "my" and brings it back later.
- **NONE:** what the bot says when nothing matches.

## Teaching Mama Eliza something new

Copy one line in the Nigeria layer and change the word. For example, to add a place:

```
(GBAGADA DLIST(/LAGOSPLACE) 5 (=LAGOSPLACE))
```

Now "I dey Gbagada" gets "Gbagada! I know Gbagada well well. Wetin happen for there?". Names (`PERSON`), towns (`PLACE`), dishes (`DISH`), events (`EVENT`) and titles (`TITLE`) work the same way.

## Licence

The Elderbots code and scripts here are under the MIT licence (see `LICENSE` at the repo root). The A.L.I.C.E. brain (`aiml/alice.json`) is built from the ALICE AIML set and stays under the GNU GPL, as the original files say, and so does Ada, which loads it.
