// Glass body: blood sugar floods the vessels, the pancreas pumps insulin, the liver fills with fat
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useGLTF} from '@react-three/drei';
import {clone as skClone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {Cam, Backdrop, rnd, cl, sm, eo, mix, mix3, grainTex} from './kit';
import {UAL1} from '../g3d';

type V3 = [number, number, number];
const add = (a: number[], b: number[]) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]] as V3;

// ---------- the body itself (posed once, bones read back for organ placement) ----------
const useBody = () => {
  const g: any = useGLTF(UAL1);
  return useMemo(() => {
    const obj = skClone(g.scene) as THREE.Object3D;
    // x-ray skin: faint body, bright fresnel edge
    const glass = new THREE.MeshStandardMaterial({color: '#eaf4ff', roughness: 0.25, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false, emissive: new THREE.Color('#5fc8ff'), emissiveIntensity: 0.0});
    glass.userData.k = {value: 1};
    glass.onBeforeCompile = (sh) => {
      sh.uniforms.uK = glass.userData.k;
      sh.fragmentShader = 'uniform float uK;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fres = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.6);
        totalEmissiveRadiance += vec3(0.85, 0.95, 1.0) * fres * 0.7 * uK;`).replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.a = clamp(diffuseColor.a + pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.6) * 0.5, 0.0, 1.0) * uK;`);
    };
    obj.traverse((o: any) => { if (o.isMesh) { o.material = glass; o.frustumCulled = false; o.castShadow = false; o.renderOrder = 5; } });
    const mixer = new THREE.AnimationMixer(obj);
    const clip = g.animations.find((a: THREE.AnimationClip) => a.name === 'Idle_Loop') || g.animations[0];
    const act = mixer.clipAction(clip); act.play(); act.time = 0.6; mixer.update(0);
    obj.updateMatrixWorld(true);
    const B: Record<string, V3> = {};
    obj.traverse((o: any) => { if (o.isBone) { const v = new THREE.Vector3(); o.getWorldPosition(v); B[o.name] = [v.x, v.y, v.z]; } });
    return {obj, B, glass};
  }, [g]);
};

// ---------- organs ----------
const liverGeo = (() => {
  let G: THREE.BufferGeometry | null = null;
  return () => {
    if (G) return G;
    const g = new THREE.SphereGeometry(1, 96, 64); const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const w = (1 - x) / 2; // big lobe on the body's right (-x)
      y *= 0.3 + 0.7 * Math.pow(w, 0.7); z *= 0.45 + 0.55 * w;
      if (y < 0) y *= 0.55;
      y -= 0.07 * Math.exp(-Math.pow((x - 0.15) / 0.09, 2)) * (y > 0 ? 1 : 0);
      const n = Math.sin(x * 9 + z * 5) * 0.012 + Math.sin(y * 13 + x * 7) * 0.01;
      p.setXYZ(i, x * (1 + n), y * (1 + n), z * (1 + n));
    }
    g.computeVertexNormals(); G = g; return g;
  };
})();
const blob = (seed: number, n = 0.08) => {
  const g = new THREE.SphereGeometry(1, 48, 32); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + n * (Math.sin(x * 5 + seed) * Math.sin(y * 4 + seed * 2) + 0.5 * Math.sin(z * 7 + seed * 3)); p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g;
};

const organMat = (c: string, e = '#000', ei = 0) => new THREE.MeshPhysicalMaterial({color: c, roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.12,
  bumpMap: grainTex(), bumpScale: 0.2, emissive: new THREE.Color(e), emissiveIntensity: ei, envMapIntensity: 0.55});

const Liver: React.FC<{p: V3; fat: number; t: number}> = ({p, fat, t}) => {
  const mat = useMemo(() => organMat('#6e1414', '#3a0606', 0.15), []);
  mat.color.set('#5a0f0c').lerp(new THREE.Color('#a87a2e'), fat * 0.75);
  mat.emissive.set('#3a0606').lerp(new THREE.Color('#5a3a00'), fat);
  // fat droplets: sample points on the surface
  const drops = useMemo(() => {
    const g = liverGeo(); const pos = g.attributes.position as THREE.BufferAttribute; const nor = g.attributes.normal as THREE.BufferAttribute;
    const m = new THREE.MeshPhysicalMaterial({color: '#d9a830', roughness: 0.12, clearcoat: 1, emissive: '#3a2200', emissiveIntensity: 0.3, envMapIntensity: 0.9});
    const N = 220; const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), m, N);
    const pts = Array.from({length: N}, (_, i) => { const j = Math.floor(rnd(i * 3.7) * pos.count); return {p: [pos.getX(j), pos.getY(j), pos.getZ(j)], n: [nor.getX(j), nor.getY(j), nor.getZ(j)], s: 0.025 + rnd(i) * 0.06, d: rnd(i * 9)}; });
    return {im, pts};
  }, []);
  const o = new THREE.Object3D();
  drops.pts.forEach((d, i) => {
    const k = eo(cl(fat * 1.4 - d.d * 0.5));
    o.position.set(d.p[0] + d.n[0] * 0.01, d.p[1] + d.n[1] * 0.01, d.p[2] + d.n[2] * 0.01);
    o.scale.setScalar(d.s * k * (1 + 0.04 * Math.sin(t * 3 + i))); o.updateMatrix(); drops.im.setMatrixAt(i, o.matrix);
  });
  drops.im.instanceMatrix.needsUpdate = true;
  const sw = 1 + fat * 0.12;
  return <group position={p} scale={[0.135 * sw, 0.1 * sw, 0.085 * sw]} rotation={[0.15, 0.1, -0.12]}>
    <mesh geometry={liverGeo()} material={mat} />
    <primitive object={drops.im} />
  </group>;
};

