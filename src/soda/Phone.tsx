// Cubey scans a can: phone with the real app screens (scan view, then the result)
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useTexture} from '@react-three/drei';
import {staticFile} from 'remotion';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {Cam, Can, cl, sm, eo, mix, mix3} from './kit';
import {TableLights} from './Table';

const PW = 0.78, PH = 1.58;
const roundRect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ShapeGeometry(s, 16); const p = g.attributes.position as THREE.BufferAttribute; const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
};

const Phone: React.FC<{screen: 'scan' | 'result'; scan: number; flash: number}> = ({screen, scan, flash}) => {
  const [tScan, tRes] = useTexture([staticFile('soda/screen_scan.png'), staticFile('soda/screen_result.png')]);
  [tScan, tRes].forEach((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; });
  const {body, scr, glass, frame} = useMemo(() => ({
    body: new RoundedBoxGeometry(PW, PH, 0.075, 6, 0.11),
    scr: roundRect(PW * 0.93, PW * 0.93 * 2, 0.085),
    glass: new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.0}),
    frame: new THREE.MeshPhysicalMaterial({color: '#1b1c20', metalness: 0.85, roughness: 0.28, clearcoat: 1, envMapIntensity: 1.2}),
  }), []);
  const sh = PW * 0.93 * 2;
  // scan line runs down the photo box (texture rows 194..1416 of 2160)
  const top = sh / 2 - (194 / 2160) * sh, bot = sh / 2 - (1416 / 2160) * sh;
  const ly = mix(top, bot, 0.5 - 0.5 * Math.cos(scan * Math.PI * 3));
  return <group>
    <mesh geometry={body} material={frame} castShadow />
    <mesh geometry={scr} position={[0, 0, 0.0385]}><meshBasicMaterial map={screen === 'scan' ? tScan : tRes} toneMapped={false} /></mesh>
    {screen === 'scan' && scan > 0 && scan < 1 && <>
      <mesh position={[0, ly, 0.04]}><planeGeometry args={[PW * 0.86, 0.008]} /><meshBasicMaterial color="#ffe14a" toneMapped={false} /></mesh>
      <mesh position={[0, ly + 0.05, 0.0395]}><planeGeometry args={[PW * 0.86, 0.1]} /><meshBasicMaterial color="#ffe14a" transparent opacity={0.18} toneMapped={false} /></mesh>
    </>}
    {flash > 0 && <mesh position={[0, 0, 0.041]} geometry={scr}><meshBasicMaterial color="#ffffff" transparent opacity={flash} toneMapped={false} /></mesh>}
    <mesh geometry={scr} position={[0, 0, 0.042]} material={glass} />
  </group>;
};

export const PhoneSet: React.FC<{t: number; lt: number; mode: 'scan' | 'result'}> = ({t, lt, mode}) => {
  const canP: [number, number, number] = [0, 0, -0.9];
  if (mode === 'scan') {
    // over the shoulder: the phone comes up in front of the can and scans it
    const up = eo(lt / 0.7);
    const pp = mix3([0.15, 0.6, 1.4], [0.05, 1.0, 1.25], up);
    const snap = lt > 3.1 ? Math.max(0, 1 - (lt - 3.1) / 0.25) : 0;
    return <>
      <TableLights />
      <Can p={canP} rot={0.6} open={1} seed={3} />
      <group position={pp} rotation={[-0.08, 0.05 - (1 - up) * 0.3, 0.02 * Math.sin(lt * 2)]}>
        <Phone screen={lt < 3.1 ? 'scan' : 'result'} scan={cl((lt - 0.5) / 2.5)} flash={snap} />
      </group>
      <Cam lt={lt} t={t} p={mix3([0.55, 1.35, 4.9], [0.35, 1.25, 4.3], eo(lt / 3))} look={mix3([0.0, 0.85, 0.2], [0.0, 0.95, 0.5], eo(lt / 3))} fov={34} />
    </>;
  }
  // result: the phone turns to us, close up on the screen
  const rot = mix(0.5, -0.12, eo(lt / 1.2));
  return <>
    <TableLights />
    <group position={[0, 1.15 + 0.02 * Math.sin(lt * 1.6), 0.6]} rotation={[-0.05, rot, 0.03]}>
      <Phone screen="result" scan={0} flash={0} />
    </group>
    <Cam lt={lt} t={t} p={mix3([0.15, 1.25, 3.6], [0.0, 1.18, 3.05], eo(lt / 3))} look={[0, 1.12, 0.6]} fov={34} />
  </>;
};
