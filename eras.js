// The four rooms of the museum: the year, the machine people chatted on, and its bot.
export const eras = [
  {
    id: '1966',
    machine: 'Teletype Model 33',
    model: 'models/tty1966.glb',
    screen: 'paper',
    bots: { original: 'elizaEn', naija: 'elizaNaija' },
    names: { original: 'ELIZA', naija: 'Mama Eliza' },
    cps: 10, // a Model 33 prints ten characters a second
    view: { distance: 0.8, lift: 0.02, aim: -0.1 },
    blurb: 'Joseph Weizenbaum wrote ELIZA at MIT. People typed on a Teletype wired to a time-sharing computer, and the answer clattered out on paper, ten letters a second, in capitals.',
  },
  {
    id: '1972',
    machine: 'Green-screen terminal',
    model: 'models/term1972.glb',
    screen: 'green',
    flipY: true, // this model's own screen UVs run the other way
    bots: { original: 'parryEn', naija: 'parryNaija' },
    names: { original: 'PARRY', naija: 'Pere' },
    cps: 60,
    view: { distance: 1.4, lift: 0.05, aim: -0.1 },
    blurb: 'Kenneth Colby built PARRY at Stanford to act like a man with paranoia. Doctors could not tell its answers from a real patient\'s, and in 1972 it chatted with ELIZA over the ARPANET.',
  },
  {
    id: '1991',
    machine: 'IBM PC compatible with DOS',
    model: 'models/pc1991.glb',
    screen: 'dos',
    bots: { original: 'sbaitsoEn', naija: 'sbaitsoNaija' },
    names: { original: 'Dr. Sbaitso', naija: 'Dokita Sabi' },
    cps: 400,
    speaks: true,
    view: { distance: 1.6, lift: 0.04, aim: -0.14 },
    blurb: 'Creative Labs gave away Dr. Sbaitso with its Sound Blaster cards to show off talking computers. It asked your name, then read every answer aloud in a flat robot voice.',
  },
  {
    id: '1995',
    machine: 'Windows 95 PC',
    model: 'models/pc1995.glb',
    screen: 'win95',
    bots: { original: 'aliceEn', naija: 'aliceNaija' },
    names: { original: 'A.L.I.C.E.', naija: 'Ada' },
    cps: 0, // the whole answer appears at once
    view: { distance: 1.6, lift: 0.04, aim: -0.14 },
    blurb: 'Richard Wallace started A.L.I.C.E. in 1995 and wrote AIML to teach it. With tens of thousands of hand-written rules it won the Loebner Prize three times.',
  },
];
