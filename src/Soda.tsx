// "What happens if you drank 10 sodas a day" — vertical Short, three.js
import React, {Suspense, useEffect, useState} from 'react';
import {AbsoluteFill, useCurrentFrame, staticFile, Img, delayRender, continueRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {EffectComposer, Bloom, Vignette, Noise, ToneMapping} from '@react-three/postprocessing';
import {ToneMappingMode, BlendFunction} from 'postprocessing';
import {Env, Cam, cl, sm, eo, mix, mix3} from './soda/kit';
import {TableSet, canPos} from './soda/Table';
import {BodySet} from './soda/Body';
import {PhoneSet} from './soda/Phone';
import {GlobeSet} from './soda/Globe';
import {FridgeSet, HeartSet, MorningSet} from './soda/Night';
import WARP from '../public/soda/warp.json';
import VOW from '../public/soda/words.json';

export const SODA_FPS = 30;
// script lines with estimated start times (warped to the real voice once it exists)
export const LINES: [number, string][] = [
  [0.0, "If you drank ten sodas a day, here's what happens to your body."],
  [3.5, "That's almost 400 grams of sugar."],
  [5.8, 'Every single day.'],
  [7.2, 'So your blood sugar shoots up, and your pancreas floods you with insulin just to keep up.'],
  [12.2, 'Then your liver turns the rest into fat, and starts storing it inside itself.'],
  [16.4, "That's why Cubey shows you the sugar in what you drink."],
  [19.5, "Snap it, see it. It's out on Android now."],
  [22.5, 'And it can get way worse.'],
  [24.2, 'A mom in New Zealand drank about ten liters of Coke a day,'],
  [27.8, 'until her heart just stopped.'],
  [29.9, 'She was thirty.'],
  [31.5, 'So be honest... how many did you have today?'],
];
const W2: [number, number][] = (WARP as any).pts || [];
export const SODA_END = (WARP as any).end || 34.6;
const toScript = (t: number) => {
  if (W2.length < 2) return t;
  for (let i = 0; i < W2.length - 1; i++) { const [a, sa] = W2[i], [b, sb] = W2[i + 1]; if (t <= b) return sa + (sb - sa) * cl((t - a) / (b - a)); }
  const [a, sa] = W2[W2.length - 1]; return sa + (t - a);
};

// ---------------- shots ----------------
type Shot = {a: number; r: (lt: number, t: number) => React.ReactNode; post?: {bloom?: number; vig?: number}};
const C = canPos;
const PZ = -0.8, TOP: [number, number, number] = [0, 3 * 1.224 + 1.22, -0.8];
const SHOTS: Shot[] = [
  // 1. ten cans slam down into a pyramid (frame one already moving)
  {a: 0, r: (lt, t) => <>
    <TableSet t={t} slam0={-0.72} />
    <Cam lt={lt + 1} t={t} p={mix3([0.35, 2.3, 8.6], [0, 2.4, 7.7], eo(lt / 1.9))} look={[0, 2.35, PZ]} fov={38} shake={t < 0.8 ? 0.018 * Math.abs(Math.sin(t * 30)) : 0} />
  </>},
  // 2. macro: the top can pops open, slow fizz
  {a: 1.9, r: (lt, t) => <>
    <TableSet t={t} slam0={-9} open0={2.05} openK={9} />
    <Cam lt={lt} t={t} p={mix3([0.9, TOP[1] + 0.75, PZ + 1.45], [0.7, TOP[1] + 0.6, PZ + 1.2], eo(lt / 1.6))} look={[0, TOP[1] - 0.05, PZ + 0.05]} fov={30} />
  </>},
  // 3. 400 grams of sugar rains into a heap in front of the cans
  {a: 3.5, r: (lt, t) => <>
    <TableSet t={t} slam0={-9} pour0={3.45} pourDur={2.2} />
    <Cam lt={lt} t={t} p={mix3([0.3, 1.5, 5.4], [0.0, 2.6, 5.0], eo(lt / 2.3))} look={mix3([0, 1.0, 0.4], [0, 0.6, 0.6], eo(lt / 2.3))} fov={38} />
  </>},
  // 4. every single day: time-lapse, the set repeats into the dark
  {a: 5.8, r: (lt, t) => <>
    <TableSet t={t} slam0={-9} built copies={Math.floor(cl(lt / 1.2) * 6.99)} day={0.5 + 0.5 * Math.sin(lt * 9)} />
    <Cam lt={lt} t={t} p={mix3([0, 3.2, 6.0], [0, 7.5, 11.5], eo(lt / 1.5))} look={[0, 1.4, -2.2]} fov={40} />
  </>},
  // 5. glass body, blood sugar shoots up
  {a: 7.2, r: (lt, t) => <BodySet t={t} lt={lt} mode="blood" />},
  // 6. pancreas pumps insulin
  {a: 9.28, r: (lt, t) => <BodySet t={t} lt={lt} mode="pancreas" />},
  // 7. liver
  {a: 12.2, r: (lt, t) => <BodySet t={t} lt={lt} mode="liver" />},
  // 8. liver fills with fat
  {a: 13.9, r: (lt, t) => <BodySet t={t} lt={lt} mode="fat" />},
  // 9-10. Cubey scans a can
  {a: 16.4, r: (lt, t) => <PhoneSet t={t} lt={lt} mode="scan" />},
  {a: 20.1, r: (lt, t) => <PhoneSet t={t} lt={lt} mode="result" />},
  // 11. way worse: the lights go red, the top can falls
  {a: 22.5, r: (lt, t) => <>
    <TableSet t={lt} slam0={-9} built mood={eo(lt / 0.5)} fallen={9} bokeh={0.6} />
    <Cam lt={lt} t={t} p={mix3([1.6, 1.6, 6.4], [1.2, 1.5, 5.6], eo(lt / 1.7))} look={[0.4, 2.2, PZ]} fov={40} />
  </>},
  // 12. New Zealand
  {a: 24.2, r: (lt, t) => <GlobeSet t={t} lt={lt} />},
  // 13. the fridge full of bottles
  {a: 25.15, r: (lt, t) => <FridgeSet t={t} lt={lt} />},
  // 14. the heart stops
  {a: 27.8, r: (lt, t) => <HeartSet t={t} lt={lt} stop={1.1} />},
  // 15. she was thirty: morning, one bottle
  {a: 29.9, r: (lt, t) => <MorningSet t={t} lt={lt} />},
  // 16. back to the ten cans (loops into frame one)
  {a: 31.5, r: (lt, t) => <>
    <TableSet t={t} slam0={-9} />
    <Cam lt={lt} t={t} p={mix3([0, 2.6, 6.0], [0.3, 2.3, 8.6], eo(lt / 3.2))} look={[0, 2.35, PZ]} fov={38} />
  </>},
];
const shotAt = (t: number) => { let i = 0; for (let k = 0; k < SHOTS.length; k++) if (t >= SHOTS[k].a) i = k; return i; };

const Post: React.FC<{bloom?: number; vig?: number}> = ({bloom = 0.9, vig = 0.55}) => (
  <EffectComposer multisampling={4}>
    <Bloom intensity={bloom} luminanceThreshold={0.8} luminanceSmoothing={0.3} mipmapBlur radius={0.75} />
    <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    <Vignette eskil={false} offset={0.28} darkness={vig} />
    <Noise opacity={0.035} blendFunction={BlendFunction.OVERLAY} />
  </EffectComposer>
);

const World: React.FC<{t: number}> = ({t}) => {
  const i = shotAt(t); const s = SHOTS[i]; const lt = t - s.a;
  return <>
    <Env k={1} />
    <group key={i}>{s.r(lt, t)}</group>
    <Post {...(s.post || {})} />
  </>;
};

// ---------------- 2D: captions + watermark ----------------
const YEL = '#FFD600';
const fontCss = `@font-face{font-family:PopX;src:url(${staticFile('soda/Poppins-Bold.ttf')});}`;
const estWords = () => {
  const out: {w: string; a: number; b: number}[] = [];
  LINES.forEach(([s, txt], i) => {
    const e = i + 1 < LINES.length ? LINES[i + 1][0] : SODA_END - 0.4;
    const ws = txt.split(' '); const d = (e - s - 0.2) / ws.length;
    ws.forEach((w, j) => out.push({w, a: s + j * d, b: s + (j + 1) * d}));
  });
  return out;
};
const WORDS = (VOW as any).length ? (VOW as any as {w: string; a: number; b: number}[]) : estWords();
const Captions: React.FC<{t: number}> = ({t}) => {
  const i = WORDS.findIndex((x) => t >= x.a - 0.02 && t < x.b + 0.2);
  if (i < 0) return null;
  const c0 = Math.floor(i / 3) * 3; const chunk = WORDS.slice(c0, c0 + 3);
  const pop = eo((t - WORDS[i].a) / 0.12);
  return <div style={{position: 'absolute', top: 1235, left: 60, right: 60, textAlign: 'center', fontFamily: 'PopX', fontSize: 86, lineHeight: 1.08, textTransform: 'uppercase', letterSpacing: -1}}>
    {chunk.map((x, k) => <span key={k} style={{display: 'inline-block', color: c0 + k === i ? YEL : '#fff', WebkitTextStroke: '11px #000', paintOrder: 'stroke fill', margin: '0 12px',
      transform: c0 + k === i ? `scale(${1 + 0.12 * (1 - pop)}) translateY(${-6 * (1 - pop)}px)` : 'none', textShadow: '0 6px 18px rgba(0,0,0,0.55)'}}>{x.w}</span>)}
  </div>;
};
const Mark: React.FC = () => <div style={{position: 'absolute', left: 44, top: 250, display: 'flex', alignItems: 'center', gap: 14, opacity: 0.9}}>
  <Img src={staticFile('soda/cubey_icon.png')} style={{width: 64, height: 64, borderRadius: 16, boxShadow: '0 4px 14px rgba(0,0,0,0.5)'}} />
  <span style={{fontFamily: 'PopX', fontSize: 40, color: '#fff', textShadow: '0 3px 10px rgba(0,0,0,0.7)'}}>Cubey</span>
</div>;

const Ready: React.FC<{h: number}> = ({h}) => {
  const {advance, invalidate} = useThree();
  useEffect(() => { let a = 0; const go = () => { a++; invalidate(); advance(performance.now()); if (a < 3) requestAnimationFrame(go); else continueRender(h); }; requestAnimationFrame(go); }, []);
  return null;
};
export const Soda: React.FC = () => {
  const [handle] = useState(() => delayRender('3d'));
  const f = useCurrentFrame(); const rt = f / SODA_FPS; const t = toScript(rt);
  // quick flash on the hard cuts
  const i = shotAt(t); const since = t - SHOTS[i].a; const fl = i > 0 ? Math.max(0, 1 - since / 0.1) * 0.35 : 0;
  return <AbsoluteFill style={{background: '#000'}}>
    <style>{fontCss}</style>
    <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, toneMapping: THREE.NoToneMapping, preserveDrawingBuffer: true}}>
      <Suspense fallback={null}><World t={t} /><Ready h={handle} /></Suspense>
    </ThreeCanvas>
    {fl > 0 && <AbsoluteFill style={{background: '#fff', opacity: fl, mixBlendMode: 'screen'}} />}
    <Captions t={rt} />
    <Mark />
  </AbsoluteFill>;
};