// pancreas: a lumpy chain from head (body's right) to tail
const Pancreas: React.FC<{p: V3; pulse: number}> = ({p, pulse}) => {
  const {geo, mat} = useMemo(() => ({geo: blob(2, 0.12), mat: organMat('#d9774a', '#ff8a30', 0)}), []);
  mat.emissiveIntensity = pulse * 0.3;
  const N = 26;
  return <group position={p} scale={1 + pulse * 0.04}>{Array.from({length: N}, (_, i) => {
    const u = i / (N - 1); const r = mix(0.024, 0.011, u) * (0.85 + rnd(i * 4) * 0.35);
    return <mesh key={i} geometry={geo} material={mat} position={[mix(-0.06, 0.1, u), Math.sin(u * 3.0) * 0.022 + u * 0.01, Math.sin(u * 5 + 1) * 0.008]} scale={[r * 1.3, r, r]} rotation={[rnd(i) * 3, rnd(i + 1) * 3, 0]} />;
  })}</group>;
};
const Stomach: React.FC<{p: V3}> = ({p}) => {
  const {geo, mat} = useMemo(() => ({geo: blob(5, 0.06), mat: organMat('#c97b7f')}), []);
  return <mesh geometry={geo} material={mat} position={p} scale={[0.07, 0.085, 0.05]} rotation={[0, 0, -0.6]} />;
};
const SmallHeart: React.FC<{p: V3; t: number}> = ({p, t}) => {
  const {geo, mat} = useMemo(() => ({geo: blob(8, 0.05), mat: organMat('#8a0e18', '#ff1020', 0.25)}), []);
  const b = Math.pow(Math.max(0, Math.sin(t * 7.5)), 8) * 0.12;
  return <mesh geometry={geo} material={mat} position={p} scale={[0.05 * (1 + b), 0.06 * (1 + b), 0.045 * (1 + b)]} rotation={[0, 0, 0.4]} />;
};

// ---------- vessels + flowing particles ----------
const Vessels: React.FC<{B: Record<string, V3>; t: number; flood: number; insulin: number; src: V3}> = ({B, t, flood, insulin, src}) => {
  const paths = useMemo(() => {
    const f = (n: string, o: number[] = [0, 0, 0]) => add(B[n], [o[0], o[1], (/spine|pelvis|neck/.test(n) ? -0.012 : 0.02) + o[2]]);
    const raw: V3[][] = [
      [f('Head', [0, 0.05, 0]), f('neck_01'), f('spine_03'), f('spine_02'), f('spine_01'), f('pelvis')],
      ...(['l', 'r'] as const).flatMap((s) => [
        [f('spine_03'), f('clavicle_' + s), f('upperarm_' + s), f('lowerarm_' + s), f('hand_' + s)],
        [f('pelvis'), f('thigh_' + s), f('calf_' + s), f('foot_' + s), f('ball_' + s)],
      ]),
    ];
    return raw.map((pts) => new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))));
  }, [B]);
  const {tubeMat, sugar, ins} = useMemo(() => {
    const tubeMat = new THREE.MeshPhysicalMaterial({color: '#7a0812', emissive: '#ff1a2a', emissiveIntensity: 0.5, roughness: 0.3, clearcoat: 1, transparent: true, opacity: 0.95});
    const sphere = new THREE.SphereGeometry(1, 10, 8);
    const sugar = new THREE.InstancedMesh(sphere, new THREE.MeshBasicMaterial({color: '#fff6e0', toneMapped: false}), 700);
    const ins = new THREE.InstancedMesh(sphere, new THREE.MeshBasicMaterial({color: '#ffc23a', toneMapped: false}), 420);
    return {tubeMat, sugar, ins};
  }, []);
  tubeMat.emissiveIntensity = 0.5 + flood * 1.1;
  const o = new THREE.Object3D(); const v = new THREE.Vector3();
  const per = Math.floor(700 / paths.length);
  paths.forEach((c, pi) => {
    for (let i = 0; i < per; i++) {
      const id = pi * per + i; const on = i / per < flood;
      const u = (rnd(id * 1.3) + t * (0.22 + rnd(id) * 0.12)) % 1;
      c.getPoint(u, v); const j = 0.009;
      o.position.set(v.x + (rnd(id * 5) - 0.5) * j, v.y + (rnd(id * 7) - 0.5) * j, v.z + (rnd(id * 9) - 0.5) * j);
      o.scale.setScalar(on ? 0.0045 + rnd(id * 2) * 0.004 : 0); o.updateMatrix(); sugar.setMatrixAt(id, o.matrix);
    }
  });
  sugar.instanceMatrix.needsUpdate = true;
  // insulin: golden sparks bursting out of the pancreas and into the flow
  for (let i = 0; i < 420; i++) {
    const st = rnd(i * 3.1) * 2.4, lt = (t * 1.0 + st) % 2.4; const on = rnd(i * 8) < insulin;
    const a = rnd(i) * 6.283, b = (rnd(i + 5) - 0.5) * 2.4, sp = 0.05 + rnd(i * 4) * 0.16;
    o.position.set(src[0] + Math.cos(a) * Math.cos(b) * sp * lt + mix(-0.05, 0.09, rnd(i * 6)), src[1] + Math.sin(b) * sp * lt * 0.8, src[2] + Math.sin(a) * Math.cos(b) * sp * lt);
    o.scale.setScalar(on ? (0.0015 + rnd(i * 2) * 0.0025) * (1 - lt / 2.4) : 0); o.updateMatrix(); ins.setMatrixAt(i, o.matrix);
  }
  ins.instanceMatrix.needsUpdate = true;
  return <>
    {paths.map((c, i) => <mesh key={i} material={tubeMat}><tubeGeometry args={[c, 96, i === 0 ? 0.011 : 0.007, 10, false]} /></mesh>)}
    <primitive object={sugar} /><primitive object={ins} />
  </>;
};

