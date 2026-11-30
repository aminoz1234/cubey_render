// The table set: ten cans slam down, pop open, sugar flies into a heap, the days repeat
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {MeshReflectorMaterial} from '@react-three/drei';
import {Can, Fizz, Bokeh, Backdrop, getGeo, mats, rnd, cl, eo, ei, mix, CAN_R} from './kit';

export const N_CANS = 10;
// a stacked pyramid: 4-3-2-1 from the bottom
const ROWS = [4, 3, 2, 1];
export const PYR_Z = -0.8;
export const canPos = (k: number): [number, number, number] => {
  let r = 0, i = k; while (i >= ROWS[r]) { i -= ROWS[r]; r++; }
  return [(i - (ROWS[r] - 1) / 2) * 0.675, r * 1.224, PYR_Z];
};
export const HEAP: [number, number, number] = [0, 0, 1.0];

// heap: sand-pile settling on a height grid
const N_CUBES = 98; // 390 g at ~4 g per cube
const CUBE = 0.17;
const heap = (() => {
  const GR = 80, cell = 0.045, H = new Float32Array(GR * GR);
  const hAt = (x: number, z: number) => (x >= 0 && x < GR && z >= 0 && z < GR ? H[x * GR + z] : 0);
  const out: {p: number[]; r: number[]}[] = [];
  for (let i = 0; i < N_CUBES; i++) {
    const a = rnd(i * 3.3) * Math.PI * 2, rr = Math.pow(rnd(i * 7.7), 1.5) * 0.18;
    let gx = Math.round(Math.cos(a) * rr / cell + GR / 2), gz = Math.round(Math.sin(a) * rr / cell + GR / 2);
    const foot = (x: number, z: number) => { let t = 0; for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) t = Math.max(t, hAt(x + dx, z + dz)); return t; };
    // roll downhill while a neighbour spot is clearly lower
    for (let it = 0; it < 80; it++) {
      const h0 = foot(gx, gz); let best = [gx, gz], bh = h0;
      for (let d = 0; d < 8; d++) { const ang = d * Math.PI / 4 + rnd(i + it) * 0.4; const nx = gx + Math.round(Math.cos(ang) * 5), nz = gz + Math.round(Math.sin(ang) * 5); const nh = foot(nx, nz); if (nh < bh - CUBE * 0.6) { bh = nh; best = [nx, nz]; } }
      if (best[0] === gx && best[1] === gz) break; gx = best[0]; gz = best[1];
    }
    const top = foot(gx, gz);
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const id = (gx + dx) * GR + gz + dz; H[id] = Math.max(H[id], top + CUBE * ((dx * dx + dz * dz) > 4 ? 0.7 : 0.92)); }
    const x = (gx - GR / 2) * cell, z = (gz - GR / 2) * cell;
    out.push({p: [HEAP[0] + x, top + CUBE * 0.48, HEAP[2] + z], r: [(rnd(i) - 0.5) * 0.5, rnd(i + 1) * 6.28, (rnd(i + 2) - 0.5) * 0.5]});
  }
  return out;
})();

