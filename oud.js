// De oude gebouwen waaraan je IJsselstein herkent: de toren van de Oude Sint-Nicolaaskerk (Pasqualini, 1535), de toren van de basiliek (Tepe, 1887), de kasteeltoren,
// molen De Windotter (1732) en wat er van de stadspoorten staat. Plek, maat en hoogte komen uit de BAG, de BGT en de hoogtemeting; de vorm is zelf nagebouwd.
import * as T from 'three';
import { U, addSeg, tk, patch } from '../../engine/kern/core.js';
import { opTegel } from '../../engine/wereld/world.js';
import { GB } from '../../engine/bouw/geo.js';
import { inSpiegel, inVerte } from '../../engine/beeld/spiegel.js';
const PI = Math.PI,
  HP = PI / 2,
  { cos, sin } = Math,
  V = T.Vector3;
const STEEN = 1,
  SPEK = 2,
  LEI = 3,
  PLEISTER = 4,
  PLANK = 5,
  DOEK = 6;
const ZAND = [0.4, 0.345, 0.255],
  ROOD = [0.235, 0.088, 0.055],
  BRUIN = [0.185, 0.092, 0.062],
  LOOD = [0.17, 0.185, 0.19],
  DONKER = [0.018, 0.017, 0.016],
  WIT = [0.68, 0.68, 0.64],
  GOUD = [0.62, 0.42, 0.1],
  GROEN = [0.02, 0.07, 0.045],
  IJZER = [0.05, 0.052, 0.055],
  HOUT = [0.12, 0.085, 0.055];
/** x, z, hoogte van de grond en draaiing van elk gebouw */
export const PLEK = {
  kerk: [144.7, -112.2, 2.8, 0],
  basiliek: [-170.4, 131.8, 1.4, PI / 4],
  kasteel: [-33.3, -95.6, 2.35, 0.8],
  molen: [15.2, 255.2, 3.6, 0],
};

/** balk van a naar b, w dwars en d dik */
const balk = (b, x0, y0, z0, x1, y1, z1, w, d = w) => {
  const A = new V(x0, y0, z0),
    B = new V(x1, y1, z1),
    r = B.clone().sub(A),
    L = r.length();
  r.divideScalar(L);
  const s = Math.abs(r.y) > 0.99 ? new V(1, 0, 0) : new V(0, 1, 0).cross(r).normalize(),
    u = r.clone().cross(s);
  b.m.compose(
    A.add(B).multiplyScalar(0.5),
    new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(s, u, r)),
    new V(1, 1, 1)
  );
  return b.box(w, d, L);
};
/** op de gevel met richting a: u meter van het hart, e opzij */
const op = (a, u, y, e) => [cos(a) * u + sin(a) * e, y, -sin(a) * u + cos(a) * e];
/** boogvorm: rond of spits, onderkant op 0 */
function boog(w, h, spits, gat = 0) {
  const s = new T.Shape(),
    r = w / 2;
  const lijn = (q, r, h) => {
    q.moveTo(-r, 0);
    q.lineTo(r, 0);
    q.lineTo(r, h);
    if (spits) {
      q.quadraticCurveTo(r * 0.98, h + r * 0.95, 0, h + r * 1.75);
      q.quadraticCurveTo(-r * 0.98, h + r * 0.95, -r, h);
    } else q.absarc(0, h, r, 0, PI, false);
    q.lineTo(-r, 0);
    return q;
  };
  lijn(s, r + gat, h);
  if (gat) s.holes.push(lijn(new T.Path(), r, h));
  return s;
}
/** opening in een gevel: donker vlak, stenen lijst eromheen, en galmborden of een roede */
function gat(b, a, d, y, w, h, { spits = false, rand = ZAND, dik = 0.22, bord = 0, e = 0, glas = false } = {}) {
  b.part = 0;
  b.col(glas ? [0.05, 0.062, 0.07] : DONKER)
    .mat(glas ? 0.12 : 0.9)
    .at(...op(a, d + 0.015, y, e), 0, a + HP, 0)
    .add(new T.ShapeGeometry(boog(w, h, spits), 8));
  b.col(rand)
    .mat(0.85)
    .at(...op(a, d - 0.05, y, e), 0, a + HP, 0)
    .add(new T.ExtrudeGeometry(boog(w, h, spits, dik), { depth: 0.2, bevelEnabled: false, curveSegments: 8 }));
  b.at(...op(a, d + 0.1, y - 0.1, e), 0, a, 0).box(0.34, 0.2, w + dik * 2.6);
  const top = h + (spits ? w * 0.5 : w * 0.3);
  if (bord) {
    b.col([0.1, 0.085, 0.07]).mat(0.8);
    for (let k = 0.35; k < top; k += 0.42)
      b.at(...op(a, d + 0.05, y + k, e), 0, a, -0.5).box(0.24, 0.035, w * (k > h ? 0.72 : 0.98));
  } else if (glas) {
    b.col(rand)
      .at(...op(a, d + 0.04, y + top / 2, e), 0, a, 0)
      .box(0.08, top, 0.09);
    for (let k = 1.4; k < h; k += 1.4) b.at(...op(a, d + 0.03, y + k, e), 0, a, 0).box(0.05, 0.05, w);
  }
}
/** balustrade rond een vierkant (n = 4) of achtkant */
function hek(b, r, y, n, h = 0.95) {
  const P = k => {
    const a = (k / n) * 2 * PI + PI / n;
    return [cos(a) * r, sin(a) * r];
  };
  for (let k = 0; k < n; k++) {
    const [x0, z0] = P(k),
      [x1, z1] = P(k + 1),
      m = n === 4 ? 9 : 5;
    b.bar(x0, y + h, z0, x1, y + h, z1, 0.06, 4).bar(x0, y + 0.12, z0, x1, y + 0.12, z1, 0.05, 4);
    for (let i = 0; i < m; i++) {
      const u = i / m,
        x = x0 + (x1 - x0) * u,
        z = z0 + (z1 - z0) * u;
      b.bar(x, y, z, x, y + h, z, i ? 0.035 : 0.1, 4);
    }
  }
}

