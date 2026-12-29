// De Gerbrandytoren op zijn eigen plek: betonnen schacht van 100 m, daarboven de getuide stalen mast tot 367 m. In december branden de lampen aan de tuien.
// Zelfde maten als het baken dat je vanuit Nieuwegein ziet (steden/nieuwegein/bakens.js); hier kun je eronder staan, dus met deur, hek en gebouwtje.
import * as T from 'three';
import { G, addSeg, tk } from '../../engine/kern/core.js';
import { opTegel } from '../../engine/wereld/world.js';
import { GB, propMat } from '../../engine/bouw/geo.js';
import { inSpiegel, inVerte } from '../../engine/beeld/spiegel.js';
import { season, kwads } from '../../engine/beeld/sky.js';
const PI = Math.PI,
  { cos, sin } = Math;
export const TOREN = { x: 732.8, z: 1112, y: 1.0 };
const X = TOREN.x,
  Z = TOREN.z,
  Y0 = TOREN.y,
  TUI = [155, 226, 297, 350],
  RICHT = [2.65, 0.56, 4.75],
  ANKER = 208; // tuien op vier hoogten naar drie kanten
function toren() {
  const b = new GB(),
    y0 = Y0,
    ring = (r, y, h = 1.1) => {
      b.col([0.55, 0.56, 0.55]).mat(0.5, 0.4);
      for (const t of [0.45, h]) b.at(X, y + t, Z, PI / 2).add(new T.TorusGeometry(r, 0.035, 4, 48));
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * 2 * PI;
        b.bar(X + cos(a) * r, y, Z + sin(a) * r, X + cos(a) * r, y + h, Z + sin(a) * r, 0.03, 4);
      }
    },
    vloer = (r, y, d = 0.7) => {
      b.col([0.4, 0.41, 0.4])
        .mat(0.9)
        .at(X, y, Z)
        .cyl(r, r * 0.97, d, 48);
      ring(r - 0.15, y + d / 2);
    };
  b.col([0.6, 0.62, 0.6])
    .mat(0.85)
    .at(X, y0 + 37, Z)
    .cyl(5.0, 5.25, 80, 48, true);
  for (let k = 0; k < 20; k++)
    for (const e of [0.4, 0.4 + PI / 2, 0.4 + PI, 0.4 + 1.5 * PI])
      b.col([0.1, 0.12, 0.14])
        .mat(0.2, 0.1)
        .at(X + cos(e) * 5.06, y0 + 6 + k * 3.5, Z - sin(e) * 5.06, 0, e, 0)
        .box(0.24, 1.5, 0.7);
  b.col([0.6, 0.62, 0.6]).mat(0.85);
  for (let k = 0; k < 16; k++) {
    const e = (k / 16) * 2 * PI;
    b.at(X + cos(e) * 5.1, y0 + 37.5, Z - sin(e) * 5.1, 0, e, 0).box(0.22, 78, 0.35);
  }
  {
    const e = 1.2;
    b.col([0.42, 0.43, 0.42])
      .mat(0.9)
      .at(X + cos(e) * 5.3, y0 + 1.5, Z - sin(e) * 5.3, 0, e, 0)
      .box(0.5, 3.2, 2.2);
    b.col([0.1, 0.15, 0.2])
      .mat(0.5, 0.3)
      .at(X + cos(e) * 5.57, y0 + 1.2, Z - sin(e) * 5.57, 0, e, 0)
      .box(0.06, 2.3, 1.5);
    b.col([0.46, 0.45, 0.43])
      .mat(0.9)
      .at(X, y0 - 0.1, Z)
      .cyl(7.4, 7.6, 0.5, 48);
  }
  vloer(9.2, y0 + 73);
  b.col([0.2, 0.21, 0.22])
    .mat(0.6)
    .at(X, y0 + 76.3, Z)
    .cyl(6.6, 6.6, 6, 40);
  vloer(9.4, y0 + 79.6);
  b.col([0.24, 0.25, 0.25])
    .at(X, y0 + 83, Z)
    .cyl(6.2, 6.2, 6, 40);
  vloer(9.0, y0 + 86.2);
  b.col([0.55, 0.57, 0.55])
    .mat(0.85)
    .at(X, y0 + 90.5, Z)
    .cyl(4.6, 5.4, 8.2, 40);
  vloer(6.4, y0 + 94.6);
  b.col([0.55, 0.57, 0.55])
    .at(X, y0 + 98, Z)
    .cyl(2.2, 3.6, 6.2, 32);
  b.col([0.72, 0.73, 0.72]).mat(0.5);
  for (const [h, r, n] of [
    [75.6, 8.6, 7],
    [82, 8.7, 8],
    [88.4, 8.3, 6],
  ])
    for (let k = 0; k < n; k++) {
      const e = (k / n) * 2 * PI + h;
      b.at(X + cos(e) * r, y0 + h, Z - sin(e) * r, 0, e, PI / 2).cyl(0.35 + (0.5 * ((k * 7) % 3)) / 3, 0.95, 0.6, 18);
    }
  b.col([0.66, 0.69, 0.7])
    .mat(0.45, 0.15)
    .at(X, y0 + 224, Z)
    .cyl(1.0, 1.0, 246, 20, true);
  b.at(X, y0 + 357, Z).cyl(0.42, 0.55, 20, 14);
  for (let h = 119; h < 346; h += 35.5) {
    b.col([0.45, 0.46, 0.46])
      .mat(0.6, 0.3)
      .at(X, y0 + h, Z)
      .cyl(2.0, 2.0, 0.16, 24);
    ring(1.95, y0 + h + 0.1);
  }
  b.col([0.32, 0.33, 0.34]).mat(0.6, 0.4);
  for (const e of [0, 1.2, 2.6, 3.9, 5.1])
    for (let h = 304; h < 340; h += 5) b.at(X + cos(e) * 1.35, y0 + h, Z - sin(e) * 1.35, 0, e, 0).box(0.5, 3.6, 0.5);
  for (const e of RICHT)
    b.col([0.5, 0.5, 0.48])
      .mat(0.9)
      .at(X + cos(e) * ANKER, y0 + 1, Z - sin(e) * ANKER, 0, e, 0)
      .rbox(9, 3.4, 5.5, 0.3);
  return b.build();
}
/** hoe hoog een tui hangt op deel t van de mast naar het anker */ const punt = (h, e, t) => [
  X + cos(e) * (1 + (ANKER - 1) * t),
  Y0 + h + (2.5 - h) * t - (5.5 * 4 * t * (1 - t) * h) / 350,
  Z - sin(e) * (1 + (ANKER - 1) * t),
];

