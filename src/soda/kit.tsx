// Shared look + props for the "10 sodas a day" Short (three.js via @remotion/three)
import React, {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const rnd = (i: number) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
export const cl = (x: number) => Math.max(0, Math.min(1, x));
export const sm = (a: number, b: number, t: number) => { const x = cl((t - a) / (b - a)); return x * x * (3 - 2 * x); };
export const eo = (x: number) => 1 - Math.pow(1 - cl(x), 3);
export const ei = (x: number) => cl(x) * cl(x);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const mix3 = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k) as [number, number, number];

// soft studio reflections for every scene
export const Env: React.FC<{k?: number}> = ({k = 1}) => {
  const {gl, scene} = useThree();
  const tex = useMemo(() => {
    const p = new THREE.PMREMGenerator(gl);
    const t = p.fromScene(new RoomEnvironment(), 0.04).texture; p.dispose(); return t;
  }, [gl]);
  scene.environment = tex; (scene as any).environmentIntensity = k;
  return null;
};

// camera with a small punch-in at the start of each shot and optional shake
export const Cam: React.FC<{p: number[]; look: number[]; fov?: number; lt?: number; shake?: number; t?: number}> = ({p, look, fov = 32, lt = 9, shake = 0, t = 0}) => {
  const {camera} = useThree();
  const punch = (1 - eo(lt / 0.35)) * 3.5;
  const sx = shake * (Math.sin(t * 61.3) * 0.6 + Math.sin(t * 97.1) * 0.4), sy = shake * (Math.sin(t * 73.7) * 0.6 + Math.sin(t * 41.9) * 0.4);
  camera.position.set(p[0] + sx, p[1] + sy, p[2]);
  const c = camera as THREE.PerspectiveCamera; c.fov = fov + punch; c.near = 0.01; c.far = 200; c.updateProjectionMatrix();
  camera.lookAt(look[0] + sx * 0.5, look[1] + sy * 0.5, look[2]);
  return null;
};

// ---------------- textures ----------------
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, srgb = true) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
let _canTex: THREE.Texture | null = null;
export const canTex = () => _canTex || (_canTex = canvasTex(1024, 512, (x) => {
  const g = x.createLinearGradient(0, 0, 1024, 0);
  g.addColorStop(0, '#8e0414'); g.addColorStop(0.5, '#d8132c'); g.addColorStop(1, '#8e0414');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  // bubbles rising
  for (let i = 0; i < 260; i++) {
    const px = rnd(i) * 1024, py = 512 - Math.pow(rnd(i + 99), 0.7) * 470, r = 2 + rnd(i + 7) * 13 * (1 - py / 600);
    x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fillStyle = `rgba(255,255,255,${0.08 + rnd(i + 3) * 0.3})`; x.fill();
  }
  // a silver band and a fine pinstripe
  x.fillStyle = '#e8e6ea'; x.fillRect(0, 56, 1024, 14); x.fillRect(0, 446, 1024, 6);
  x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillRect(0, 78, 1024, 3);
}));
let _bump: THREE.Texture | null = null;
export const grainTex = () => _bump || (_bump = (() => {
  const t = canvasTex(256, 256, (x) => {
    const d = x.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) { const v = 90 + rnd(i * 1.7) * 165; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; }
    x.putImageData(d, 0, 0);
  }, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})());
let _soft: THREE.Texture | null = null;
export const softDot = () => _soft || (_soft = canvasTex(128, 128, (x) => {
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.55)'); g.addColorStop(0.8, 'rgba(255,255,255,0.15)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
}));

