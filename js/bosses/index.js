// The five bosses by name. "final" always comes last.
import { beamBoss } from './beam.js';
import { cannonBoss } from './cannon.js';
import { fakesBoss } from './fakes.js';
import { finalBoss } from './final.js';
import { rallyBoss } from './rally.js';

export const BOSSES = { beam: beamBoss, cannon: cannonBoss, fakes: fakesBoss, rally: rallyBoss, final: finalBoss };

for (const boss of Object.values(BOSSES)) {
  Object.assign(boss, { boss: true, variants: {} });
}
