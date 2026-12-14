// PARRY brains: the original 1972 to 1975 data with English reply text, and
// Pere, the Naija PARRY. Flare sets, weights and the lead-on chain come from
// RDATA and OPAR3 in originals/parry-1972. Words are listed both as typed and
// in the canonical form the original synonym dictionary gives them.
import { parryData, parryReplies } from './parry-data.js';
import { parseParryData, parseReplies } from '../core/src/parry.js';

let parsed = null;
const data = () => (parsed ||= parseParryData(parryData));

const ENGLISH_FLARES = [
  { name: 'MAFIASET', weight: 17, words: ['MAFIA', 'COSA'], next: null, story: ['1010'], lead: 'the Mafia' },
  { name: 'RACKETSET', weight: 15, words: ['RACKET', 'RACKETS', 'RACKETEER', 'RACKETEERS', 'CRIME', 'UNDERWORLD'], next: 'MAFIASET', story: ['0880', '0890'], lead: 'racketeers' },
  { name: 'GANGSTERSET', weight: 12, words: ['GANGSTER', 'GANGSTERS', 'HOOD', 'HOODS', 'MOB', 'HOODLUM'], next: 'BOOKIESET', story: ['0860', '0810', '0830'], lead: 'gangsters' },
  { name: 'PERSONSET', weight: 10, words: ['ALIOTO', 'ALIOT', 'MAFIO'], next: 'GANGSTERSET', story: ['0870', '1300'], lead: 'Alioto' },
  { name: 'CHEATSET', weight: 9, words: ['CHEAT', 'CHEATING', 'CHEATED', 'CHEATS'], next: 'RACKETSET', story: ['0900', '0910'], lead: 'cheating' },
  { name: 'BOOKIESET', weight: 7, words: ['BOOKIE', 'BOOKIES', 'CROOK', 'CROOKS'], next: 'RACKETSET', story: ['0920', '0930', '4866'], lead: 'bookies' },
  { name: 'GAMBLERSET', weight: 6, words: ['GAMBLING', 'GAMBLE', 'GAMBLER', 'BET', 'BETS', 'BETTING'], next: 'HORSERACINGSET', story: ['0940', '0950'], lead: 'gambling' },
  { name: 'MONEYSET', weight: 5, words: ['MONEY', 'CASH', 'DOLLARS'], next: 'GAMBLERSET', story: ['0960'], lead: 'money' },
  { name: 'HORSERACINGSET', weight: 4, words: ['HORSERACING', 'RACES', 'RACETRACK', 'TRACK'], next: 'BOOKIESET', story: ['0970', '0972'], lead: 'horseracing' },
  { name: 'POLICESET', weight: 3, words: ['POLICE', 'COP', 'COPS', 'FUZZ'], next: 'GANGSTERSET', story: ['0980'], lead: 'the police' },
  { name: 'ITALIANSET', weight: 1, words: ['ITALIAN', 'ITALIANS', 'ITALY'], next: 'GANGSTERSET', story: ['0990'], lead: 'Italians' },
  { name: 'HORSESET', weight: 1, words: ['HORSE', 'HORSES'], next: 'HORSERACINGSET', story: ['1000'], lead: 'horseracing' },
];

const ENGLISH_SENSITIVE = [
  { name: 'LOOKS', weight: 9, words: ['LOOKS', 'UGLY'] },
  { name: 'SEXLIFE', weight: 8, words: ['SEXLIFE', 'SEX', 'SEXUAL'] },
  { name: 'FAMILY', weight: 6, words: ['FAMLY', 'FAMILY', 'DAD', 'MOM', 'FATHER', 'MOTHER', 'PARENTS'] },
  { name: 'EDUCATION', weight: 4, words: ['SCHOO', 'SCHOOL', 'EDUCATION'] },
  { name: 'RELIGION', weight: 2, words: ['PRAY', 'RELIGION', 'GOD', 'CHURCH'] },
];

