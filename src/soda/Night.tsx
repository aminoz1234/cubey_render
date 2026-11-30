// The story: a fridge full of 2.5 L bottles, the heart that stops, one bottle in the morning
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {Cam, Backdrop, rnd, cl, sm, eo, mix, mix3, softDot, grainTex} from './kit';

// ---------- 2.5 L bottle (metres) ----------
let BG: any = null;
const bottleGeo = () => BG || (BG = (() => {
  const prof = [[0, 0.004], [0.03, 0], [0.05, 0.004], [0.057, 0.02], [0.058, 0.05], [0.056, 0.07], [0.058, 0.09], [0.058, 0.215], [0.052, 0.245], [0.036, 0.285], [0.019, 0.312], [0.0165, 0.33], [0.0165, 0.345]];
  const outer = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 48);
  const liq = new THREE.LatheGeometry(prof.filter(([, y]) => y < 0.29).map(([r, y]) => new THREE.Vector2(r * 0.95, y + 0.003)).concat([new THREE.Vector2(0, 0.29)]), 48);
  return {outer, liq, label: new THREE.CylinderGeometry(0.0592, 0.0592, 0.085, 48, 1, true), cap: new THREE.CylinderGeometry(0.0185, 0.0185, 0.022, 32)};
})());
let BM: any = null;
const bottleMat = () => BM || (BM = {
  pet: new THREE.MeshPhysicalMaterial({color: '#e8f0f0', transparent: true, opacity: 0.07, roughness: 0.05, clearcoat: 1, envMapIntensity: 0.7, depthWrite: false}),
  cola: new THREE.MeshPhysicalMaterial({color: '#3d1305', roughness: 0.08, clearcoat: 1, envMapIntensity: 0.6, sheen: 0.6, sheenColor: new THREE.Color('#c2501c')}),
  label: new THREE.MeshPhysicalMaterial({color: '#d5132b', roughness: 0.35, clearcoat: 0.6, map: (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d')!;
    x.fillStyle = '#d5132b'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#f2f2f2'; x.fillRect(0, 54, 512, 8); x.fillRect(0, 70, 512, 3);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })()}),
  cap: new THREE.MeshPhysicalMaterial({color: '#c8102a', roughness: 0.4, clearcoat: 0.5}),
});
export const Bottle: React.FC<{p: number[]; rot?: number; fill?: number}> = ({p, rot = 0, fill = 1}) => {
  const g = bottleGeo(), m = bottleMat();
  return <group position={p as any} rotation={[0, rot, 0]}>
    <mesh geometry={g.liq} material={m.cola} scale={[1, fill, 1]} castShadow />
    <mesh geometry={g.label} material={m.label} position={[0, 0.15, 0]} />
    <mesh geometry={g.outer} material={m.pet} renderOrder={3} />
    <mesh geometry={g.cap} material={m.cap} position={[0, 0.355, 0]} />
  </group>;
};

// ---------- the fridge ----------
export const FridgeSet: React.FC<{t: number; lt: number}> = ({t, lt}) => {
  const {door, inner, shelf} = useMemo(() => ({
        door: new RoundedBoxGeometry(0.82, 1.8, 0.06, 4, 0.03),
    inner: new THREE.MeshStandardMaterial({color: '#dfe6ea', emissive: '#fff2dc', emissiveIntensity: 0.12, roughness: 0.6}),
    shelf: new THREE.MeshPhysicalMaterial({color: '#dff4ff', transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1}),
  }), []);
  const metal = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#cfd6dc', metalness: 0.6, roughness: 0.3, clearcoat: 1}), []);
  const open = eo(lt / 0.8);
  const shelves = [0.42, 0.86, 1.28];
  return <>
    <Backdrop floor="#4f8da0" wall="#2f6d84" top="#1f4f6a" wallZ={-1.2} R={1.2} fogK={0} />
    <hemisphereLight args={['#bfe8ff', '#2f6d84', 0.35]} />
    <directionalLight position={[2, 3, 3]} intensity={0.6} color="#a8d8ff" />
    {/* light pouring out of the open fridge */}
    <pointLight position={[0, 1.0, 0.45]} intensity={1.6 * open} color="#fff1d8" distance={3} />
    <pointLight position={[0, 1.4, -0.3]} intensity={0.9 * open} color="#fff6e8" distance={1.4} />
    <group position={[0, 0, -0.5]}>
      {/* shell with an open front: metal outside, lit white inside */}
      {[[0, 0.9, -0.34, 0.82, 1.8, 0.04], [-0.39, 0.9, 0, 0.04, 1.8, 0.72], [0.39, 0.9, 0, 0.04, 1.8, 0.72], [0, 1.78, 0, 0.82, 0.04, 0.72], [0, 0.02, 0, 0.82, 0.04, 0.72]].map((b, i) => <group key={i}>
        <mesh position={[b[0], b[1], b[2]]} material={metal} castShadow><boxGeometry args={[b[3], b[4], b[5]]} /></mesh>
        <mesh position={[b[0] * 0.97, b[1] === 1.78 ? 1.755 : b[1] === 0.02 ? 0.045 : b[1], b[2] === -0.34 ? -0.315 : b[2]]} material={inner}><boxGeometry args={[Math.max(0.01, b[3] - 0.02), Math.max(0.01, b[4] - 0.02), Math.max(0.01, b[5] - 0.02)]} /></mesh>
      </group>)}
      {shelves.map((y, i) => <mesh key={i} position={[0, y, 0.12]} material={shelf}><boxGeometry args={[0.72, 0.01, 0.5]} /></mesh>)}
      {/* packed with 2.5 L bottles */}
      {[0.02, 0.43, 0.87].map((y, r) => Array.from({length: 4}, (_, i) => <Bottle key={r + '-' + i} p={[-0.27 + i * 0.18, y + 0.012, 0.22 - (i % 2) * 0.05]} rot={rnd(i + r * 5) * 6} />))}
      <Bottle p={[-0.2, 1.29, 0.2]} rot={1} /><Bottle p={[0.0, 1.29, 0.24]} rot={2} /><Bottle p={[0.2, 1.29, 0.2]} rot={3} />
      {/* the door swings open toward us */}
      <group position={[0.41, 0, 0.36]} rotation={[0, open * 1.9, 0]}>
        <mesh position={[-0.41, 0.9, 0.03]} geometry={door} material={metal} castShadow />
        <mesh position={[-0.68, 0.95, 0.03]}><boxGeometry args={[0.02, 0.5, 0.03]} /><meshStandardMaterial color="#9aa3aa" metalness={1} roughness={0.25} /></mesh>
      </group>
    </group>
    {/* soft beam on the floor */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0.9]}><planeGeometry args={[1.4, 2.4]} /><meshBasicMaterial map={softDot()} color="#fff0d0" transparent opacity={0.2 * open} depthWrite={false} toneMapped={false} /></mesh>
    <Cam lt={lt} t={t} p={mix3([0.6, 1.1, 3.6], [0.3, 1.0, 2.7], eo(lt / 1.8))} look={[0, 0.85, -0.4]} fov={36} />
  </>;
};

// ---------- the heart ----------
const heartGeos = () => {
  const ven = new THREE.SphereGeometry(1, 96, 64); const p = ven.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = (1 - y) / 2; // apex at bottom
    const tap = 1 - 0.55 * Math.pow(k, 1.4);
    x *= tap * (1 + 0.08 * Math.sin(y * 3)); z *= tap * 0.82;
    y *= 1.25; x += 0.18 * k * k; // apex leans left
    const groove = 0.04 * Math.exp(-Math.pow((x * 1.0 - z * 0.8 - 0.1) / 0.12, 2));
    const r = Math.hypot(x, z) || 1; x -= (x / r) * groove; z -= (z / r) * groove;
    p.setXYZ(i, x, y, z);
  }
  ven.computeVertexNormals();
  const aorta = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.05, 0.9, 0.05], [0.08, 1.45, 0.05], [-0.25, 1.75, -0.1], [-0.55, 1.45, -0.25], [-0.6, 0.9, -0.35]].map((v) => new THREE.Vector3(...v))), 64, 0.17, 24, false);
  const pulm = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.35, 0.8, 0.25], [0.42, 1.3, 0.2], [0.2, 1.55, 0.05], [-0.1, 1.5, -0.25]].map((v) => new THREE.Vector3(...v))), 48, 0.13, 20, false);
  const vc = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.55, 0.6, -0.1], [-0.62, 1.1, -0.15], [-0.6, 1.7, -0.2]].map((v) => new THREE.Vector3(...v))), 32, 0.12, 20, false);
  const atr = new THREE.SphereGeometry(1, 48, 32);
  const cor = [
    [[0.0, 0.95, 0.75], [0.25, 0.4, 0.82], [0.45, -0.3, 0.6], [0.4, -0.9, 0.3]],
    [[-0.3, 0.9, 0.7], [-0.5, 0.2, 0.68], [-0.6, -0.4, 0.4]],
    [[0.1, 0.7, 0.8], [-0.05, 0.1, 0.86], [0.1, -0.6, 0.62]],
  ].map((pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...(v as [number, number, number])))), 40, 0.016, 8, false));
  return {ven, aorta, pulm, vc, atr, cor};
};
let HG: any = null;
export const HeartSet: React.FC<{t: number; lt: number; stop: number}> = ({t, lt, stop}) => {
  const g = HG || (HG = heartGeos());
  const mats = useMemo(() => ({
    muscle: new THREE.MeshPhysicalMaterial({color: '#9a1622', roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.15, bumpMap: grainTex(), bumpScale: 0.4, sheen: 0.5, sheenColor: new THREE.Color('#ff6a6a'), emissive: '#3a0006', emissiveIntensity: 0.3}),
    vessel: new THREE.MeshPhysicalMaterial({color: '#c43a46', roughness: 0.3, clearcoat: 1}),
    vein: new THREE.MeshPhysicalMaterial({color: '#4a3a9a', roughness: 0.3, clearcoat: 1}),
    fat: new THREE.MeshPhysicalMaterial({color: '#5a0a18', roughness: 0.3, clearcoat: 1}),
  }), []);
  // lub-dub, then a shiver, then nothing
  const per = 0.78; const ph = (lt % per) / per;
  let beat = lt < stop - 0.45 ? Math.pow(Math.max(0, Math.sin(ph * Math.PI * 2)), 6) + 0.5 * Math.pow(Math.max(0, Math.sin(ph * Math.PI * 2 - 1.1)), 8) : 0;
  if (lt >= stop - 0.45 && lt < stop) beat = 0.15 * Math.abs(Math.sin(lt * 70)) * (1 - (lt - (stop - 0.45)) / 0.45);
  const dead = sm(stop, stop + 0.5, lt);
  mats.muscle.color.set('#9a1622').lerp(new THREE.Color('#5a2a3a'), dead * 0.6);
  mats.muscle.emissiveIntensity = 0.3 * (1 - dead);
  const s = 1 + beat * 0.07;
  // ECG line in front, flat after the stop
    const pts: number[] = [];
  for (let i = 0; i <= 240; i++) {
    const x = i / 240; const tt = lt - (1 - x) * 1.6; let y = 0;
    if (tt > 0 && tt < stop - 0.45) { const q = (tt % per) / per; y = q > 0.1 && q < 0.13 ? 0.9 : q > 0.13 && q < 0.16 ? -0.45 : q > 0.3 && q < 0.42 ? 0.16 * Math.sin((q - 0.3) / 0.12 * Math.PI) : 0; }
    else if (tt >= stop - 0.45 && tt < stop) y = 0.12 * Math.sin(tt * 90) * Math.sin(tt * 37);
    pts.push(-1.5 + x * 3, y * 0.35, 0);
  }
  const ecgTube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length: pts.length / 3}, (_, i) => new THREE.Vector3(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]))), 480, 0.012, 6, false);
  const ecgCol = dead > 0.5 ? '#ff4a5a' : '#7dffb5';
  return <>
    <Backdrop floor="#8a1a2c" wall="#6a0f22" top="#3e0816" wallZ={-3} R={2} fogK={0} />
    <hemisphereLight args={['#ffd8d8', '#6a0f22', 0.35]} />
    <spotLight position={[2.5, 3.5, 4]} angle={0.5} penumbra={1} intensity={70 * (1 - dead * 0.5)} color={dead > 0.5 ? '#b8c8ff' : '#fff0ea'} castShadow />
    <directionalLight position={[-3, 1, -2]} intensity={2.2} color="#ff5a7a" />
    <group position={[0, 1.45, 0]} rotation={[0.1, -0.35 + Math.sin(t * 0.4) * 0.05, -0.25]} scale={0.62}>
      <group scale={[s, s * 0.97, s]}>
        <mesh geometry={g.ven} material={mats.muscle} castShadow />
        <mesh geometry={g.atr} material={mats.muscle} position={[-0.4, 0.85, 0.05]} scale={[0.42, 0.34, 0.38]} />
        <mesh geometry={g.atr} material={mats.muscle} position={[0.38, 0.9, -0.15]} scale={[0.34, 0.3, 0.34]} />
        {g.cor.map((c: THREE.BufferGeometry, i: number) => <mesh key={i} geometry={c} material={mats.fat} />)}
      </group>
      <mesh geometry={g.aorta} material={mats.vessel} />
      <mesh geometry={g.pulm} material={mats.vein} />
      <mesh geometry={g.vc} material={mats.vein} />
    </group>
    <mesh position={[0, 0.25, 0.9]} geometry={ecgTube}><meshBasicMaterial color={ecgCol} toneMapped={false} /></mesh>
    <Cam lt={lt} t={t} p={mix3([0.25, 1.2, 6.2], [0.1, 1.15, 5.3], eo(lt / 2))} look={[0, 1.05, 0]} fov={36} />
  </>;
};