function kerktoren() {
  const b = new GB();
  b.part = STEEN;
  b.col(ROOD).mat(0.92).at(0, 10.2, 0).box(9.7, 22.6, 9.7);
  for (const x of [-4.35, 4.35]) for (const z of [-4.35, 4.35]) b.at(x, 10.2, z).box(1.55, 22.6, 1.55);
  for (const a of [PI, HP, -HP])
    for (const e of [-1.95, 1.95]) b.at(...op(a, 4.9, 13, e), 0, a, 0).box(0.36, 10.8, 0.62);
  b.part = 0;
  b.col(ZAND).mat(0.85);
  for (const [y, w, h] of [
    [0.45, 10.7, 0.9],
    [6.9, 10.5, 0.28],
    [7.25, 10.9, 0.3],
    [13.5, 10.5, 0.28],
    [13.85, 10.9, 0.3],
    [18.7, 10.5, 0.3],
    [21.35, 10.7, 0.35],
    [21.7, 11.2, 0.3],
  ])
    b.at(0, y, 0).box(w, h, w);
  for (const y of [2.4, 4.4, 9.2, 11.2, 15.3, 17])
    for (const x of [-4.35, 4.35]) for (const z of [-4.35, 4.35]) b.at(x, y, z).box(1.6, 0.22, 1.6);
  gat(b, PI, 4.86, 0.2, 2.3, 3.6, { dik: 0.4 });
  b.part = PLANK;
  b.col([0.035, 0.06, 0.045])
    .mat(0.6)
    .at(...op(PI, 4.9, 1.95, 0), 0, PI, 0)
    .box(0.08, 3.5, 2.2);
  for (const a of [HP, -HP]) gat(b, a, 4.86, 1.7, 1.9, 2.8, { dik: 0.3 });
  for (const a of [PI, HP, -HP, 0]) {
    gat(b, a, 4.86, 8.3, 2.3, 3.0, { dik: 0.34, bord: a !== PI });
    for (const e of [-2.9, 0, 2.9]) gat(b, a, 4.86, 14.7, 1.35, 2.1, { e, dik: 0.24 });
  }
  b.part = 0;
  b.col(ZAND).mat(0.85);
  hek(b, 7.4, 21.85, 4, 1.1);
  for (const x of [-4.9, 4.9])
    for (const z of [-4.9, 4.9]) {
      b.part = STEEN;
      b.col(ROOD).at(x, 23.3, z).box(0.85, 2.9, 0.85);
      b.part = 0;
      b.col(ZAND).at(x, 24.85, z).box(1.05, 0.22, 1.05);
      b.at(x, 25.6, z, 0, PI / 4, 0).cyl(0.08, 0.52, 1.3, 4);
    }
  const acht = (r0, r1, y0, y1) => {
      b.part = STEEN;
      b.col(ROOD)
        .mat(0.92)
        .at(0, (y0 + y1) / 2, 0, 0, PI / 8, 0)
        .cyl(r1, r0, y1 - y0, 8);
      for (let k = 0; k < 8; k++) {
        const a = (k * PI) / 4 + PI / 8;
        b.at(...op(a, (r0 + r1) / 2 - 0.02, (y0 + y1) / 2, 0), 0, a, 0).box(0.5, y1 - y0, 0.55);
      }
    },
    band = (r, y, h = 0.3) => {
      b.part = 0;
      b.col(ZAND)
        .mat(0.85)
        .at(0, y, 0, 0, PI / 8, 0)
        .cyl(r, r, h, 8);
    };
  acht(4.25, 4.0, 21.5, 31.6);
  for (let k = 0; k < 8; k++) {
    const a = (k * PI) / 4;
    gat(b, a, 3.83, 23.6, 1.25, 2.2, { bord: k % 2 === 0 });
    if (k % 2 === 0) gat(b, a, 3.76, 28.4, 1.1, 1.4, { bord: 1 });
  }
  for (const y of [22.4, 27.3]) band(4.4, y);
  band(4.45, 31.5, 0.3);
  band(4.75, 31.8, 0.25);
  b.col(ZAND);
  hek(b, 4.5, 31.9, 8, 0.9);
  acht(3.35, 3.15, 31.6, 40);
  for (let k = 0; k < 8; k++) gat(b, (k * PI) / 4, 3.02, 34.2, 1.1, 2.4, { bord: k % 2 === 0 });
  band(3.55, 33.3);
  band(3.6, 39.6);
  band(3.9, 40, 0.28);
  // de kroon uit de jaren twintig: opgaande ribben rond een loden koepeltje
  acht(2.75, 2.3, 40, 43.6);
  for (let k = 0; k < 8; k++) {
    const a = (k * PI) / 4 + PI / 8;
    b.part = STEEN;
    b.col(ROOD);
    balk(b, ...op(a, 3.3, 40.1, 0), ...op(a, 2.75, 44.3, 0), 0.42, 0.55);
    b.part = 0;
    b.col(LOOD)
      .mat(0.5, 0.4)
      .at(...op(a, 2.72, 44.75, 0), 0, a, 0)
      .cyl(0.03, 0.34, 1.0, 5);
    gat(b, (k * PI) / 4, 2.3, 41, 0.75, 1.3, { dik: 0.14 });
  }
  b.part = LEI;
  b.col(LOOD)
    .mat(0.55, 0.2)
    .at(0, 44.5, 0, 0, PI / 8, 0)
    .cyl(1.35, 2.35, 1.8, 8)
    .at(0, 45.95, 0, 0, PI / 8, 0)
    .cyl(0.2, 1.35, 1.2, 8);
  b.part = 0;
  b.col(IJZER).mat(0.4, 0.8).bar(0, 46.3, 0, 0, 52.6, 0, 0.07, 6);
  b.col(GOUD).mat(0.3, 0.9).at(0, 47.3, 0).sph(0.24, 10, 8);
  b.at(0, 52.7, 0).sph(0.13, 8, 6);
  return b.build();
}

