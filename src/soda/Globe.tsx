// The globe turns to New Zealand (Invercargill), a pin drops
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useTexture} from '@react-three/drei';
import {useThree} from '@react-three/fiber';
import {staticFile} from 'remotion';
import {Cam, rnd, cl, eo, mix, mix3, softDot} from './kit';

const LON = 168.35, LAT = -46.41; // Invercargill
const dir = (lon: number, lat: number, r = 1) => {
  const phi = ((lon + 180) / 360) * Math.PI * 2, la = (lat * Math.PI) / 180;
  return new THREE.Vector3(-Math.cos(phi) * Math.cos(la) * r, Math.sin(la) * r, Math.sin(phi) * Math.cos(la) * r);
};

// screen-filling dusk gradient instead of black space
const useSky = () => useMemo(() => {
  const c = document.createElement('canvas'); c.width = 16; c.height = 512; const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#1b2f86'); g.addColorStop(0.55, '#3b3aa8'); g.addColorStop(0.85, '#8a4ab0'); g.addColorStop(1, '#d0628a');
  x.fillStyle = g; x.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}, []);

const atmoMat = () => {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    uniforms: {c: {value: new THREE.Color('#7fd0ff')}},
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 c; varying vec3 vN; varying vec3 vV; void main(){ float k = pow(clamp(1.0 + dot(vN, vV) * 1.0, 0.0, 1.0), 3.0); gl_FragColor = vec4(c * k * 1.1, k * 0.8); }',
  });
  return m;
};

export const GlobeSet: React.FC<{t: number; lt: number}> = ({t, lt}) => {
  const sky = useSky(); const {scene} = useThree(); scene.background = sky;
  const [col, em] = useTexture([staticFile('soda/earth_col.jpg'), staticFile('soda/earth_em.jpg')]);
  col.colorSpace = em.colorSpace = THREE.SRGBColorSpace; col.anisotropy = em.anisotropy = 8;
  const {mat, atmo} = useMemo(() => ({
    mat: new THREE.MeshStandardMaterial({map: col, emissiveMap: em, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.0, roughness: 0.6, metalness: 0}),
    atmo: atmoMat(),
  }), [col, em]);
  // rotate so New Zealand ends facing the camera
  const d = dir(LON, LAT);
  const aEnd = -Math.atan2(d.x, d.z), bEnd = (-LAT * Math.PI) / 180 * -1;
  const k = eo(lt / 1.5);
  const a = mix(aEnd + 2.2, aEnd, k), b = mix(0.35, bEnd, k);
  const pin = dir(LON, LAT, 1.003);
  const drop = eo((lt - 1.0) / 0.35);
  const ring = ((lt - 1.2) % 0.9) / 0.9;
  return <>
    <ambientLight intensity={0.25} color="#c8d8ff" />
    <directionalLight position={[-3, 2, 4]} intensity={2.6} color="#fff2e0" />
    <directionalLight position={[3, -1, -2]} intensity={1.2} color="#ff7ab0" />
    {/* a few soft stars */}
    {Array.from({length: 40}, (_, i) => <sprite key={i} position={[(rnd(i) - 0.5) * 9, (rnd(i + 30) - 0.5) * 14, -6 - rnd(i + 9) * 4]} scale={[0.05 + rnd(i + 4) * 0.08, 0.05 + rnd(i + 4) * 0.08, 1]}>
      <spriteMaterial map={softDot()} color="#ffffff" transparent opacity={0.5 + 0.4 * Math.sin(t * 2 + i)} depthWrite={false} toneMapped={false} />
    </sprite>)}
    <group rotation={[b, 0, 0]}>
      <group rotation={[0, a, 0]}>
        <mesh material={mat}><sphereGeometry args={[1, 128, 96]} /></mesh>
        {lt > 1.0 && <group position={pin} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), pin.clone().normalize())}>
          <mesh position={[0, 0.06 * drop, 0]}><sphereGeometry args={[0.018, 20, 16]} /><meshBasicMaterial color="#ff3b4e" toneMapped={false} /></mesh>
          <mesh position={[0, 0.03 * drop, 0]}><cylinderGeometry args={[0.003, 0.003, 0.06 * drop, 8]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
          {lt > 1.2 && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}><ringGeometry args={[0.01 + ring * 0.09, 0.016 + ring * 0.095, 48]} /><meshBasicMaterial color="#ff5a6a" transparent opacity={1 - ring} toneMapped={false} depthWrite={false} /></mesh>}
        </group>}
      </group>
    </group>
    <mesh material={atmo} scale={1.12}><sphereGeometry args={[1, 64, 48]} /></mesh>
    <Cam lt={lt} t={t} p={mix3([0.0, 0.0, 6.0], [0.0, -0.05, 3.7], eo(lt / 1.8))} look={[0, 0, 0]} fov={36} />
  </>;
};
