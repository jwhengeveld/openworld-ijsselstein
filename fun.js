// Geheimen en leesteksten die alleen in IJsselstein kloppen. Wat er staat volgt uit stad.json; de rest van de geheimen zit in elke stad (spellen/grap).
import { G, kaartKlas, CLS } from '../../engine/kern/core.js';
import { on } from '../../engine/kern/input.js';
import { STAD } from '../../engine/kern/stad.js';
import { pl } from '../../engine/speler/player.js';
import { EIGEN_GEHEIM, EIGEN_TEKST } from '../../spellen/grap/eigen.js';
import { t } from './taal/index.js';

const bij = (id, r) => {
  const p = STAD.plekken.find(q => q[0] === id);
  return !!p && Math.hypot(p[2] - pl.x, p[3] - pl.z) < r;
};
let groet = -99;
on('KeyH', () => {
  if (pl.mode === 'walk') groet = G.time;
});

EIGEN_GEHEIM.push(
  {
    id: 'ij-aap',
    get naam() {
      return t('geheim.ij-aap.naam');
    },
    get tip() {
      return t('geheim.ij-aap.tip');
    },
    get zin() {
      return t('geheim.ij-aap.zin');
    },
    euro: 8,
    toets: () => bij('apenluiders', 14) && G.time - groet < 1,
  },
  {
    id: 'ij-fulco',
    get naam() {
      return t('geheim.ij-fulco.naam');
    },
    get tip() {
      return t('geheim.ij-fulco.tip');
    },
    get zin() {
      return t('geheim.ij-fulco.zin');
    },
    euro: 6,
    toets: c => pl.mode === 'walk' && bij('fulco', 12) && c.stil > 15,
  },
  {
    id: 'ij-poorten',
    get naam() {
      return t('geheim.ij-poorten.naam');
    },
    get tip() {
      return t('geheim.ij-poorten.tip');
    },
    get zin() {
      return t('geheim.ij-poorten.zin');
    },
    euro: 12,
    toets(c, m) {
      for (const p of ['ijsselpoort', 'benschopperpoort', 'doelenpoort']) {
        if (bij(p, 22)) m[p] = G.time;
        if (!m[p] || G.time - m[p] > 300) m.mist = true;
      }
      const klaar = !m.mist;
      m.mist = false;
      return klaar;
    },
  },
  {
    id: 'ij-mast',
    get naam() {
      return t('geheim.ij-mast.naam');
    },
    get tip() {
      return t('geheim.ij-mast.tip');
    },
    get zin() {
      return t('geheim.ij-mast.zin');
    },
    euro: 9,
    toets: c => pl.mode === 'walk' && (c.uur > 22 || c.uur < 5) && bij('zendmast', 70) && c.stil > 4,
  },
  {
    id: 'ij-eiteren',
    get naam() {
      return t('geheim.ij-eiteren.naam');
    },
    get tip() {
      return t('geheim.ij-eiteren.tip');
    },
    get zin() {
      return t('geheim.ij-eiteren.zin');
    },
    euro: 8,
    toets: c => pl.mode === 'walk' && bij('eiteren', 16) && c.stil > 10,
  },
  {
    id: 'ij-gracht',
    get naam() {
      return t('geheim.ij-gracht.naam');
    },
    get tip() {
      return t('geheim.ij-gracht.tip');
    },
    get zin() {
      return t('geheim.ij-gracht.zin');
    },
    euro: 7,
    toets: () => !!pl.swim && kaartKlas(pl.x, pl.z) === CLS.water && bij('walkade', 90),
  }
);

EIGEN_TEKST.push(
  ['oudekerk', 'plaquette', () => t('lees.oudekerk')],
  ['basiliek', 'briefje', () => t('lees.basiliek')],
  ['kasteel', 'plaquette', () => t('lees.kasteel')],
  ['windotter', 'verboden', () => t.lijst('lees.windotter')],
  ['apenluiders', 'plaquette', () => t('lees.apenluiders')],
  ['walkade', 'verboden', () => t.lijst('lees.walkade')],
  ['oranjebrug', 'briefje', () => t('lees.oranjebrug')],
  ['podium', 'briefje', () => t('lees.podium')],
  ['hofje', 'verboden', () => t.lijst('lees.hofje')],
  ['zendmast', 'plaquette', () => t('lees.zendmast')]
);