function basiliek() {
  const b = new GB(),
    K = [ROOD[0] * 1.02, ROOD[1] * 0.92, ROOD[2] * 0.9],
    hoek = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
  b.part = STEEN;
  b.col(K).mat(0.9).at(0, 18.6, 0).box(11.3, 39.2, 11.3);
  for (const [x, z] of hoek)
    for (const [y0, y1, w, r] of [
      [-1, 12, 2.5, 5.5],
      [12, 24, 2.1, 5.4],
      [24, 38.5, 1.7, 5.3],
      [38.5, 43, 1.15, 5.15],
    ]) {
      b.part = STEEN;
      b.col(K)
        .mat(0.9)
        .at(x * r, (y0 + y1) / 2, z * r)
        .box(w, y1 - y0, w);
      b.part = 0;
      b.col(ZAND)
        .at(x * r, y1, z * r)
        .box(w + 0.2, 0.25, w + 0.2);
    }
  for (const [x, z] of hoek) {
    b.part = LEI;
    b.col(LOOD)
      .mat(0.6)
      .at(x * 5.15, 45, z * 5.15, 0, PI / 4, 0)
      .cyl(0.05, 0.85, 3.9, 4);
    b.part = 0;
    b.col(GOUD)
      .mat(0.3, 0.9)
      .at(x * 5.15, 47, z * 5.15)
      .sph(0.14, 6, 5);
  }
  b.part = 0;
  b.col(ZAND).mat(0.85);
  for (const y of [0.5, 7.6, 17.4, 31.2, 38.3]) b.at(0, y, 0).box(11.75, y < 1 ? 1 : 0.3, 11.75);
  for (let k = 0; k < 4; k++) {
    const a = k * HP;
    gat(b, a, 5.66, 0.3, 2.6, 3.4, { spits: true, dik: 0.5 });
    b.part = PLANK;
    b.col([0.06, 0.04, 0.028])
      .mat(0.7)
      .at(...op(a, 5.7, 1.9, 0), 0, a, 0)
      .box(0.08, 3.3, 2.5);
    gat(b, a, 5.66, 9, 2.8, 4.6, { spits: true, glas: true, dik: 0.34 });
    for (const e of [-1.7, 1.7]) {
      gat(b, a, 5.66, 19.2, 1.35, 7.6, { spits: true, bord: 1, e, dik: 0.28 });
      gat(b, a, 5.66, 28.6, 0.7, 0.8, { e, dik: 0.18 });
    }
    b.part = 0;
    b.col([0.02, 0.022, 0.026])
      .mat(0.4)
      .at(...op(a, 5.72, 34.7, 0), 0, a, HP)
      .cyl(1.75, 1.75, 0.16, 32);
    b.col(GOUD)
      .mat(0.3, 0.9)
      .at(...op(a, 5.82, 34.7, 0), 0, a + HP, 0)
      .tor(1.62, 0.07, 5, 32);
    for (let i = 0; i < 12; i++) {
      const q = (i * PI) / 6;
      b.at(...op(a, 5.83, 34.7 + cos(q) * 1.32, sin(q) * 1.32), 0, a, 0).box(0.05, 0.22, 0.1);
    }
    balk(b, ...op(a, 5.86, 34.7, 0), ...op(a, 5.86, 35.5, 0.3), 0.09, 0.06);
    balk(b, ...op(a, 5.86, 34.7, 0), ...op(a, 5.86, 34.1, 1.1), 0.07, 0.06);
    // kruisgeveltje tussen de pinakels
    b.part = LEI;
    b.col(LOOD)
      .mat(0.6)
      .at(...op(a, 4.1, 41.3, 0), 0, a + PI / 4, 0)
      .cyl(0.05, 1.5, 4.6, 4);
    b.part = 0;
    b.col(DONKER)
      .at(...op(a, 5.02, 40.1, 0), 0, a, 0)
      .box(0.12, 1.3, 0.8);
  }
  b.part = 0;
  b.col(ZAND);
  hek(b, 8, 38.4, 4, 1.1);
  b.part = LEI;
  b.col([0.25, 0.27, 0.25])
    .mat(0.62)
    .at(0, 40.4, 0, 0, PI / 8, 0)
    .cyl(4.3, 5.4, 4.4, 8)
    .at(0, 57.3, 0, 0, PI / 8, 0)
    .cyl(0.16, 4.3, 29.4, 8);
  for (let k = 0; k < 4; k++) {
    const a = k * HP;
    b.part = LEI;
    b.col(LOOD)
      .at(...op(a, 2.9, 52.2, 0), 0, a + PI / 4, 0)
      .cyl(0.03, 0.55, 1.6, 4);
    b.part = 0;
    b.col(DONKER)
      .at(...op(a, 3.0, 51.1, 0), 0, a, 0)
      .box(0.5, 0.8, 0.55);
  }
  b.part = 0;
  b.col(IJZER).mat(0.4, 0.8).bar(0, 71.8, 0, 0, 75.4, 0, 0.07, 6).bar(-0.7, 74.3, 0, 0.7, 74.3, 0, 0.05, 5);
  b.col(GOUD).mat(0.3, 0.9).at(0, 72.4, 0).sph(0.26, 10, 8);
  b.at(0.3, 75.6, 0).box(0.9, 0.4, 0.05);
  return b.build();
}