// ---------- the morning after ----------
export const MorningSet: React.FC<{t: number; lt: number}> = ({t, lt}) => {
  const motes = useMemo(() => Array.from({length: 70}, (_, i) => [(rnd(i) - 0.5) * 1.6, 0.2 + rnd(i + 3) * 1.4, (rnd(i + 7) - 0.5) * 1.2]), []);
  return <>
    <Backdrop floor="#a9bccb" wall="#7f9ab0" top="#5e7d98" wallZ={-1.6} R={0.8} fogK={0} />
    <hemisphereLight args={['#e8f2ff', '#7f9ab0', 0.5]} />
    {/* cold window light from the left */}
    <spotLight position={[-2.2, 2.2, 0.6]} angle={0.45} penumbra={0.6} intensity={28} color="#dce9ff" castShadow shadow-mapSize={[2048, 2048]} />
    <mesh position={[-1.25, 1.3, -1.5]}><planeGeometry args={[0.9, 1.3]} /><meshBasicMaterial color="#eef5ff" toneMapped={false} /></mesh>
    {[[-1.25, 1.3, -1.49, 0.03, 1.3], [-1.25, 1.3, -1.49, 0.9, 0.03]].map((v, i) => <mesh key={i} position={[v[0], v[1], v[2]]}><planeGeometry args={[v[3], v[4]]} /><meshBasicMaterial color="#7f9ab0" /></mesh>)}
    {/* the counter */}
    <mesh position={[0, 0.45, 0]} receiveShadow castShadow><boxGeometry args={[3, 0.06, 1.1]} /><meshPhysicalMaterial color="#e8e2da" roughness={0.35} clearcoat={0.6} /></mesh>
    <mesh position={[0, 0.21, 0.02]} receiveShadow><boxGeometry args={[2.9, 0.42, 1.0]} /><meshStandardMaterial color="#8ea4b6" roughness={0.8} /></mesh>
    <Bottle p={[0.05, 0.48, 0.05]} rot={0.5} fill={0.7} />
    {motes.map((m, i) => <sprite key={i} position={[m[0] - 0.4 + Math.sin(t * 0.3 + i) * 0.03, m[1] + ((t * 0.02 + rnd(i)) % 0.3), m[2]]} scale={[0.012, 0.012, 1]}>
      <spriteMaterial map={softDot()} color="#ffffff" transparent opacity={0.5} depthWrite={false} toneMapped={false} />
    </sprite>)}
    <Cam lt={lt} t={t} p={mix3([0.5, 0.85, 1.6], [0.35, 0.8, 1.3], eo(lt / 1.6))} look={[0.05, 0.66, 0.05]} fov={34} />
  </>;
};
