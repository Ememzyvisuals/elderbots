// Brains for the learning bots in the style of Jabberwacky.
//   jabberEn: Jabber, seeded with everyday English chat.
//   jabberNaija: Amebo, seeded with Pidgin chat. Amebo learns everything people
//     tell am and repeats am to the next person.
// Both learn from every answer they get. Save what they learned with
// bot.export() and give it back with bot.load(data).
import { jabberSeeds } from './jabber-data.js';

const NAIJA_STOP = ['i', 'you', 'a', 'the', 'na', 'dey', 'go', 'e', 'wey', 'for', 'don', 'make', 'no', 'abi', 'o', 'sef', 'be', 'am', 'him', 'my', 'your', 'me', 'una', 'we', 'to', 'and', 'it', 'is'];

export const jabberEn = {
  id: 'jabberEn', name: 'Jabber', year: 1997, language: 'English', engine: 'jabber',
  character: 'A learning bot in the style of Rollo Carpenter\'s Jabberwacky: it talks only with what people have said to it',
  load: () => ({ text: jabberSeeds.en, options: { greeting: 'Hello. Who are you?' } }),
};

export const jabberNaija = {
  id: 'jabberNaija', name: 'Naija Jabberwacky (Amebo)', year: 1997, language: 'Nigerian Pidgin', engine: 'jabber',
  character: 'Amebo, the gossip of the street, who learns everything people tell am and repeats am to the next person',
  load: () => ({ text: jabberSeeds.naija, options: { greeting: 'How far? Na me be Amebo. You get gist for me?', stopwords: NAIJA_STOP } }),
};