function kasteel() {
  const b = new GB();
  b.part = SPEK;
  b.col(BRUIN).mat(0.93).at(0, 6.7, 0).box(8.5, 15.6, 8.5);
  b.part = 0;
  b.col(ZAND).mat(0.85).at(0, 14.55, 0).box(8.9, 0.3, 8.9);
  b.part = STEEN;
  b.col(BRUIN).at(0, 0.1, 0).box(8.9, 2.2, 8.9);
  for (let k = 0; k < 4; k++) {
    const a = k * HP;
    for (const [y, e, w, h] of [
      [2.8, k % 2 ? 1.6 : -1.4, 0.9, 1.5],
      [6.9, k % 2 ? -0.6 : 1.2, 0.95, 1.8],
      [11.2, 0, 1.0, 1.9],
    ]) {
      b.part = 0;
      b.col(ZAND)
        .mat(0.85)
        .at(...op(a, 4.26, y + h / 2, e), 0, a, 0)
        .box(0.12, h + 0.4, w + 0.4);
      b.col([0.04, 0.048, 0.055])
        .mat(0.12)
        .at(...op(a, 4.31, y + h / 2, e), 0, a, 0)
        .box(0.06, h, w);
      b.col([0.34, 0.33, 0.3])
        .mat(0.7)
        .at(...op(a, 4.34, y + h / 2, e), 0, a, 0)
        .box(0.06, h, 0.07);
      b.at(...op(a, 4.34, y + h * 0.6, e), 0, a, 0).box(0.06, 0.07, w);
    }
  }
  gat(b, PI, 4.27, 1.0, 1.15, 1.5, { dik: 0.2 });
  b.part = PLANK;
  b.col([0.09, 0.055, 0.035])
    .mat(0.7)
    .at(...op(PI, 4.33, 1.9, 0), 0, PI, 0)
    .box(0.06, 1.9, 1.1);
  b.part = LEI;
  b.col([0.075, 0.085, 0.105])
    .mat(0.6)
    .at(0, 17.95, 0, 0, PI / 4, 0)
    .cyl(0.75, 6.75, 6.6, 4);
  b.part = 0;
  b.col(LOOD).mat(0.5, 0.3).at(0, 21.3, 0).box(1.15, 0.16, 1.15);
  for (const x of [-0.45, 0.45]) {
    b.col(IJZER).mat(0.4, 0.8).bar(x, 21.3, 0, x, 23.3, 0, 0.035, 5);
    b.col(GOUD).mat(0.3, 0.9).at(x, 22.2, 0).sph(0.1, 7, 5);
  }
  for (const a of [0, PI]) {
    b.part = PLANK;
    b.col([0.16, 0.15, 0.13])
      .mat(0.7)
      .at(...op(a, 3.0, 17.4, 0), 0, a, 0)
      .box(1.3, 1.1, 0.95);
    b.part = LEI;
    b.col([0.075, 0.085, 0.105])
      .at(...op(a, 3.1, 18.2, 0), 0, a + PI / 4, 0)
      .cyl(0.02, 0.85, 0.7, 4);
    b.part = 0;
    b.col(DONKER)
      .at(...op(a, 3.67, 17.4, 0), 0, a, 0)
      .box(0.03, 0.75, 0.6);
  }
  b.part = STEEN;
  b.col(BRUIN).at(3.4, 17, 3.4).box(1.0, 5.4, 0.8);
  b.part = 0;
  b.col(ZAND).at(3.4, 19.75, 3.4).box(1.2, 0.18, 1.0);
  return b.build();
}

// ---- De Windotter: ronde stenen stellingmolen
const DEK = 6.7,
  AS = 20.7;