// cubes leave the cans from t0 over dur seconds; built=1 shows the finished heap
const Cubes: React.FC<{t: number; t0: number; dur: number; built?: boolean}> = ({t, t0, dur, built}) => {
  const g = getGeo(), m = mats();
  const im = useMemo(() => { const x = new THREE.InstancedMesh(g.cube, m.cube, N_CUBES); x.castShadow = true; x.receiveShadow = true; return x; }, []);
  const o = new THREE.Object3D(), e = new THREE.Euler();
  heap.forEach((c, i) => {
    const st = t0 + (i / N_CUBES) * dur * 0.82 + rnd(i * 5) * 0.08, fl = 0.5;
    const u = built ? 1 : (t - st) / fl;
    if (u <= 0) { o.scale.setScalar(0); } else {
      const k = Math.min(1, u); const from = [c.p[0] + (rnd(i * 9) - 0.5) * 1.6, 5.5 + rnd(i * 4) * 1.5, c.p[2] + (rnd(i * 6) - 0.5) * 1.2];
      const pk = 0;
      const x = mix(from[0], c.p[0], eo(k)), z = mix(from[2], c.p[2], eo(k)), y = mix(from[1], c.p[1], ei(k)) + pk;
      const land = u > 1 ? Math.max(0, Math.sin(Math.min(1, (u - 1) * 3) * Math.PI) * 0.03 * (1 - Math.min(1, (u - 1)))) : 0;
      o.position.set(x, y + land, z);
      const spin = (1 - eo(k)) * 9;
      e.set(c.r[0] + spin * (rnd(i) - 0.5), c.r[1] + spin, c.r[2] + spin * (rnd(i + 4) - 0.5)); o.rotation.copy(e);
      o.scale.setScalar(CUBE);
    }
    o.updateMatrix(); im.setMatrixAt(i, o.matrix);
  });
  im.instanceMatrix.needsUpdate = true;
  return <primitive object={im} />;
};

export const Floor: React.FC<{c?: string; mirror?: number}> = ({c = '#0b0809', mirror = 0.6}) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={[60, 60]} />
    <MeshReflectorMaterial blur={[400, 120]} resolution={1024} mixBlur={1} mixStrength={2.2 * mirror} roughness={0.85} depthScale={1.1} minDepthThreshold={0.4} maxDepthThreshold={1.4} color={c} metalness={0.55} mirror={mirror} />
  </mesh>
);

// warm night kitchen-table light; 'mood' 0..1 shifts to cold red danger light
export const TableLights: React.FC<{mood?: number; day?: number}> = ({mood = 0, day = 0}) => {
  const key = new THREE.Color('#fff1e2').lerp(new THREE.Color('#ff6a5a'), mood);
  const fl = new THREE.Color('#ff9a7a').lerp(new THREE.Color('#9e1530'), mood), wl = new THREE.Color('#f86a5c').lerp(new THREE.Color('#6a0a22'), mood), tp = new THREE.Color('#d9445a').lerp(new THREE.Color('#4a0618'), mood);
  return <>
    <Backdrop floor={'#' + fl.getHexString()} wall={'#' + wl.getHexString()} top={'#' + tp.getHexString()} wallZ={-11} R={5} />
    <hemisphereLight args={['#fff4ea', '#ff9a80', 0.35 - mood * 0.2 + day * 0.35]} />
    <spotLight position={[-3.2, 7.5, 5.4]} angle={0.5} penumbra={1} intensity={(150 - mood * 60) * (1 + day * 0.6)} color={key} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} shadow-radius={6} />
    <directionalLight position={[4, 3, -3]} intensity={1.0 + mood} color={mood > 0.5 ? '#ff3a4a' : '#ffd0a8'} />
    <directionalLight position={[-4, 2.5, -2]} intensity={0.8 * (1 - mood)} color="#a8d8ff" />
  </>;
};