// ---------------- the can ----------------
export const CAN_R = 0.33, CAN_H = 1.22;
const lathe = (pts: number[][], seg = 72) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
let G: any = null;
const geos = () => G || (G = {
  body: new THREE.CylinderGeometry(CAN_R, CAN_R, 0.99, 72, 1, true).translate(0, 0.585, 0),
  bottom: lathe([[0, 0.012], [0.22, 0.004], [0.27, 0], [0.3, 0.015], [0.322, 0.05], [0.33, 0.09]]),
  top: lathe([[0.33, 1.08], [0.318, 1.12], [0.29, 1.165], [0.276, 1.19], [0.282, 1.206], [0.276, 1.218], [0.262, 1.214], [0.256, 1.196], [0, 1.193]]),
  tab: (() => { const r = (sh: any, w: number, h: number, rr: number) => { sh.moveTo(-w / 2 + rr, -h / 2); sh.lineTo(w / 2 - rr, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + rr); sh.lineTo(w / 2, h / 2 - rr); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - rr, h / 2); sh.lineTo(-w / 2 + rr, h / 2); sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - rr); sh.lineTo(-w / 2, -h / 2 + rr); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rr, -h / 2); };
    const sh = new THREE.Shape(); r(sh, 0.1, 0.16, 0.045); const hole = new THREE.Path(); r(hole, 0.06, 0.07, 0.028); hole.autoClose = true; (hole as any).curves.reverse; sh.holes.push(hole as any);
    const gg = new THREE.ExtrudeGeometry(sh, {depth: 0.008, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 10}); gg.rotateX(-Math.PI / 2); gg.translate(0, 0, 0.02); return gg; })(),
  hole: new THREE.CircleGeometry(1, 40),
  drop: new THREE.SphereGeometry(1, 10, 8),
  cube: new RoundedBoxGeometry(1, 1, 1, 3, 0.09),
  spark: new THREE.SphereGeometry(1, 8, 6),
});
export const getGeo = geos;
let M: any = null;
export const mats = () => M || (M = {
  body: new THREE.MeshPhysicalMaterial({map: canTex(), metalness: 0.55, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.4}),
  alu: new THREE.MeshPhysicalMaterial({color: '#c9ccd2', metalness: 1, roughness: 0.22, envMapIntensity: 1.6}),
  hole: new THREE.MeshStandardMaterial({color: '#050203', roughness: 0.4}),
  drop: new THREE.MeshPhysicalMaterial({color: '#ffffff', metalness: 0, roughness: 0, transparent: true, opacity: 0.14, clearcoat: 1, envMapIntensity: 2.5}),
  cube: new THREE.MeshPhysicalMaterial({color: '#bdb6ab', roughness: 0.74, bumpMap: grainTex(), bumpScale: 2, sheen: 0.25, sheenColor: new THREE.Color('#ffffff'), envMapIntensity: 0.45}),
  fizz: new THREE.MeshBasicMaterial({color: '#e8d9c8', transparent: true, opacity: 0.75}),
});

// droplets of condensation, fixed per can
const dropMesh = (seed: number) => {
  const g = geos(), m = mats();
  const n = 70; const im = new THREE.InstancedMesh(g.drop, m.drop, n); const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const a = rnd(seed * 31 + i) * Math.PI * 2, y = 0.14 + rnd(seed * 17 + i * 3) * 0.9, s = 0.003 + Math.pow(rnd(i * 7 + seed), 3) * 0.01;
    o.position.set(Math.cos(a) * (CAN_R + s * 0.3), y, Math.sin(a) * (CAN_R + s * 0.3));
    o.scale.set(s, s * 1.25, s); o.lookAt(0, y, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
  }
  return im;
};

export const Can: React.FC<{p?: number[]; rot?: number; tilt?: number[]; open?: number; seed?: number; s?: number; drops?: boolean}> = ({p = [0, 0, 0], rot = 0, tilt = [0, 0], open = 0, seed = 1, s = 1, drops = true}) => {
  const g = geos(), m = mats();
  const dm = useMemo(() => (drops ? dropMesh(seed) : null), [seed, drops]);
  const tabUp = eo(open * 2) * 1.1 - eo(open * 2 - 1) * 1.1;
  return <group position={p as any} rotation={[tilt[0], rot, tilt[1]]} scale={s}>
    <mesh geometry={g.body} material={m.body} castShadow receiveShadow />
    <mesh geometry={g.bottom} material={m.alu} castShadow />
    <mesh geometry={g.top} material={m.alu} castShadow />
    {open > 0.5 && <mesh geometry={g.hole} material={m.hole} rotation={[-Math.PI / 2, 0, 0]} position={[0, 1.1945, 0.14]} scale={[0.07, 0.05, 1]} />}
    <group position={[0, 1.2, 0.02]} rotation={[-tabUp, 0, 0]}><mesh geometry={g.tab} material={m.alu} position={[0, 0.004, 0.03]} /></group>
    {dm && <primitive object={dm} />}
  </group>;
};