function molenLijf() {
  const b = new GB(),
    rond = (r, y, x = 1) => {
      const o = [];
      for (let k = 0; k <= 40; k++) {
        const a = (k / 40) * 2 * PI;
        o.push([cos(a) * r * x, y, sin(a) * r]);
      }
      return o;
    },
    R = y => 4.55 - y * 0.083;
  b.part = PLEISTER;
  b.col([0.205, 0.175, 0.135])
    .mat(0.93)
    .at()
    .grid(
      [[-1.5], [0], [3], [DEK], [12], [16], [19.3]].map(([y]) => rond(R(Math.max(0, y)), y)),
      true
    );
  b.part = 0;
  b.col(WIT).mat(0.6).at(0, 19.25, 0).cyl(3.1, 3.05, 0.35, 40);
  // stelling: dek, schoren en witte leuning
  b.part = PLANK;
  b.col([0.2, 0.18, 0.15])
    .mat(0.9)
    .at()
    .grid([rond(3.9, DEK), rond(8.0, DEK)], true)
    .grid([rond(3.9, DEK - 0.12), rond(8.0, DEK - 0.12)], false);
  b.part = 0;
  b.at().grid([rond(8.0, DEK - 0.3), rond(8.0, DEK + 0.04)], true);
  b.col([0.05, 0.055, 0.05]).mat(0.75);
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * 2 * PI,
      c = cos(a),
      s = sin(a);
    balk(b, c * 4.2, 3.4, s * 4.2, c * 7.5, DEK - 0.2, s * 7.5, 0.16, 0.18);
    balk(b, c * 3.9, DEK - 0.22, s * 3.9, c * 8.0, DEK - 0.22, s * 8.0, 0.14, 0.18);
  }
  b.col(WIT).mat(0.55);
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * 2 * PI,
      e = a + PI / 18,
      P = (q, y, r = 7.92) => [cos(q) * r, DEK + y, sin(q) * r];
    b.bar(...P(a, 0), ...P(a, 1.1), 0.045, 4);
    for (const y of [0.55, 1.1]) b.bar(...P(a, y), ...P(e, y), y > 1 ? 0.055 : 0.035, 4);
  }
  // deuren en raampjes
  for (const [a, y, w, h, deur] of [
    [-2.3, 0.1, 1.5, 2.5, 1],
    [0.8, 0.1, 1.5, 2.5, 1],
    [-2.3, DEK + 0.05, 0.95, 2.0, 1],
    [0.85, DEK + 0.05, 0.95, 2.0, 1],
    [-0.75, 3.4, 0.7, 0.9],
    [2.4, 3.4, 0.7, 0.9],
    [-0.8, 9.6, 0.75, 0.95],
    [2.3, 9.6, 0.75, 0.95],
    [-2.3, 13.2, 0.7, 0.9],
    [0.8, 13.2, 0.7, 0.9],
    [2.4, 16.2, 0.6, 0.7],
    [-0.7, 16.2, 0.6, 0.7],
  ]) {
    const d = R(y + h / 2);
    b.part = 0;
    b.col(WIT)
      .mat(0.6)
      .at(...op(a, d, y + h / 2, 0), 0, a, 0.083)
      .box(0.18, h + 0.22, w + 0.22);
    b.part = deur ? PLANK : 0;
    b.col(deur ? GROEN : [0.05, 0.06, 0.065])
      .mat(deur ? 0.55 : 0.12)
      .at(...op(a, d + 0.04, y + h / 2, 0), 0, a, 0.083)
      .box(0.14, h, w);
    b.part = 0;
    if (!deur) {
      b.col(WIT)
        .at(...op(a, d + 0.08, y + h / 2, 0), 0, a, 0.083)
        .box(0.1, h, 0.05);
      b.at(...op(a, d + 0.08, y + h / 2, 0), 0, a, 0.083).box(0.1, 0.05, w);
    }
  }
  return b.build();
}
/** de kap met de staart, draait met de wind mee; voorkant +x */
function molenKap() {
  const b = new GB(),
    P = [
      [3.25, 19.3, 1.03],
      [3.45, 19.75, 1.08],
      [3.35, 20.6, 1.14],
      [2.9, 21.6, 1.2],
      [2.1, 22.5, 1.3],
      [1.1, 23.05, 1.5],
      [0.1, 23.2, 2],
    ],
    rij = ([r, y, x]) => {
      const o = [];
      for (let k = 0; k <= 32; k++) {
        const a = (k / 32) * 2 * PI;
        o.push([cos(a) * r * x, y, sin(a) * r]);
      }
      return o;
    };
  b.part = LEI;
  b.col([0.06, 0.062, 0.058]).mat(0.85).at().grid(P.map(rij), true);
  b.part = 0;
  b.col(GROEN).mat(0.5).at(3.35, 20.45, 0).box(0.5, 1.9, 2.1);
  b.col(WIT).mat(0.5).at(3.62, 19.75, 0).box(0.12, 0.32, 2.7);
  b.at(3.62, 21.4, 0).box(0.12, 0.2, 2.0);
  b.part = PLANK;
  b.col(GROEN).at(-3.55, 20.5, 0).box(0.4, 1.6, 1.7);
  b.part = 0;
  b.col([0.055, 0.075, 0.06]).mat(0.6);
  balk(b, -3.2, 21.2, 0, -7.35, DEK + 1.0, 0, 0.3, 0.34);
  balk(b, -0.9, 20.4, -4.7, -0.9, 20.4, 4.7, 0.3, 0.32);
  balk(b, -2.6, 20.2, -2.9, -2.6, 20.2, 2.9, 0.24, 0.26);
  for (const s of [-1, 1]) {
    balk(b, -0.9, 20.3, s * 4.5, -7.1, DEK + 1.7, s * 0.2, 0.18, 0.2);
    balk(b, -2.6, 20.1, s * 2.7, -6.7, DEK + 2.7, s * 0.2, 0.15, 0.17);
  }
  b.col(WIT)
    .at(-7.3, DEK + 1.5, 0)
    .box(0.4, 0.4, 1.1);
  b.col(HOUT)
    .at(-7.35, DEK + 0.95, 0.6)
    .tor(0.62, 0.04, 6, 24);
  for (let k = 0; k < 6; k++) {
    const a = (k * PI) / 3;
    b.bar(-7.35, DEK + 0.95, 0.6, -7.35 + cos(a) * 0.8, DEK + 0.95 + sin(a) * 0.8, 0.6, 0.025, 4);
  }
  b.col(IJZER)
    .mat(0.5, 0.7)
    .at(3.4, AS - 0.1, 0, 0, 0, -HP + 0.16)
    .cyl(0.32, 0.32, 1.7, 14);
  return b.build();
}
/** wieken met 26 meter vlucht: rode zeilen over het hekwerk, as langs +x */
function wieken() {
  const b = new GB(),
    R = 13,
    r0 = 2.2,
    B = 2.0;
  b.col(IJZER)
    .mat(0.45, 0.6)
    .at(-0.3, 0, 0, 0, 0, HP)
    .cyl(0.3, 0.32, 1.3, 16)
    .at(0.15, 0, 0)
    .rbox(1.05, 0.78, 0.78, 0.05);
  b.col([0.3, 0.045, 0.028]).at(0.72, 0, 0, 0, 0, HP).cyl(0.18, 0.24, 0.12, 14);
  b.col(WIT).at(0.8, 0, 0, 0, 0, HP).cyl(0.1, 0.1, 0.05, 12);
  const hoek = r => ((3 + 20 * Math.pow(Math.max(0, 1 - (r - r0) / (R - r0)), 1.35)) * PI) / 180;
  for (let k = 0; k < 4; k++) {
    const w = k * HP,
      c = cos(w),
      s = sin(w),
      dx = k % 2 ? 0.26 : -0.14,
      P = (r, q, x = 0) => [dx + x + q * Math.tan(hoek(Math.max(r, r0))), r * c - q * s, r * s + q * c];
    b.part = 0;
    b.col([0.03, 0.075, 0.055]).mat(0.45, 0.1);
    for (let i = 0; i < 6; i++) {
      const u = i / 6,
        v = (i + 1) / 6,
        d = 0.36 - (0.2 * (u + v)) / 2;
      balk(b, dx, R * u * c, R * u * s, dx, R * v * c, R * v * s, d, d);
    }
    b.col([0.19, 0.14, 0.09]).mat(0.8);
    for (let i = 0; i <= 26; i++) {
      const r = r0 + ((R - r0) * i) / 26;
      b.bar(...P(r, 0.32), ...P(r, -B), 0.024, 4);
    }
    for (const q of [0.32, -0.7, -1.35, -B])
      for (let i = 0; i < 12; i++)
        b.bar(...P(r0 + ((R - r0) * i) / 12, q), ...P(r0 + ((R - r0) * (i + 1)) / 12, q), 0.02, 4);
    b.part = PLANK;
    b.col([0.03, 0.075, 0.055]).mat(0.5);
    const A = [],
      C = [];
    for (let i = 0; i <= 12; i++) {
      const r = r0 + ((R - r0) * i) / 12;
      A.push(P(r, 0.1, 0.1));
      C.push(P(r, 0.5, 0.02));
    }
    b.at().grid([A, C], false).grid([A, C], true);
    b.part = DOEK;
    b.col([0.3, 0.062, 0.032]).mat(0.9);
    const M = [],
      n = 26;
    for (let i = 0; i <= n; i++) {
      const r = r0 + 0.15 + ((R - 0.3 - r0) * i) / n,
        rij = [];
      for (let j = 0; j <= 8; j++) {
        const q = -0.03 - ((B - 0.06) * j) / 8;
        rij.push(P(r, q, 0.05 - sin((j / 8) * PI) * 0.03));
      }
      M.push(rij);
    }
    b.at()
      .grid(M, true)
      .grid(
        M.map(q => q.map(p => [p[0] - 0.012, p[1], p[2]])),
        false
      );
  }
  b.part = 0;
  return b.build();
}