// ---------- scene ----------
export const BodySet: React.FC<{t: number; lt: number; mode: 'blood' | 'pancreas' | 'liver' | 'fat'}> = ({t, lt, mode}) => {
  const {obj, B, glass} = useBody();
  glass.userData.k.value = mode === 'blood' ? 0.6 : 0.18;
  const ch = B['spine_03'], mid = B['spine_02'], low = B['spine_01'];
  const liverP = add(mid, [-0.07, -0.005, 0.045]);
  const panP = add(low, [0.0, 0.055, 0.02]);
  const stomP = add(mid, [0.07, -0.02, 0.04]);
  const heartP = add(ch, [0.03, -0.01, 0.055]);
  const flood = mode === 'blood' ? sm(0.15, 1.8, lt) : 1;
  const insulin = mode === 'pancreas' ? sm(0.2, 1.2, lt) : mode === 'blood' ? 0 : 0.25;
  const pulse = mode === 'pancreas' ? Math.pow(0.5 + 0.5 * Math.sin(lt * 9), 3) * sm(0.1, 0.6, lt) : 0;
  const fat = mode === 'fat' ? sm(0.1, 1.9, lt) : 0;
  let cam: {p: number[]; look: number[]; fov: number};
  if (mode === 'blood') cam = {p: mix3([0.6, 1.05, 3.6], [0.25, 1.15, 2.3], eo(lt / 2.5)), look: mix3([0, 0.95, 0], [0, 1.1, 0], eo(lt / 2.5)), fov: 36};
  else if (mode === 'pancreas') cam = {p: mix3(add(panP, [0.18, -0.12, 0.78]), add(panP, [0.08, -0.06, 0.56]), eo(lt / 2.5)), look: add(panP, [0.02, 0.0, 0]), fov: 30};
  else { const a = mix(-0.5, 0.15, eo((t - 12.2) / 4.2)); const r = mode === 'liver' ? 1.05 : 0.9; cam = {p: add(liverP, [Math.sin(a) * r, 0.1, Math.cos(a) * r]), look: add(liverP, [0, -0.01, 0]), fov: 30}; }
  return <>
    <Backdrop floor="#7ab4ff" wall="#3f86ea" top="#2a62c8" wallZ={-4} R={2.5} fogK={0} />
    <hemisphereLight args={['#f2f8ff', '#6aa0ff', 0.4]} />
    <spotLight position={[1.6, 4.2, 3.4]} angle={0.6} penumbra={1} intensity={45} color="#ffffff" castShadow shadow-mapSize={[1024, 1024]} />
    <directionalLight position={[-2, 2, -2]} intensity={0.9} color="#cfe6ff" />
    <pointLight position={add(mid, [0.05, 0.05, 0.35])} intensity={1.2} color="#fff0e6" distance={1.2} />
    <group position={[0, 0, 0]}>
      <primitive object={obj} />
      <Liver p={liverP} fat={fat} t={t} />
      {mode !== 'pancreas' && <Stomach p={stomP} />}
      <Pancreas p={panP} pulse={pulse} />
      <SmallHeart p={heartP} t={t} />
      <Vessels B={B} t={t} flood={flood} insulin={insulin} src={panP} />
    </group>
    <Cam lt={lt} t={t} {...cam} />
  </>;
};
