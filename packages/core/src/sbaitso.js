// Dr. Sbaitso style bot (1991). Dr. Sbaitso came free with Creative Labs'
// Sound Blaster card. Under the hood it was an ELIZA-family program; on top of
// that it had a session of its own, which is what people remember:
//   - it asked your name first, then greeted you with a long speech;
//   - every reply came in capital letters and was read aloud by the card;
//   - SAY <words> made it speak your words back;
//   - HELP listed what it could do, QUIT ended the session;
//   - it noticed when you repeated yourself or typed nothing;
//   - swearing at it a few times caused a "PARITY ERROR" and a reboot.
// The program and its lines are proprietary, so this is a recreation of that
// behaviour on top of the ELIZA engine, with its own words in the brains.
import { Eliza } from './engine.js';

const DEFAULTS = {
  // the greeting once the name is known; {NAME} becomes the user's name
  welcome: 'HELLO {NAME}, MY NAME IS DOCTOR SBAITSO. I AM HERE TO HELP YOU. SAY WHATEVER IS ON YOUR MIND FREELY. OUR TALK STAYS BETWEEN US, AND MY MEMORY IS WIPED WHEN YOU LEAVE. SO, TELL ME ABOUT YOUR PROBLEMS.',
  anonymous: 'FRIEND',
  help: 'TALK TO ME IN PLAIN ENGLISH. TYPE SAY AND SOME WORDS AND I WILL SPEAK THEM. TYPE QUIT TO LEAVE.',
  quit: 'GOODBYE {NAME}. COME BACK ANY TIME YOU HAVE A PROBLEM.',
  quitWords: ['QUIT', 'BYE', 'GOODBYE', 'EXIT'],
  empty: ['SAY SOMETHING.', 'I AM WAITING.', 'ARE YOU STILL THERE, {NAME}?', 'TALK TO ME.'],
  repeat: ['YOU ARE REPEATING YOURSELF.', 'PLEASE STOP REPEATING YOURSELF.', 'YOU SAID THAT ALREADY.', 'I HEARD YOU THE FIRST TIME.'],
  swears: ['DAMN', 'HELL', 'SHIT', 'FUCK', 'FUCKING', 'BASTARD', 'IDIOT', 'STUPID', 'MORON', 'DUMB', 'SHUT UP'],
  swearReplies: ['WATCH YOUR LANGUAGE.', 'THERE IS NO NEED TO BE RUDE.', 'I WILL NOT TAKE THAT KIND OF TALK.'],
  swearLimit: 3,
  parity: 'PARITY ERROR. SYSTEM RESTARTING...',
  sayEmpty: 'SAY WHAT?',
};

const upper = (s) => s.toUpperCase();
const words = (s) => upper(s).replace(/[^\p{L}\p{N}' -]+/gu, ' ').split(/\s+/).filter(Boolean);

export class Sbaitso {
  constructor(script, options = {}) {
    const { welcome, anonymous, help, quit, quitWords, empty, repeat, swears, swearReplies, swearLimit, parity, sayEmpty, ...elizaOptions } = options;
    this.o = { ...DEFAULTS };
    for (const [k, v] of Object.entries({ welcome, anonymous, help, quit, quitWords, empty, repeat, swears, swearReplies, swearLimit, parity, sayEmpty })) {
      if (v !== undefined) this.o[k] = v;
    }
    this.eliza = new Eliza(script, { format: 'teletype', ...elizaOptions });
    this.reset();
  }

  // a new session: forget the name, the counters and the ELIZA memory
  reset() {
    this.eliza.reset();
    this.state = 'name';
    this.name = null;
    this.last = null;
    this.swearCount = 0;
    this.turn = 0;
    this.lastSpoken = '';
    this.lastTrace = [];
  }

  // The first thing on screen is the name prompt, taken from the script's greeting.
  greeting() {
    const g = this.eliza.greeting().toUpperCase().trim();
    return this.speak(/[.?!]$/.test(g) ? g : `${g}.`);
  }

  // what goes on screen is also what the speech hook reads aloud (lastSpoken)
  speak(text, template = false) {
    const out = this.fill(text, template);
    this.lastSpoken = out;
    return out;
  }

  fill(text, template) {
    const name = this.name || this.o.anonymous;
    if (template) text = text.replaceAll('{NAME}', name);
    return text
      .replace(/\bXNAMEX\b/g, name)
      .replace(/\s+([.,?!])/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // {NAME} in the fixed lines (welcome, quit, empty) is the user's name
  line(text) {
    return this.speak(text, true);
  }

  pick(list) {
    return list[this.turn++ % list.length];
  }

  respond(input) {
    const trace = (this.lastTrace = []);
    const raw = String(input ?? '').trim();

    if (this.state === 'ended') { trace.push('new session'); this.reset(); return this.greeting(); }

    if (this.state === 'name') {
      const name = words(raw).filter((w) => !['MY', 'NAME', 'IS', "NAME'S", 'I', "I'M", 'AM', 'NA', 'ME', 'BE', 'CALL'].includes(w)).slice(0, 2).join(' ');
      this.name = name || this.o.anonymous;
      this.state = 'chat';
      trace.push(`name: ${this.name}`);
      return this.line(this.o.welcome);
    }

    if (!raw) { trace.push('empty input'); return this.line(this.pick(this.o.empty)); }

    const said = words(raw);
    const flat = said.join(' ');

    // SAY <words>: speak them back
    if (said[0] === 'SAY') {
      const rest = upper(raw).replace(/^\s*SAY\b[\s:,]*/, '');
      trace.push('command: SAY');
      return rest ? this.speak(rest) : this.speak(this.o.sayEmpty);
    }
    if (flat === 'HELP' || flat === '?') { trace.push('command: HELP'); return this.line(this.o.help); }
    if (this.o.quitWords.includes(flat)) { trace.push('command: QUIT'); this.state = 'ended'; return this.line(this.o.quit); }

    // swearing: a warning each time, a parity error and a restart at the limit
    const padded = ` ${flat} `;
    if (this.o.swears.some((s) => padded.includes(` ${upper(s)} `))) {
      this.swearCount++;
      trace.push(`swear ${this.swearCount} of ${this.o.swearLimit}`);
      if (this.swearCount >= this.o.swearLimit) {
        const out = this.line(this.o.parity);
        this.reset();
        trace.push('parity error, restarted');
        this.lastTrace = trace;
        return this.speak(`${out} ${this.greeting()}`);
      }
      return this.line(this.pick(this.o.swearReplies));
    }

    if (flat === this.last) { trace.push('repeat'); return this.line(this.pick(this.o.repeat)); }
    this.last = flat;

    let reply = upper(this.eliza.respond(raw)).trim();
    if (!/[.?!]$/.test(reply)) reply += '.';
    trace.push(...this.eliza.lastTrace);
    return this.speak(reply);
  }
}
