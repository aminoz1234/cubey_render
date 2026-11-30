// Shared 3D kit for the glowing-character scenes (Three.js via @remotion/three)
import React, {useMemo, useEffect, useRef} from 'react';
import {useCurrentFrame, useVideoConfig, staticFile} from 'remotion';
import {useGLTF} from '@react-three/drei';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {clone as skClone} from 'three/examples/jsm/utils/SkeletonUtils.js';

export const UAL1 = staticFile('3d/UAL1_Standard.glb');
export const UAL2 = staticFile('3d/UAL2_Standard.glb');

// glowing body: dark core, bright fresnel rim, faceless
export const glowMat = (rim: string, core = '#0b0f16', rimK = 2.6, coreGlow = 0.12) => {
  const m = new THREE.MeshStandardMaterial({color: core, roughness: 0.55, metalness: 0.1, emissive: new THREE.Color(rim), emissiveIntensity: coreGlow});
  m.onBeforeCompile = (sh) => {
    sh.uniforms.rimColor = {value: new THREE.Color(rim)};
    sh.uniforms.rimK = {value: rimK};
    sh.fragmentShader = 'uniform vec3 rimColor; uniform float rimK;\n' + sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float fres = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.2);
       totalEmissiveRadiance += rimColor * fres * rimK;`);
  };
  return m;
};

type CharProps = {
  src?: string; clip: string; t: number; speed?: number; offset?: number;
  color?: string; position?: [number, number, number]; rotation?: number; scale?: number; rimK?: number; coreGlow?: number;
  clip2?: string; blendAt?: number; blendDur?: number; holdEnd?: boolean;
};
// one glowing character, animation driven by the frame time (deterministic)
export const Char: React.FC<CharProps> = ({src = UAL1, clip, t, speed = 1, offset = 0, color = '#7fd4ff', position = [0, 0, 0], rotation = 0, scale = 1, rimK = 2.6, coreGlow = 0.12, clip2, blendAt = 0, blendDur = 0.4, holdEnd}) => {
  const gltf: any = useGLTF(src);
  const gltf2: any = useGLTF(src === UAL1 ? UAL2 : UAL1);
  const {obj, mixer, a1, a2} = useMemo(() => {
    const obj = skClone(gltf.scene) as THREE.Object3D;
    const mat = glowMat(color, '#0b0f16', rimK, coreGlow);
    obj.traverse((o: any) => {
      if (o.isMesh) { o.material = mat; o.frustumCulled = false; }
    });
    const mixer = new THREE.AnimationMixer(obj);
    const all = [...gltf.animations, ...gltf2.animations];
    const find = (n: string) => all.find((a: THREE.AnimationClip) => a.name === n) || all[0];
    const a1 = mixer.clipAction(find(clip)); a1.play();
    let a2: THREE.AnimationAction | null = null;
    if (clip2) { a2 = mixer.clipAction(find(clip2)); a2.play(); }
    if (holdEnd) { a1.setLoop(THREE.LoopOnce, 1); a1.clampWhenFinished = true; }
    return {obj, mixer, a1, a2};
  }, [gltf, gltf2, color, clip, clip2, rimK, coreGlow, holdEnd]);
  const tt = Math.max(0, t * speed + offset);
  if (a2) {
    const w = THREE.MathUtils.clamp((t - blendAt) / blendDur, 0, 1);
    a1.setEffectiveWeight(1 - w); a2.setEffectiveWeight(w);
    a2.time = Math.max(0, (t - blendAt) * speed);
  }
  a1.time = holdEnd ? Math.min(tt, a1.getClip().duration - 0.01) : tt % a1.getClip().duration;
  if (a2 && !a2.loop) a2.time = Math.min(a2.time, a2.getClip().duration - 0.01);
  mixer.update(0);
  return <primitive object={obj} position={position} rotation={[0, rotation, 0]} scale={scale} />;
};

// camera rig: position + look target, set every frame
export const Cam: React.FC<{p: [number, number, number]; look: [number, number, number]; fov?: number}> = ({p, look, fov = 35}) => {
  const {camera} = useThree();
  camera.position.set(...p);
  (camera as THREE.PerspectiveCamera).fov = fov;
  (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  camera.lookAt(...look);
  return null;
};

export const lerp3 = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k) as [number, number, number];
export const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

// glowing can (generic, not the real artwork)
export const GlowCan: React.FC<{position?: [number, number, number]; color?: string; scale?: number; rot?: number}> = ({position = [0, 0, 0], color = '#ff2e88', scale = 1, rot = 0}) => (
  <group position={position} scale={scale} rotation={[0, rot, 0]}>
    <mesh position={[0, 0.12, 0]}>
      <cylinderGeometry args={[0.035, 0.035, 0.24, 24]} />
      <meshStandardMaterial color="#111" emissive={color} emissiveIntensity={1.6} roughness={0.3} metalness={0.6} />
    </mesh>
    <mesh position={[0, 0.245, 0]}>
      <cylinderGeometry args={[0.03, 0.035, 0.012, 24]} />
      <meshStandardMaterial color="#ccc" metalness={1} roughness={0.25} />
    </mesh>
  </group>
);

// wireframe-ish line-art box room (ironic-style white line sets)
export const LineBox: React.FC<{size: [number, number, number]; position?: [number, number, number]; color?: string; opacity?: number}> = ({size, position = [0, 0, 0], color = '#e9e1cf', opacity = 0.5}) => {
  const geo = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(...size)), [size[0], size[1], size[2]]);
  return <lineSegments geometry={geo} position={position}><lineBasicMaterial color={color} transparent opacity={opacity} /></lineSegments>;
};

// ---------- real people: Universal Base Characters (CC0) + hair, driven by UAL clips ----------
const UBC = (n: string) => staticFile(`3d/ubc/${n}.gltf`);
export const BODY = {male: UBC('Superhero_Male_FullBody'), female: UBC('Superhero_Female_FullBody')};
export const HAIR = {parted: UBC('Hair_SimpleParted'), buzzed: UBC('Hair_Buzzed'), long: UBC('Hair_Long'), buns: UBC('Hair_Buns'), beard: UBC('Hair_Beard'), buzzedF: UBC('Hair_BuzzedFemale')};
const BROWS = {male: UBC('Eyebrows_Regular'), female: UBC('Eyebrows_Female')};

// moody people: keep their real textures, darken a little, add a coloured rim light.
// Optional clothes: each vertex is coloured by the bone that moves it (skin / shirt / pants / shoes)
// and clothed parts are pushed out along the normal so they read as loose fabric, not muscles.
type Outfit = {shirt: string; pants: string; shoes: string};
const CAT = (name: string) => {
  if (/^(Head|neck|hand|index|middle|pinky|ring|thumb)/.test(name)) return 0;
  if (/^(foot|ball)/.test(name)) return 3;
  if (/^(thigh|calf|pelvis|root)/.test(name)) return 2;
  return 1; // spine, clavicle, upper/lower arm
};
const rimify = (m: THREE.Material, rim: string, k: number, dark: number, cats?: number[], outfit?: Outfit) => {
  const mm = (m as THREE.MeshStandardMaterial).clone();
  mm.color = (mm.color || new THREE.Color(1, 1, 1)).clone().multiplyScalar(dark);
  if (cats) { mm.normalMap = null; mm.roughnessMap = null; mm.roughness = 0.75; }
  mm.onBeforeCompile = (sh) => {
    sh.uniforms.rimColor = {value: new THREE.Color(rim)};
    sh.uniforms.rimK = {value: k};
    if (cats && outfit) {
      sh.uniforms.boneCat = {value: cats.concat(Array(128 - cats.length).fill(1)).slice(0, 128)};
      sh.uniforms.cShirt = {value: new THREE.Color(outfit.shirt)};
      sh.uniforms.cPants = {value: new THREE.Color(outfit.pants)};
      sh.uniforms.cShoes = {value: new THREE.Color(outfit.shoes)};
      sh.vertexShader = 'uniform float boneCat[128];\nvarying float vCat;\nvec3 qPos;\n' + sh.vertexShader.replace(
        '#include <skinbase_vertex>',
        `#include <skinbase_vertex>
         int bi = int(skinIndex.x); float bw = skinWeight.x;
         if (skinWeight.y > bw) { bi = int(skinIndex.y); bw = skinWeight.y; }
         if (skinWeight.z > bw) { bi = int(skinIndex.z); bw = skinWeight.z; }
         if (skinWeight.w > bw) { bi = int(skinIndex.w); }
         vCat = boneCat[bi];
         // everyday-person proportions: slimmer torso, arms and legs, flat shirt front
         vec3 q = position;
         if (abs(q.x) < 0.21 && q.y > 0.85 && q.y < 1.56) {
           q.x *= 0.86; q.z *= 0.9;
           if (q.y > 1.12 && q.y < 1.52 && q.z > 0.075 && vCat > 0.5) { q.z = 0.075 + (q.z - 0.075) * 0.25; objectNormal = normalize(mix(objectNormal, vec3(sign(q.x) * 0.25, 0.0, 1.0), 0.85)); }
           if (q.y > 1.0 && q.y < 1.2 && q.z > 0.07 && vCat > 0.5) { q.z = 0.07 + (q.z - 0.07) * 0.5; objectNormal = normalize(mix(objectNormal, vec3(0.0, 0.0, 1.0), 0.5)); }
         }
         if (abs(q.x) >= 0.21 && q.y > 1.2 && q.y < 1.65) { q.y = 1.45 + (q.y - 1.45) * 0.78; q.z = -0.05 + (q.z + 0.05) * 0.78; q.x = sign(q.x) * (0.21 + (abs(q.x) - 0.21) * 0.97); }
         if (q.y < 0.98 && q.y > 0.12) { q.x = sign(q.x) * (0.1 + (abs(q.x) - 0.1) * 0.82); q.z = -0.03 + (q.z + 0.03) * 0.82; }
         qPos = q;
`).replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         transformed = qPos;
         float infl = vCat > 0.5 && vCat < 1.5 ? 0.035 : (vCat > 1.5 && vCat < 2.5 ? 0.024 : (vCat > 2.5 ? 0.03 : 0.0));
         transformed += objectNormal * infl;`);
      sh.fragmentShader = 'uniform vec3 cShirt; uniform vec3 cPants; uniform vec3 cShoes;\nvarying float vCat;\n' + sh.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float cc = floor(vCat + 0.5);
         if (cc > 0.5 && cc < 1.5) diffuseColor.rgb = cShirt;
         else if (cc > 1.5 && cc < 2.5) diffuseColor.rgb = cPants;
         else if (cc > 2.5) diffuseColor.rgb = cShoes;`);
    }
    sh.fragmentShader = 'uniform vec3 rimColor; uniform float rimK;\n' + sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float fres = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 3.2);
       totalEmissiveRadiance += rimColor * fres * rimK;`);
  };
  mm.customProgramCacheKey = () => (cats ? 'cloth' : 'plain') + rim + k;
  return mm;
};