export type TableProps = {t: number; slam0?: number; open0?: number; pour0?: number; pourDur?: number; built?: boolean; mood?: number; copies?: number; day?: number; bokeh?: number; only?: number; fallen?: number; openK?: number};
export const TableSet: React.FC<TableProps> = ({t, slam0 = -99, open0 = -99, pour0 = 99, pourDur = 2, built = false, mood = 0, copies = 0, day = 0, bokeh = 1, only = -1, fallen = -1, openK = -1}) => {
  const cans = Array.from({length: N_CANS}, (_, k) => k).filter((k) => only < 0 || k === only);
  return <>
    <TableLights mood={mood} day={day} />
    {cans.map((k) => {
      const p = canPos(k);
      // slam: falls in with gravity, tiny squash
      const st = slam0 + k * 0.105; const u = (t - st) / 0.28;
      const y = p[1] + (u < 1 ? (u < 0 ? 5 : 5 * (1 - ei(u))) : 0);
      const sq = u >= 1 && u < 1.6 ? 1 - Math.sin((u - 1) / 0.6 * Math.PI) * 0.06 : 1;
      const ot = openK < 0 || openK === k ? t - open0 : -9;
      // the one that falls over in the dark
      let tilt: number[] = [0, 0]; let pp = [p[0], y, p[2]];
      if (k === fallen) { const u2 = cl((t - 0.35) / 0.55); const f = ei(u2); const w = Math.sin(cl((t - 0.1) / 0.25) * Math.PI) * 0.06 * (1 - u2); tilt = [0, -w - f * Math.PI * 0.5]; pp = [p[0] + eo(u2) * 0.9, mix(p[1], 0, f) + Math.sin(u2 * Math.PI) * 0.5, p[2] + eo(u2) * 0.9]; }
      if (u < -0.05 && !built) return null;
      return <group key={k}>
        <group position={pp as any} scale={[1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)]}>
          <Can rot={0.25 + rnd(k) * 0.5} tilt={tilt} open={cl(ot / 0.35)} seed={k + 1} />
        </group>
        {ot > 0.15 && ot < 1.6 && <Fizz p={[p[0], p[1], p[2]]} t={ot - 0.15} seed={k + 3} n={140} />}
              </group>;
    })}
    {(pour0 < 90 || built) && <Cubes t={t} t0={pour0} dur={pourDur} built={built} />}
    {copies > 0 && <Copies n={copies} />}
  </>;
};

// a soft dust ring where a can lands
const Ring: React.FC<{p: number[]; t: number}> = ({p, t}) => (
  <mesh position={p as any} rotation={[-Math.PI / 2, 0, 0]}>
    <ringGeometry args={[0.3 + t * 2.2, 0.36 + t * 2.6, 48]} />
    <meshBasicMaterial color="#ffd9b0" transparent opacity={0.35 * (1 - t / 0.35)} depthWrite={false} />
  </mesh>
);

// more days: cheap copies of the whole set fading into the dark
const Copies: React.FC<{n: number}> = ({n}) => {
  const g = getGeo(), m = mats();
  const {cans, cubes, ends} = useMemo(() => {
    const D = 6;
    const cans = new THREE.InstancedMesh(new THREE.CylinderGeometry(CAN_R, CAN_R, 1.21, 32).translate(0, 0.605, 0), m.body, D * N_CANS);
    const cubes = new THREE.InstancedMesh(g.cube, m.cube, D * N_CUBES);
    const ends = new THREE.InstancedMesh(new THREE.CylinderGeometry(CAN_R * 0.86, CAN_R, 0.12, 32).translate(0, 1.21, 0), m.alu, D * N_CANS);
    const o = new THREE.Object3D();
    for (let d = 0; d < D; d++) {
      const ox = (d % 2 ? 1 : -1) * (Math.floor(d / 2) + 1) * 4.2, oz = -(Math.floor(d / 2) * 3.4 + 2.4);
      for (let k = 0; k < N_CANS; k++) { const p = canPos(k); o.position.set(p[0] + ox, p[1], p[2] + oz); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); cans.setMatrixAt(d * N_CANS + k, o.matrix); ends.setMatrixAt(d * N_CANS + k, o.matrix); }
      heap.forEach((c, i) => { o.position.set(c.p[0] + ox, c.p[1], c.p[2] + oz); o.rotation.set(c.r[0], c.r[1], c.r[2]); o.scale.setScalar(CUBE); o.updateMatrix(); cubes.setMatrixAt(d * N_CUBES + i, o.matrix); });
    }
    cans.castShadow = cubes.castShadow = true;
    return {cans, cubes, ends};
  }, []);
  cans.count = ends.count = Math.min(6, n) * N_CANS; cubes.count = Math.min(6, n) * N_CUBES;
  return <><primitive object={cans} /><primitive object={ends} /><primitive object={cubes} /></>;
};
