import { useEffect, useRef, useState } from 'react';

/**
 * The verified medal: a small 3D shield that turns on its own, slows to a stop
 * under the pointer so an owner can spin it themselves, and keeps whatever
 * finish they pick. One finish is shared by the profile header and the rail
 * card, so it is kept in localStorage beside the other panel preferences
 * rather than in either page's state.
 */
export const MEDAL_TONES = [
  { id: 'gold', label: 'Gold', c1: '#fff3b0', c2: '#e8b923', c3: '#8a5a00', ink: '#101510' },
  { id: 'emerald', label: 'Emerald', c1: '#b6ffe0', c2: '#17c48a', c3: '#05543a', ink: '#232a16' },
  { id: 'sapphire', label: 'Sapphire', c1: '#c4e0ff', c2: '#3b82f6', c3: '#0a2a7a', ink: '#232a16' },
  { id: 'amethyst', label: 'Amethyst', c1: '#ead2ff', c2: '#9b5cf0', c3: '#3a1480', ink: '#232a16' },
  { id: 'rose', label: 'Rose', c1: '#ffd0e0', c2: '#f0508a', c3: '#7a0f3a', ink: '#232a16' },
  { id: 'platinum', label: 'Platinum', c1: '#ffffff', c2: '#c3ccd9', c3: '#5b6678', ink: '#1f2a3d' },
];

const KEY = 'medal_tone';
const listeners = new Set();

function readTone() {
  try {
    const v = localStorage.getItem(KEY);
    return MEDAL_TONES.some((t) => t.id === v) ? v : 'gold';
  } catch {
    return 'gold';
  }
}

/** Shared finish: every mounted medal re-reads when another one changes it. */
export function useMedalTone() {
  const [tone, setLocal] = useState(readTone);

  useEffect(() => {
    const sync = () => setLocal(readTone());
    listeners.add(sync);
    return () => { listeners.delete(sync); };
  }, []);

  function setTone(next) {
    try { localStorage.setItem(KEY, next); } catch { /* private mode: keep it for this tab only */ }
    listeners.forEach((fn) => fn());
  }

  return [tone, setTone];
}

/* Every part of the medal is prefixed: the panel already owns short global
   class names like .b and .a, and an unprefixed span would wear a button. */
const LAYERS = (
  <>
    <span className="vm-l vm-bk" />
    <span className="vm-l vm-e1" />
    <span className="vm-l vm-e2" />
    <span className="vm-l vm-e3" />
    <span className="vm-l vm-rim" />
    <span className="vm-l vm-face" />
    <span className="vm-l vm-facets" />
    <span className="vm-l vm-shine" />
    <svg className="vm-tick vm-tick-ghost" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10.5l4.5 4.5L17 5" /></svg>
    <svg className="vm-tick" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10.5l4.5 4.5L17 5" /></svg>
  </>
);

export function VerifiedMedal({ label = 'Verified', small = false, title = 'Verified owner — drag to rotate' }) {
  const [tone] = useMedalTone();
  const sceneRef = useRef(null);
  const badgeRef = useRef(null);
  const [grabbing, setGrabbing] = useState(false);

  // Drag spins the medal by hand; the CSS keyframes come back when the hand
  // leaves, so the badge never sits still and never fights the pointer.
  useEffect(() => {
    const scene = sceneRef.current;
    const badge = badgeRef.current;
    if (!scene || !badge || small) return undefined;

    let drag = false;
    let lx = 0;
    let ly = 0;
    let ry = 0;
    let rx = -8;
    let idle = 0;

    const down = (e) => {
      drag = true;
      clearTimeout(idle);
      lx = e.clientX;
      ly = e.clientY;
      scene.classList.add('active');
      setGrabbing(true);
      const m = getComputedStyle(badge).transform;
      const v = m && m !== 'none' ? m.match(/matrix3d\((.+)\)/) : null;
      if (v) {
        const a = v[1].split(',').map(Number);
        ry = (Math.atan2(a[8], a[0]) * 180) / Math.PI;
      }
      badge.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
      if (scene.setPointerCapture) scene.setPointerCapture(e.pointerId);
    };
    const move = (e) => {
      if (!drag) return;
      ry += (e.clientX - lx) * 1.2;
      rx = Math.max(-40, Math.min(40, rx - (e.clientY - ly) * 0.8));
      lx = e.clientX;
      ly = e.clientY;
      badge.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
    };
    const up = () => {
      if (!drag) return;
      drag = false;
      idle = setTimeout(() => {
        if (drag) return;
        scene.classList.remove('active');
        badge.style.transform = '';
        rx = -8;
        setGrabbing(false);
      }, 1500);
    };

    scene.addEventListener('pointerdown', down);
    scene.addEventListener('pointermove', move);
    scene.addEventListener('pointerup', up);
    scene.addEventListener('pointercancel', up);
    return () => {
      clearTimeout(idle);
      scene.removeEventListener('pointerdown', down);
      scene.removeEventListener('pointermove', move);
      scene.removeEventListener('pointerup', up);
      scene.removeEventListener('pointercancel', up);
    };
  }, [small]);

  return (
    <span className={`vm${small ? ' sm' : ''}`} data-tone={tone}>
      <span className="vm-wrap" title={title}>
        <span className="vm-inner">
          <span className="vm-glow" />
          <span className="vm-scene" ref={sceneRef} role="img" aria-label={title}>
            <span className={`vm-badge${grabbing ? ' grab' : ''}`} ref={badgeRef}>{LAYERS}</span>
          </span>
          <span className="vm-shadow" />
          <span className="vm-sp vm-spa">✦</span>
          <span className="vm-sp vm-spb">✦</span>
          <span className="vm-sp vm-spc">✦</span>
        </span>
      </span>
      {!small && label && <span className="vm-text">{label}</span>}
    </span>
  );
}

/** The finish swatches, under the name on the profile card. */
export function MedalTones() {
  const [tone, setTone] = useMedalTone();
  return (
    <div className="vm-tones">
      Badge style
      {MEDAL_TONES.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-label={t.label}
          aria-pressed={tone === t.id}
          onClick={() => setTone(t.id)}
          style={{ background: `linear-gradient(135deg,${t.c1},${t.c2},${t.c3})` }}
        />
      ))}
    </div>
  );
}