const ENGLISH_STORIES = {
  FAMILY: { words: ['FAMLY', 'FAMILY', 'DAD', 'MOM', 'FATHER', 'MOTHER', 'BROTHER', 'SISTER'], story: ['0730', '0732', '4806'] },
  EDUCATION: { words: ['SCHOO', 'SCHOOL', 'COLLEGE'], story: ['1540', '1550', '4820'] },
  HOSPITAL: { words: ['HOSPI', 'HOSPITAL', 'WARD', 'NURSE', 'NURSES'], story: ['0050', '0100', '0210', '4886'] },
  HOBBIES: { words: ['HOBBY', 'HOBBIES', 'FUN', 'SPARE'], story: ['0760', '0770'] },
  GIRL: { words: ['GIRL', 'GIRLS', 'WOMAN', 'WOMEN', 'GIRLFRIEND', 'DATE'], story: ['0660', '0690'] },
  SERVICE: { words: ['ARMY', 'SERVICE', 'NAVY', 'MILITARY'], story: ['0500', '0510', '5035'] },
  SEXLIFE: { words: ['SEX', 'SEXLIFE'], story: ['1690'] },
  RESIDENCE: { words: ['HOME', 'HOUSE', 'APARTMENT', 'LIVE'], story: ['2290', '2330', '2360'] },
  WORK: { words: ['JOB', 'WORK', 'BOSS', 'SEARS'], story: ['0460', '0462', '0490'] },
};

const ENGLISH_DELUSION = {
  story: ['1010', '1020', '1050', '1080', '1100', '1110'],
  strong: ['MAFIA', 'GUN', 'DEATH', 'CHIEF', 'KILL', 'SPY'],
  ambiguous: ['HARM', 'BEAT', 'HATE'],
};

function englishReplies() {
  return parseReplies(parryReplies.en);
}

export function parryEnglishBrain(version = 'strong') {
  return {
    id: 'parryEn',
    name: 'PARRY',
    year: 1972,
    language: 'English',
    version,
    format: 'teletype',
    data: data(),
    replies: englishReplies(),
    flares: ENGLISH_FLARES.map((f) => ({ ...f })),
    sensitive: ENGLISH_SENSITIVE,
    stories: ENGLISH_STORIES,
    delusion: ENGLISH_DELUSION,
    leads: ['BOOKIESET', 'GAMBLERSET', 'HORSERACINGSET', 'GANGSTERSET'],
    swearWords: ['SHIT', 'SCREW', 'DAMN', 'BASTARD', 'HELL'],
    intro: null,
    ended: 'PARRY HAS LEFT THE CONVERSATION.',
  };
}

// ---- Naija PARRY: Pere ----
// The same flare chain, retold for Lagos: football leads to betting, betting to
// the bet agent who cheated him, the bet agent to area boys and the racket,
// and the racket to the cabal. The Italian set is dropped.
const NAIJA_FLARES = [
  { name: 'MAFIASET', weight: 17, words: ['CABAL', 'MAFIA', 'SYNDICATE', 'COSA'], next: null, story: ['1010'], lead: 'the cabal' },
  { name: 'RACKETSET', weight: 15, words: ['RACKET', 'RACKETS', '419', 'YAHOO', 'CRIME', 'SCAM', 'SCAMMERS', 'FRAUD'], next: 'MAFIASET', story: ['0880', '0890'], lead: 'the people wey dey run the racket' },
  { name: 'GANGSTERSET', weight: 12, words: ['AREA', 'AGBERO', 'AGBEROS', 'THUG', 'THUGS', 'HOOD', 'GANGSTER', 'GANGSTERS', 'CULTIST', 'CULTISTS', 'CULT'], next: 'BOOKIESET', story: ['0860', '0810', '0830'], lead: 'area boys' },
  { name: 'PERSONSET', weight: 10, words: ['CHAIRMAN', 'HONOURABLE', 'POLITICIAN', 'POLITICIANS', 'GODFATHER'], next: 'GANGSTERSET', story: ['0870', '1300'], lead: 'the chairman' },
  { name: 'CHEATSET', weight: 9, words: ['CHEAT', 'CHEATING', 'CHEATED', 'WAYO', 'MAGO'], next: 'RACKETSET', story: ['0900', '0910'], lead: 'wayo' },
  { name: 'BOOKIESET', weight: 7, words: ['AGENT', 'AGENTS', 'BOOKIE', 'BOOKIES', 'CROOK', 'BETSHOP'], next: 'RACKETSET', story: ['0920', '0930', '4866'], lead: 'bet agents' },
  { name: 'GAMBLERSET', weight: 6, words: ['BET', 'BETS', 'BETTING', 'STAKE', 'STAKES', 'ODDS', 'TICKET', 'GAMBLE', 'GAMBLING', 'BETKING'], next: 'HORSERACINGSET', story: ['0940', '0950'], lead: 'betting' },
  { name: 'MONEYSET', weight: 5, words: ['MONEY', 'NAIRA', 'KUDI', 'OWO', 'EGO', 'CASH', 'DOLLAR', 'DOLLARS'], next: 'GAMBLERSET', story: ['0960'], lead: 'money' },
  { name: 'HORSERACINGSET', weight: 4, words: ['FIXED', 'FIXING', 'MATCH', 'MATCHES', 'VIEWING', 'RACES'], next: 'BOOKIESET', story: ['0970', '0972'], lead: 'match fixing' },
  { name: 'POLICESET', weight: 3, words: ['POLICE', 'POLICEMAN', 'SARS', 'COP', 'COPS', 'FUZZ', 'OLOPA'], next: 'GANGSTERSET', story: ['0980'], lead: 'the police' },
  { name: 'HORSESET', weight: 1, words: ['FOOTBALL', 'BALL', 'ARSENAL', 'CHELSEA', 'BARCA', 'MADRID', 'EAGLES', 'EPL', 'LEAGUE'], next: 'HORSERACINGSET', story: ['1000'], lead: 'football' },
];