type HumanProps = {
  body?: 'male' | 'female'; hair?: keyof typeof HAIR; beard?: boolean; clip: string; t: number; speed?: number; offset?: number;
  rim?: string; rimK?: number; dark?: number; position?: [number, number, number]; rotation?: number; scale?: number;
  clip2?: string; blendAt?: number; blendDur?: number; holdEnd?: boolean; skin?: string; outfit?: Outfit; boneOut?: Record<string, [number, number, number]>;
};
export const Human: React.FC<HumanProps> = ({body = 'male', hair = 'parted', beard, clip, t, speed = 1, offset = 0, rim = '#7fd4ff', rimK = 1.6, dark = 0.85, position = [0, 0, 0], rotation = 0, scale = 1, clip2, blendAt = 0, blendDur = 0.4, holdEnd, skin, outfit = {shirt: '#2b2f3a', pants: '#1c2433', shoes: '#141414'}, boneOut}) => {
  const g: any = useGLTF(BODY[body]);
  const h: any = useGLTF(HAIR[hair]);
  const br: any = useGLTF(BROWS[body]);
  const bd: any = useGLTF(HAIR.beard);
  const a1g: any = useGLTF(UAL1);
  const a2g: any = useGLTF(UAL2);
  const {obj, mixer, act1, act2} = useMemo(() => {
    const obj = skClone(g.scene) as THREE.Object3D;
    let skel: THREE.Skeleton | null = null;
    obj.traverse((o: any) => { if (o.isSkinnedMesh && !skel) skel = o.skeleton; });
    const cats = (skel as any).bones.map((b: THREE.Bone) => CAT(b.name));
    obj.traverse((o: any) => {
      if (o.isMesh) {
        o.frustumCulled = false;
        const isBody = /Superhero/i.test((o.material && o.material.name) || '');
        o.material = rimify(o.material, rim, rimK, dark, isBody ? (o.skeleton ? o.skeleton.bones.map((b: THREE.Bone) => CAT(b.name)) : cats) : undefined, isBody ? outfit : undefined);
        if (skin && isBody) o.material.color = new THREE.Color(skin);
      }
    });
    const byName: Record<string, THREE.Bone> = {};
    (skel as any).bones.forEach((b: THREE.Bone) => { byName[b.name] = b; });
    const attach = (src: any, col?: string) => {
      const c = skClone(src.scene) as THREE.Object3D;
      const meshes: any[] = [];
      c.traverse((o: any) => { if (o.isSkinnedMesh) meshes.push(o); });
      meshes.forEach((m) => {
        const bones = m.skeleton.bones.map((b: THREE.Bone) => byName[b.name] || b);
        const sk = new THREE.Skeleton(bones, m.skeleton.boneInverses);
        m.removeFromParent();
        m.material = rimify(m.material, rim, rimK * 0.6, col ? 1 : dark);
        if (col) (m.material as THREE.MeshStandardMaterial).color = new THREE.Color(col);
        m.frustumCulled = false;
        obj.add(m);
        m.bind(sk, m.bindMatrix);
      });
    };
    attach(h); attach(br); if (beard) attach(bd);
    const mixer = new THREE.AnimationMixer(obj);
    const all = [...a1g.animations, ...a2g.animations];
    const find = (n: string) => all.find((a: THREE.AnimationClip) => a.name === n) || all[0];
    const act1 = mixer.clipAction(find(clip)); act1.play();
    let act2: THREE.AnimationAction | null = null;
    if (clip2) { act2 = mixer.clipAction(find(clip2)); act2.play(); }
    if (holdEnd) { act1.setLoop(THREE.LoopOnce, 1); act1.clampWhenFinished = true; }
    return {obj, mixer, act1, act2};
  }, [g, h, br, bd, a1g, a2g, clip, clip2, rim, rimK, dark, beard, holdEnd, skin, outfit.shirt, outfit.pants, outfit.shoes]);
  const tt = Math.max(0, t * speed + offset);
  if (act2) {
    const w = THREE.MathUtils.clamp((t - blendAt) / blendDur, 0, 1);
    act1.setEffectiveWeight(1 - w); act2.setEffectiveWeight(w);
    const d2 = act2.getClip().duration;
    act2.time = Math.min(Math.max(0, (t - blendAt) * speed), d2 - 0.01);
  }
  const d1 = act1.getClip().duration;
  act1.time = holdEnd ? Math.min(tt, d1 - 0.01) : tt % d1;
  mixer.update(0);
  if (boneOut) {
    // bone positions in the parent's space (same space as this Human's position/rotation props)
    const root = new THREE.Matrix4().compose(new THREE.Vector3(...position), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotation, 0)), new THREE.Vector3(scale, scale, scale));
    const saveP = obj.position.clone(), saveR = obj.rotation.clone(), saveS = obj.scale.clone(), par = obj.parent;
    obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.scale.set(1, 1, 1);
    if (par) par.remove(obj);
    obj.updateMatrixWorld(true);
    obj.traverse((o: any) => { if (o.isBone) { const v = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(root); boneOut[o.name] = [v.x, v.y, v.z]; } });
    obj.position.copy(saveP); obj.rotation.copy(saveR); obj.scale.copy(saveS);
    if (par) par.add(obj);
  }
  return <primitive object={obj} position={position} rotation={[0, rotation, 0]} scale={scale} />;
};

useGLTF.preload(UAL1);
useGLTF.preload(UAL2);