// fizz spray out of an opened can (deterministic particles)
export const Fizz: React.FC<{p: number[]; t: number; n?: number; seed?: number; power?: number}> = ({p, t, n = 60, seed = 1, power = 1}) => {
  const g = geos(), m = mats();
  const im = useMemo(() => new THREE.InstancedMesh(g.spark, m.fizz, n), [n]);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const st = rnd(seed * 13 + i) * 0.5, lt = t - st;
    if (lt < 0 || lt > 0.9) { o.scale.setScalar(0); } else {
      const a = rnd(i * 3 + seed) * Math.PI * 2, sp = (0.3 + rnd(i * 5 + seed) * 0.9) * power, up = (1.6 + rnd(i * 9) * 1.6) * power;
      o.position.set(Math.cos(a) * sp * lt, 1.22 + up * lt - 4.2 * lt * lt, 0.14 + Math.sin(a) * sp * lt);
      o.scale.setScalar((0.0025 + rnd(i) * 0.006) * (1 - lt / 0.9));
    }
    o.updateMatrix(); im.setMatrixAt(i, o.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  return <group position={p as any}><primitive object={im} /></group>;
};

// out-of-focus light dots far behind the set
export const Bokeh: React.FC<{n?: number; z?: number; spread?: number; cols?: string[]; t?: number; k?: number; y?: number}> = ({n = 40, z = -9, spread = 9, cols = ['#ff9a4a', '#ffcf7a', '#ff4a5a', '#7ad7ff'], t = 0, k = 1, y = 1.6}) => {
  const tex = softDot();
  return <group>{Array.from({length: n}, (_, i) => {
    const s = 0.4 + rnd(i * 4.1) * 1.4;
    return <sprite key={i} position={[(rnd(i) - 0.5) * spread * 2, y + (rnd(i + 50) - 0.3) * 3.2 + Math.sin(t * 0.4 + i) * 0.05, z - rnd(i + 9) * 5]} scale={[s, s, 1]}>
      <spriteMaterial map={tex} color={cols[i % cols.length]} transparent opacity={(0.15 + rnd(i + 3) * 0.4) * k} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
    </sprite>;
  })}</group>;
};

// bright seamless studio backdrop (floor bends up into a wall), coloured top to bottom
export const Backdrop: React.FC<{floor: string; wall: string; top?: string; wallZ?: number; R?: number; W?: number; fogK?: number; rough?: number}> = ({floor, wall, top, wallZ = -6, R = 3, W = 40, fogK = 1, rough = 0.85}) => {
  const geo = useMemo(() => {
    const prof: [number, number][] = []; // (y, z)
    for (let i = 0; i <= 20; i++) prof.push([0, 30 - i * (30 - (wallZ + R)) / 20]);
    for (let i = 1; i <= 24; i++) { const a = (i / 24) * Math.PI / 2; prof.push([R - Math.cos(a) * R, wallZ + R - Math.sin(a) * R]); }
    for (let i = 1; i <= 16; i++) prof.push([R + i * 2.5, wallZ]);
    const nx = 40, pos: number[] = [], col: number[] = [], idx: number[] = [];
    const cF = new THREE.Color(floor), cW = new THREE.Color(wall), cT = new THREE.Color(top || wall), c = new THREE.Color();
    prof.forEach(([y, z], j) => {
      const k = y <= 0 ? 0 : Math.min(1, y / (R * 1.6)); const k2 = Math.min(1, Math.max(0, (y - R) / 30));
      c.copy(cF).lerp(cW, k).lerp(cT, k2);
      for (let i = 0; i <= nx; i++) { pos.push(-W + (i / nx) * 2 * W, y, z); col.push(c.r, c.g, c.b); }
    });
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }, [floor, wall, top, wallZ, R, W]);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.DoubleSide, toneMapped: false}), []);
  const shadowMat = useMemo(() => new THREE.ShadowMaterial({opacity: 0.5, color: new THREE.Color(floor).multiplyScalar(0.25)}), [floor]);
  const fogC = new THREE.Color(wall).lerp(new THREE.Color(floor), 0.35);
  return <>
    <color attach="background" args={[top || wall]} />
    {fogK > 0 && <fog attach="fog" args={[fogC, 30 / fogK, 110 / fogK]} />}
    <mesh geometry={geo} material={mat} />
    <mesh geometry={geo} material={shadowMat} receiveShadow position={[0, 0.002, 0]} />
  </>;
};