// ---- de stadspoorten, in wereldmaten: een muur met een lage punt, een pijler of een rond torentje met een leeuw
const MUREN = []; // [x0, z0, x1, z1, y, hoogte] om tegenaan te lopen
function muur(b, x0, z0, x1, z1, y, h, dik, { punten = 1, nis = 0 } = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0),
    a = Math.atan2(-(z1 - z0), x1 - x0),
    mx = (x0 + x1) / 2,
    mz = (z0 + z1) / 2,
    s = new T.Shape();
  s.moveTo(-L / 2, -1);
  s.lineTo(L / 2, -1);
  s.lineTo(L / 2, h);
  for (let k = punten - 1; k >= 0; k--) {
    const m = -L / 2 + (L * (k + 0.5)) / punten,
      w = Math.min(1.5, L / punten / 2 - 0.1);
    s.lineTo(m + w, h);
    s.lineTo(m, h + 0.62);
    s.lineTo(m - w, h);
  }
  s.lineTo(-L / 2, h);
  b.part = STEEN;
  b.col([0.25, 0.115, 0.078]).mat(0.94);
  const g = new T.ExtrudeGeometry(s, { depth: dik, bevelEnabled: false });
  g.translate(0, 0, -dik / 2);
  b.at(mx, y, mz, 0, a, 0).add(g);
  b.part = 0;
  b.col([0.33, 0.31, 0.27]).mat(0.9);
  const P = (u, v, e = 0) => [mx + cos(a) * u + sin(a) * e, y + v, mz - sin(a) * u + cos(a) * e];
  for (let k = 0; k < punten; k++) {
    const m = -L / 2 + (L * (k + 0.5)) / punten,
      w = Math.min(1.5, L / punten / 2 - 0.1),
      q = [
        [-L / 2 + (L * k) / punten, h],
        [m - w, h],
        [m, h + 0.62],
        [m + w, h],
        [-L / 2 + (L * (k + 1)) / punten, h],
      ];
    for (let i = 0; i < 4; i++)
      if (Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]) > 0.05)
        balk(b, ...P(q[i][0], q[i][1] + 0.04), ...P(q[i + 1][0], q[i + 1][1] + 0.04), dik + 0.24, 0.16);
    if (nis)
      for (const e of [-1, 1]) {
        b.col([0.13, 0.062, 0.045])
          .at(...P(m, h * 0.52, e * (dik / 2 + 0.01)), 0, a, 0)
          .box(1.0, 1.15, 0.04);
        b.col([0.33, 0.31, 0.27])
          .at(...P(m, h * 0.52 - 0.66, e * (dik / 2 + 0.06)), 0, a, 0)
          .box(1.3, 0.12, 0.16);
      }
  }
  MUREN.push([x0, z0, x1, z1, y, h]);
}
function leeuw(b, x, y, z, a) {
  const P = (u, v, e = 0) => [x + cos(a) * u + sin(a) * e, y + v, z - sin(a) * u + cos(a) * e];
  b.part = 0;
  b.col([0.35, 0.33, 0.29]).mat(0.9);
  b.at(...P(-0.04, 0.24), 0, a, -0.35).cap(0.13, 0.3, 4, 8);
  b.at(...P(0.1, 0.52)).sph(0.17, 9, 7);
  b.at(...P(0.21, 0.55)).sph(0.105, 8, 6);
  for (const e of [-0.09, 0.09]) {
    b.at(...P(0.16, 0.12, e), 0, 0, 0).cap(0.045, 0.24, 3, 6);
    b.at(...P(0.1, 0.69, e)).sph(0.045, 5, 4);
  }
  b.bar(...P(-0.2, 0.08), ...P(-0.3, 0.42), 0.03, 5);
}
function poorten() {
  const b = new GB();
  // IJsselpoort: twee ronde torentjes met een leeuw, aan weerszijden van de brug
  for (const [x, z, a, W] of [
    [289.6, -78.7, 0.8, [288.9, -78.4, 284.3, -73.9]],
    [293.3, -74.4, 0.8, [292.4, -74.2, 288.4, -69.4]],
  ]) {
    b.part = STEEN;
    b.col([0.25, 0.115, 0.078])
      .mat(0.94)
      .at(x, 3.2 + 1.7, z)
      .cyl(0.95, 1.0, 5.6, 18);
    b.part = 0;
    b.col([0.33, 0.31, 0.27]).mat(0.9).at(x, 7.75, z).cyl(1.12, 1.05, 0.2, 18);
    b.part = LEI;
    b.col([0.3, 0.3, 0.28]).mat(0.7).at(x, 9.0, z).cyl(0.16, 1.1, 2.4, 18);
    b.part = 0;
    b.at(x, 10.28, z).cyl(0.24, 0.2, 0.16, 10);
    leeuw(b, x, 10.3, z, a + PI);
    muur(b, ...W, 3.3, 3.1, 0.45, { punten: 2, nis: 1 });
    for (let k = 0; k < 6; k++) {
      const e = (k * PI) / 3;
      MUREN.push([x + cos(e), z + sin(e), x + cos(e + PI / 3), z + sin(e + PI / 3), 2, 5.5]);
    }
  }
  // Benschopperpoort: twee vrijstaande muren met een zware pijler met krullen aan de kant van de gracht
  for (const W of [
    [-115.7, 199.0, -110.3, 194.2],
    [-110.6, 203.3, -106.0, 198.0],
  ]) {
    muur(b, ...W, 2.05, 2.7, 0.7, { nis: 1 });
    const [x, z, x1, z1] = W,
      a = Math.atan2(-(z1 - z), x1 - x);
    b.part = STEEN;
    b.col([0.25, 0.115, 0.078]).at(x, 3.2, z, 0, a, 0).box(1.15, 4.4, 1.15);
    b.part = 0;
    b.col([0.33, 0.31, 0.27]).mat(0.9).at(x, 2.3, z, 0, a, 0).box(1.35, 0.7, 1.35);
    b.at(x, 5.35, z, 0, a, 0).box(1.35, 0.16, 1.35);
    b.at(x, 5.55, z, 0, a, 0).box(1.55, 0.2, 1.55);
    b.at(x, 5.95, z, 0, a, 0).box(0.75, 0.6, 0.9);
    for (const s of [-1, 1])
      b.at(x + cos(a) * s * 0.48, 5.88, z - sin(a) * s * 0.48, HP, a, 0).cyl(0.24, 0.24, 0.9, 14);
  }
  // Poort Doelenstraat: twee taps toelopende pijlers met een steen erin
  for (const [x, z] of [
    [138.9, 179.2],
    [147.6, 171.0],
  ]) {
    const a = -0.86;
    b.part = STEEN;
    b.col([0.17, 0.1, 0.072]).mat(0.95);
    b.at(x, 3.1, z, 0, a, 0).box(1.35, 4.2, 0.75);
    b.at(x, 5.35, z, 0, a, 0).box(0.95, 0.5, 0.75);
    b.at(x + cos(a) * 0.85, 2.4, z - sin(a) * 0.85, 0, a, -0.5).box(0.9, 2.3, 0.7);
    b.part = 0;
    b.col([0.33, 0.31, 0.27]).at(x, 5.65, z, 0, a, 0).box(1.05, 0.14, 0.85);
    for (const s of [-1, 1]) {
      const n = a + HP;
      b.col([0.36, 0.33, 0.27])
        .at(x + cos(n) * s * 0.39, 4.1, z - sin(n) * s * 0.39, 0, a, 0)
        .box(0.75, 0.95, 0.05);
      b.col([0.13, 0.06, 0.05])
        .at(x + cos(n) * s * 0.42, 4.1, z - sin(n) * s * 0.42, 0, a, PI / 4)
        .box(0.42, 0.42, 0.03);
    }
    MUREN.push([x - 0.6, z - 0.4, x + 0.6, z + 0.4, 1.5, 4]);
  }
  return b.build();
}

