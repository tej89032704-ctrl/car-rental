import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * "Account at a glance": four cards that each carry the accent of what they
 * report -- the shield for KYC, the phone for verification, a ring for a
 * completed profile, bubbles for plans. Every card tilts with the pointer and
 * fills with a spotlight under it, and the row keeps a live clock beside its
 * label so the section reads as a status board rather than a footnote.
 */

function tilt(e) {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  el.style.setProperty('--mx', `${x}px`);
  el.style.setProperty('--my', `${y}px`);
  el.style.setProperty('--ry', `${((x / r.width) - 0.5) * 8}deg`);
  el.style.setProperty('--rx', `${(0.5 - (y / r.height)) * 8}deg`);
}

function untilt(e) {
  e.currentTarget.style.setProperty('--rx', '0deg');
  e.currentTarget.style.setProperty('--ry', '0deg');
}

const Shield = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
    <path className="gl-tick" d="M8.5 12.5l2.5 2.5 4.5-5" />
  </svg>
);

const Phone = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />
  </svg>
);

const Star = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
  </svg>
);

export default function AccountGlance({ kycLabel, kycStatus, phoneVerified, profileCompleted, activeSubs }) {
  const navigate = useNavigate();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const clock = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const approved = kycStatus === 'approved';
  const pct = profileCompleted ? 100 : 0;

  return (
    <section className="gl">
      <div className="gl-head">
        <h2>Account at a glance</h2>
        <span className="gl-live"><i /><span>Live · {clock}</span></span>
      </div>

      <div className="gl-grid">
        {/* KYC: shield with a radar sweep and a tick that draws itself */}
        <article className="gl-card gl-k" style={{ '--i': 0 }} tabIndex={0}
          onPointerMove={tilt} onPointerLeave={untilt}>
          <span className="gl-scan" />
          <span className="gl-sp s1" /><span className="gl-sp s2" /><span className="gl-sp s3" /><span className="gl-sp s4" />
          <span className="gl-bar" />
          <div className="gl-ico">{Shield}</div>
          <div className="gl-val">{kycLabel}</div>
          <div className="gl-lbl">KYC status</div>
        </article>

        {/* Phone: rings until the number is verified, then fills in green */}
        <article className={`gl-card ${phoneVerified ? 'gl-k' : 'gl-p'}`} style={{ '--i': 1 }} tabIndex={0}
          onPointerMove={tilt} onPointerLeave={untilt}
          onClick={() => { if (!phoneVerified) navigate('/verify-otp'); }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !phoneVerified) navigate('/verify-otp'); }}>
          {!phoneVerified && <span className="gl-fill" />}
          {!phoneVerified && <span className="gl-wave w1" />}
          {!phoneVerified && <span className="gl-wave w2" />}
          <span className="gl-bar" />
          <div className="gl-ico">{phoneVerified ? Shield : Phone}</div>
          <div className="gl-val">
            {phoneVerified ? 'Verified ✓' : <>Verify now <span className="gl-arr">→</span></>}
          </div>
          <div className="gl-lbl">Phone verification</div>
        </article>

        {/* Profile: a ring and a striped meter that fill to the completion % */}
        <article className={`gl-card gl-r${profileCompleted ? ' on' : ''}`} style={{ '--i': 2 }} tabIndex={0}
          onPointerMove={tilt} onPointerLeave={untilt}>
          <span className="gl-bar" />
          <div className="gl-ico">
            <svg viewBox="0 0 28 28" aria-hidden="true">
              <circle className="gl-trk" cx="14" cy="14" r="12" strokeWidth="3" />
              <circle className="gl-prg" cx="14" cy="14" r="12" strokeWidth="3" />
            </svg>
          </div>
          <div className="gl-val">{profileCompleted ? 'Yes' : 'No'}</div>
          <div className="gl-lbl">Profile completed</div>
          <div className="gl-meter"><b style={{ width: `${pct}%` }} /></div>
          <span className="gl-pct">{pct}%</span>
        </article>

        {/* Subscriptions: bubbles drift up behind a counting number */}
        <article className="gl-card gl-s" style={{ '--i': 3 }} tabIndex={0}
          onPointerMove={tilt} onPointerLeave={untilt}
          onClick={() => navigate('/membership')}
          onKeyDown={(e) => { if (e.key === 'Enter') navigate('/membership'); }}>
          <span className="gl-bub b1" /><span className="gl-bub b2" /><span className="gl-bub b3" />
          <span className="gl-bar" />
          <div className="gl-ico">{Star}</div>
          <div className="gl-val">{activeSubs}</div>
          <div className="gl-lbl">Active subscriptions</div>
          <div className="gl-more">Browse plans +</div>
        </article>
      </div>
    </section>
  );
}
