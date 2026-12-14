// Racter brains for the INRAC engine.
//   racterEn: the original 1984 MS-DOS Racter data files, unchanged.
//   racterNaija: Akpos, the Naija Racter. The same machine and the same code,
//     with Naija files in place of some of the originals (scripts/naija-racter).
import { racterFiles, akposFiles } from './racter-data.js';

export const racterEn = {
  id: 'racterEn', name: 'Racter', year: 1984, language: 'English', engine: 'inrac',
  character: "Chamberlain and Etter's Racter, the raconteur who wrote The Policeman's Beard Is Half Constructed, from the MS-DOS release",
  load: () => ({ files: racterFiles, options: { boot: 'IV', start: '*1A' } }),
};

export const racterNaija = {
  id: 'racterNaija', name: 'Naija Racter (Akpos)', year: 1984, language: 'Nigerian Pidgin and Nigerian English', engine: 'inrac',
  character: 'Akpos, a Naija raconteur who tells mad stories about Fela, Moremi, Okonkwo and the danfo driver, and quotes proverbs',
  load: () => ({ files: { ...racterFiles, ...akposFiles }, options: { boot: 'IV', start: '*1A' } }),
};