/** De Apenluiders: volgens het verhaal luidde de stad de doodsklok voor een aap. Een eigen, vrije versie: een aapje dat aan de klok hangt */
function aap(b, x, y, z, a) {
  const P = (u, v, e = 0) => [x + cos(a) * u + sin(a) * e, y + v, z - sin(a) * u + cos(a) * e];
  b.part = 0;
  b.col([0.3, 0.29, 0.27])
    .mat(0.9)
    .at(x, y - 0.3, z)
    .cyl(0.75, 0.85, 1.0, 12);
  b.col([0.085, 0.105, 0.08]).mat(0.42, 0.7);
  for (const e of [-0.8, 0.8]) b.bar(...P(0, 0.1, e), ...P(0, 2.5, e * 0.8), 0.055, 6);
  b.bar(...P(0, 2.5, -0.7), ...P(0, 2.5, 0.7), 0.06, 6);
  {
    const L = [
      [0.05, 2.42],
      [0.2, 2.36],
      [0.26, 2.15],
      [0.31, 1.9],
      [0.42, 1.78],
    ].map(([r, v]) => {
      const o = [];
      for (let k = 0; k <= 18; k++) {
        const q = (k / 18) * 2 * PI;
        o.push([P(0, v)[0] + cos(q) * r, y + v, P(0, v)[2] + sin(q) * r]);
      }
      return o;
    });
    b.at().grid(L, false).grid(L, true);
  }
  b.at(...P(0, 1.72)).sph(0.08, 8, 6);
  b.bar(...P(0, 1.72), ...P(0.12, 0.95), 0.018, 5);
  b.at(...P(0.16, 0.82), 0, a, 0.2).cap(0.15, 0.22, 4, 10);
  b.at(...P(0.2, 1.17)).sph(0.15, 10, 8);
  b.at(...P(0.31, 1.13)).sph(0.085, 8, 6);
  for (const e of [-1, 1]) {
    b.at(...P(0.2, 1.19, e * 0.16)).sph(0.055, 6, 5);
    b.bar(...P(0.16, 0.98, e * 0.13), ...P(0.13, 1.42, e * 0.06), 0.04, 6);
    b.bar(...P(0.18, 0.66, e * 0.09), ...P(0.34, 0.5, e * 0.16), 0.05, 6).bar(
      ...P(0.34, 0.5, e * 0.16),
      ...P(0.22, 0.28, e * 0.12),
      0.045,
      6
    );
  }
  b.bar(...P(0.02, 0.66), ...P(-0.22, 0.5), 0.03, 5).bar(...P(-0.22, 0.5), ...P(-0.3, 0.8), 0.026, 5);
}
export const AAP = { x: -158.3, z: 310.1, y: 0.55, a: PI };