let rood = null,
  kerst = null;
export function bouwZender(scene) {
  const o = new T.Mesh(toren(), propMat());
  o.name = 'gerbrandytoren';
  o.castShadow = o.receiveShadow = true;
  o.matrixAutoUpdate = false;
  scene.add(inVerte(inSpiegel(o)));
  const lijn = [],
    K = [],
    R = [];
  for (const e of RICHT)
    for (const h of TUI) {
      let v = punt(h, e, 0);
      for (let k = 1; k <= 24; k++) {
        const q = punt(h, e, k / 24);
        lijn.push(...v, ...q);
        v = q;
      }
      for (let k = 1; k < 15; k++) K.push(...punt(h, e, k / 15.5), 0.9);
    }
  for (let k = 0; k < 7; k++) K.push(X, Y0 + 350 + k * 2.4, Z, 1.2);
  // een draad is dunner dan een beeldpunt: hoe verder weg, hoe doorzichtiger
  const lg = new T.BufferGeometry();
  lg.setAttribute('position', new T.Float32BufferAttribute(lijn, 3));
  const ln = new T.LineSegments(
    lg,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying float a; void main(){ vec4 m=viewMatrix*vec4(position,1.); a=clamp(.075/(max(1.,-m.z)*.0012),0.,.85); gl_Position=projectionMatrix*m; }',
      fragmentShader: 'varying float a; void main(){ gl_FragColor=vec4(vec3(.035,.04,.045),a); }',
    })
  );
  ln.renderOrder = 2;
  ln.matrixAutoUpdate = false;
  ln.frustumCulled = false;
  scene.add(ln);
  for (const h of [100, 155, 226, 297, 367])
    for (const e of h === 367 ? [0] : [0, 2.1, 4.2]) R.push(X + cos(e) * 2, Y0 + h, Z + sin(e) * 2, 1.7);
  const lamp = (A, kl) => {
    const o = kwads(new Float32Array(A), 4, {
      blending: T.AdditiveBlending,
      uniforms: { sterk: { value: 0 } },
      vertexShader:
        'attribute vec4 aP; varying vec2 q; varying float ver; void main(){ q=position.xy; vec4 m=viewMatrix*vec4(aP.xyz,1.); float d=max(1.,-m.z); float s=max(aP.w,d*.0034); ver=aP.w/s; m.xy+=position.xy*s; gl_Position=projectionMatrix*m; }',
      fragmentShader: `uniform float sterk; varying vec2 q; varying float ver; void main(){ float d=length(q); float e=max(0.,1.-d); float a=(e*e*e*.5+exp(-d*d*22.)*1.6)*sterk*(.35+.65*ver); gl_FragColor=vec4(vec3(${kl})*a,1.); }`,
    });
    o.renderOrder = 5;
    o.visible = false;
    scene.add(o);
    return o;
  };
  rood = lamp(R, '1.,.06,.03');
  kerst = lamp(K, '1.,.74,.42');
  const k = tk(Math.floor(X / 250), Math.floor(-Z / 250));
  opTegel.push(t => {
    if (t.k === k)
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6,
          c = a + PI / 6;
        addSeg([X + cos(a) * 5.4, Z + sin(a) * 5.4, X + cos(c) * 5.4, Z + sin(c) * 5.4, Y0 - 2, Y0 + 78], k);
      }
    for (const e of RICHT) {
      const x = X + cos(e) * ANKER,
        z = Z - sin(e) * ANKER;
      if (t.k === tk(Math.floor(x / 250), Math.floor(-z / 250)))
        for (let i = 0; i < 6; i++) {
          const a = (i * PI) / 3,
            c = a + PI / 3;
          addSeg([x + cos(a) * 3.6, z + sin(a) * 3.6, x + cos(c) * 3.6, z + sin(c) * 3.6, Y0 - 2, Y0 + 2.7], t.k);
        }
    }
  });
}
/** elk beeld: 's nachts de rode lampen, in december de kerstlampen */
export function stapZender() {
  const n = G.night || 0;
  if (rood) {
    rood.material.uniforms.sterk.value = n * 3.2;
    rood.visible = n > 0.02;
  }
  if (kerst) {
    const s = season.kerst ? n : 0;
    kerst.material.uniforms.sterk.value = s * 4.2;
    kerst.visible = s > 0.02;
  }
}