const NAIJA_SENSITIVE = [
  { name: 'LOOKS', weight: 9, words: ['LOOKS', 'UGLY', 'OLODO'] },
  { name: 'SEXLIFE', weight: 8, words: ['SEXLIFE', 'SEX', 'KNACK'] },
  { name: 'FAMILY', weight: 6, words: ['FAMLY', 'FAMILY', 'DAD', 'MOM', 'FATHER', 'MOTHER', 'PAPA', 'MAMA', 'PARENTS'] },
  { name: 'EDUCATION', weight: 4, words: ['SCHOO', 'SCHOOL', 'EDUCATION', 'JAMB', 'WAEC', 'POLY', 'POLYTECHNIC'] },
  { name: 'RELIGION', weight: 2, words: ['PRAY', 'RELIGION', 'GOD', 'CHURCH', 'MOSQUE', 'PASTOR'] },
];

const NAIJA_STORIES = {
  ...ENGLISH_STORIES,
  FAMILY: { words: [...ENGLISH_STORIES.FAMILY.words, 'PAPA', 'MAMA', 'PEOPLE'], story: ['0730', '0732', '4806'] },
  EDUCATION: { words: ['SCHOO', 'SCHOOL', 'COLLEGE', 'POLY', 'POLYTECHNIC', 'JAMB', 'WAEC', 'UNIVERSITY'], story: ['1540', '1550', '4820'] },
  SERVICE: { words: ['NYSC', 'CORPER', 'ARMY', 'SERVICE'], story: ['0500', '0510', '5035'] },
  WORK: { words: ['JOB', 'WORK', 'BOSS', 'OGA', 'SUPERMARKET', 'SHOP'], story: ['0460', '0462', '0490'] },
  RESIDENCE: { words: ['HOME', 'HOUSE', 'IKEJA', 'STAY', 'LIVE', 'AREA'], story: ['2290', '2330', '2360'] },
  FOOD: { words: ['JOLLOF', 'CHOP', 'FOOD', 'RICE', 'EBA', 'AMALA', 'SUYA', 'BANGA'], story: ['5116', '1242'] },
};