const SCH = /* glsl */ `varying vec3 vRM,vL,vLN; varying float vP;`;
let mt;
const mat = () =>
  (mt ||= patch(new T.MeshStandardMaterial({ vertexColors: true }), {
    key: 'oudwerk',
    vHead: 'attribute vec3 aRM; attribute float aP; varying vec3 vRM,vL,vLN; varying float vP;',
    vBegin: 'vRM=aRM; vP=aP; vL=position; vLN=normal;',
    fHead: SCH,
    // baksteen, speklagen, lei, pleister, planken en zeildoek per hoekpunt; van ver vloeit het patroon weg zodat het niet flikkert
    fColor: /* glsl */ `if(vP>.5){ vec3 ln=normalize(vLN); vec3 lt=normalize(vec3(ln.z+1e-5,0.,-ln.x)); vec2 lp=vec2(dot(vL,lt),vL.y); float af=smoothstep(55.,12.,length(vW-cameraPosition)),vlek=fbm(lp*.45+vL.xz*.2);
 if(vP<2.5){ vec2 q=lp/vec2(.23,.072); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q); float v=smoothstep(0.,.07,f.x)*smoothstep(0.,.18,f.y); vec3 st=diffuseColor.rgb; if(vP>1.5){ float bd=smoothstep(.0,.02,fract(vL.y/1.18)-.80); st=mix(st,vec3(.36,.31,.225),bd); } st*=mix(1.,.66+.68*h21(floor(q)),.35+.65*af)*(.78+.44*vlek); diffuseColor.rgb=mix(st*.93,mix(vec3(.27,.25,.22),st,v),af); }
 else if(vP<3.5){ float r=vL.y/.21,f=fract(r); diffuseColor.rgb*=mix(1.,(.76+.48*h21(vec2(floor(r),floor(lp.x/.24+.5*mod(floor(r),2.)))))*mix(.5,1.,smoothstep(0.,.16,f)),af)*(.85+.3*vlek); }
 else if(vP<4.5)diffuseColor.rgb*=.74+.52*fbm(vec2(lp.x*.9,lp.y*.35))+.10*(vn(lp*14.)-.5)*af;
 else if(vP<5.5){ float f=fract(lp.x/.16); diffuseColor.rgb*=(.8+.4*h11(floor(lp.x/.16)+3.7))*mix(1.,smoothstep(0.,.08,f)*.5+.5,af); }
 else diffuseColor.rgb*=.8+.45*fbm(lp*1.3+vL.zx*.4); }
 else diffuseColor.rgb*=.88+.24*fbm(vL.xz*1.7+vL.y*1.3);`,
    fRough: 'roughnessFactor=mix(vRM.x,vRM.x*.6,uWet);',
    fEmis: 'metalnessFactor=vRM.y; totalEmissiveRadiance+=diffuseColor.rgb*lampLight(vW,.8);',
  }));

let W = null;
export const draaiMolen = dt => {
  if (W) W.rotation.x += dt * (0.28 + 0.7 * U.uWind.value);
};
export function bouwOud(scene) {
  const m = mat(),
    zet = (geo, naam, o = scene) => {
      const q = new T.Mesh(geo, m);
      q.name = naam;
      q.castShadow = q.receiveShadow = true;
      inVerte(inSpiegel(q));
      o.add(q);
      return q;
    },
    neer = (geo, naam) => {
      const [x, z, y, h] = PLEK[naam],
        q = zet(geo, naam);
      q.position.set(x, y, z);
      q.rotation.y = h;
      q.updateMatrix();
      q.matrixAutoUpdate = false;
      return q;
    };
  neer(kerktoren(), 'kerk');
  neer(basiliek(), 'basiliek');
  neer(kasteel(), 'kasteel');
  neer(molenLijf(), 'molen');
  {
    const [x, z, y] = PLEK.molen,
      k = new T.Group(),
      a = new T.Group();
    k.position.set(x, y, z);
    k.rotation.y = -2.36;
    k.name = 'molenkap';
    zet(molenKap(), 'kap', k);
    a.position.set(4.35, AS, 0);
    a.rotation.z = 0.16;
    k.add(a);
    W = zet(wieken(), 'wieken', a);
    W.rotation.x = 0.5;
    scene.add(k);
  }
  const b = new GB();
  zet(poorten(), 'poorten').matrixAutoUpdate = false;
  aap(b, AAP.x, AAP.y, AAP.z, AAP.a);
  zet(b.build(), 'apenluiders').matrixAutoUpdate = false;
  // waar je tegenaan loopt, per tegel van 250 m
  const los = new Map(),
    bij = q => {
      const k = tk(Math.floor((q[0] + q[2]) / 500), Math.floor(-(q[1] + q[3]) / 500)),
        L = los.get(k);
      L ? L.push(q) : los.set(k, [q]);
    },
    blok = ([x, z, y, h], r, n, top) => {
      const P = k => {
        const a = (k / n) * 2 * PI + PI / n - h;
        return [x + cos(a) * r, z + sin(a) * r];
      };
      for (let k = 0; k < n; k++) bij([...P(k), ...P(k + 1), y - 1, y + top]);
    };
  blok(PLEK.kerk, 7.3, 4, 21.5);
  blok(PLEK.basiliek, 8.6, 4, 38);
  blok(PLEK.kasteel, 6.2, 4, 14);
  blok(PLEK.molen, 4.65, 12, 19);
  for (const [x0, z0, x1, z1, y, h] of MUREN) bij([x0, z0, x1, z1, y - 1, y + h]);
  opTegel.push(t => {
    for (const q of los.get(t.k) || []) addSeg(q, t.k);
  });
}
/** voor de proefpagina */ export const vormen = { kerktoren, basiliek, kasteel, molenLijf, molenKap, wieken, poorten };