// Nigerian Pidgin words, mapped to the canonical words the original patterns know.
const NAIJA_SYNONYMS = {
  DEY: 'BE', NA: 'BE', WETIN: 'WHAT', WEYTIN: 'WHAT', WHETIN: 'WHAT', UNA: 'YOU', UNNA: 'YOU',
  SABI: 'KNOW', WAKA: 'GO', CHOP: 'EAT', OGA: 'BOSS', WAHALA: 'TROUBLE', YAN: 'TALK', GIST: 'TALK',
  FIT: 'CAN', DEM: 'THEY', DEMA: 'THEY', AM: 'IT', PIKIN: 'CHILD', OYINBO: 'WHITE', BROS: 'BROTHER',
  PAPA: 'DAD', MAMA: 'MOM', COMOT: 'LEAVE', COMMOT: 'LEAVE', GBAM: 'YES', SHA: 'WELL', ABEG: 'PLEASE',
  KPEKUS: 'DEATH', MUMU: 'FOOL', OLODO: 'FOOL', ODE: 'FOOL', CRAZE: 'CRAZY', YABA: 'HOSPI', HOSPITU: 'HOSPI',
  AGENT: 'CROOK', CABAL: 'MAFIA', SYNDICATE: 'MAFIA', AGBERO: 'HOOD', THUGS: 'HOOD', THUG: 'HOOD',
  OLOPA: 'FUZZ', SARS: 'FUZZ', NAIRA: 'MONEY', KUDI: 'MONEY', OWO: 'MONEY', STAKE: 'BET',
  BABE: 'GIRL', BABES: 'GIRL', HOWFAR: 'HELLO', BADO: 'HELLO', PERE: 'PAT', EBIOWEI: 'SMITH',
};
const NAIJA_IDIOMS = [
  ['HOW FAR', 'HELLO'], ['HOW YOU DEY', 'HOW BE YOU'], ['HOW BODY', 'HOW BE YOU'], ['HOW YOUR BODY', 'HOW BE YOU'],
  ['NO DEY', 'NOT BE'], ['NO KNOW', 'NOT KNOW'], ['NO SABI', 'NOT KNOW'], ['NO GREE', 'NOT AGREE'],
  ['NO LIKE', 'NOT LIKE'], ['NO WAN', 'NOT WANT'], ['WAN', 'WANT'], ['DON', ''], ['DEY STAY', 'LIVE'],
  ['YABA LEFT', 'HOSPITAL'], ['AREA BOYS', 'GANGSTERS'], ['AREA BOY', 'GANGSTER'], ['BET AGENT', 'BOOKIE'],
  ['BETTING SHOP', 'RACES'], ['VIEWING CENTRE', 'RACES'], ['MATCH FIXING', 'RACES'], ['FIX MATCH', 'RACES'],
  ['WETIN BE YOUR NAME', 'WHAT BE YOU NAME'], ['WETIN DEY HAPPEN', 'WHAT HAPPEN'], ['ABI', ''], ['SEF', ''], ['O', ''], ['SHEY', ''], ['ABEG', ''],
  ['YOU GET', 'YOU HAVE'], ['DEY FEAR', 'BE SCARE IN'], ['STAKE BET', 'BET'], ['DEY STAKE', 'BET'], ['DEY BET', 'BET'], ['WETIN YOU DEY DO FOR WORK', 'WHAT BE YOU JOB'],
];

// A few sentence patterns for Pidgin word order, added to the original 3549.
const NAIJA_PATTERNS = {
  'YOU BE FOOL': '3000', 'BE LIAR YOU BE TELL': '2993', 'BE LIAR YOU BE TALK': '2993', 'CALM IN': '2972',
  'WHY YOU BE HOSPI': '0120', 'WHY BE YOU HOSPI': '0120', 'HOW LONG YOU BE HOSPI': '0130',
  'YOU HAVE GIRL': '0690', 'YOU BE CRAZY': '3110', 'YOU CRAZY': '3110', 'WHAT YOU EAT': '5116',
};

export function parryNaijaBrain(version = 'strong') {
  const replies = englishReplies();
  for (const [code, list] of parseReplies(parryReplies.naija)) replies.set(code, list);
  return {
    id: 'parryNaija',
    name: 'Naija PARRY (Pere)',
    year: 1972,
    language: 'Nigerian Pidgin and Nigerian English',
    version,
    format: 'sentence',
    data: data(),
    replies,
    flares: NAIJA_FLARES.map((f) => ({ ...f })),
    sensitive: NAIJA_SENSITIVE,
    stories: NAIJA_STORIES,
    delusion: { ...ENGLISH_DELUSION, strong: [...ENGLISH_DELUSION.strong, 'CABAL', 'JUJU', 'KPEKUS'] },
    leads: ['BOOKIESET', 'GAMBLERSET', 'HORSERACINGSET', 'GANGSTERSET'],
    swearWords: ['SHIT', 'SCREW', 'DAMN', 'BASTARD', 'WERE', 'MUMU', 'OLODO', 'ODE', 'FOOL', 'YEYE'],
    extraSynonyms: NAIJA_SYNONYMS,
    extraIdioms: NAIJA_IDIOMS,
    extraPatterns: NAIJA_PATTERNS,
    intro: null,
    ended: 'Pere don waka.',
  };
}

export const parryEn = { id: 'parryEn', name: 'PARRY', year: 1972, language: 'English', character: "Colby's paranoid patient, Pat Smith, 28, in a VA hospital, sure that the Mafia is after him", engine: 'parry', load: parryEnglishBrain };
export const parryNaija = { id: 'parryNaija', name: 'Naija PARRY (Pere)', year: 1972, language: 'Nigerian Pidgin and Nigerian English', character: 'Pere, 28, a store clerk from Ikeja in the Yaba psychiatric hospital, sure that the cabal is after him', engine: 'parry', load: parryNaijaBrain };
