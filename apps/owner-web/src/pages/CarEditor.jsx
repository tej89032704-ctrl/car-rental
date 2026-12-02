import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api.js';
import SuggestInput from '../../../../packages/shared/src/SuggestInput.jsx';
import {
  STATE_NAMES, citiesForState, canonicalCity, canonicalState, stateOfCity,
} from '../../../../packages/shared/src/india.js';
import { RcVerifyBlock, verificationPillClass } from '../../../../packages/shared/src/RcVerify.jsx';
import PrivateDocument from '../../../../packages/shared/src/PrivateDocument.jsx';
import Photo from '../Photo.jsx';
import { Stars, RatingSummary } from '../../../../packages/shared/src/Reviews.jsx';

/** The five document types the API accepts, in the order an owner meets them. */
const DOC_LABEL = {
  rc_book: 'RC book',
  insurance: 'Insurance',
  puc: 'PUC certificate',
  fitness: 'Fitness certificate',
  permit: 'Permit',
};

export default function CarEditor() {
  const { id } = useParams();
  const [car, setCar] = useState(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [pricing, setPricing] = useState({ daily_rate_paise: '', weekly_rate_paise: '', monthly_rate_paise: '', security_deposit_paise: '0' });
  // This car's own pick-up city, as opposed to the city on the owner's profile.
  const [place, setPlace] = useState({ city: '', state: '' });
  const [blockDate, setBlockDate] = useState('');
  const [avail, setAvail] = useState([]);
  // doc_type -> the document currently on file for this car.
  const [docs, setDocs] = useState([]);
  const [verify, setVerify] = useState(null);
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [carReviews, setCarReviews] = useState(null);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  // The document whose file is in flight, and the one that just landed — so a
  // slow upload shows progress instead of looking like the click did nothing.
  const [uploadingDoc, setUploadingDoc] = useState('');
  const [justUploaded, setJustUploaded] = useState('');

  async function load() {
    try {
      const c = await api(`/cars/${id}`);
      setCar(c);
      setPlace({ city: c.city || '', state: c.state || '' });
      if (c.pricing) setPricing({
        daily_rate_paise: c.pricing.daily_rate_paise / 100,
        weekly_rate_paise: c.pricing.weekly_rate_paise ? c.pricing.weekly_rate_paise / 100 : '',
        monthly_rate_paise: c.pricing.monthly_rate_paise ? c.pricing.monthly_rate_paise / 100 : '',
        security_deposit_paise: (c.pricing.security_deposit_paise || 0) / 100,
      });
      const from = new Date().toISOString().slice(0, 10);
      const to = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);
      setAvail(await api(`/cars/${id}/availability?from=${from}&to=${to}`));
      setVerify(await api(`/cars/${id}/verification`).catch(() => null));
      // A car with nothing uploaded answers with an empty list, so a failure to
      // read can fall back to it without hiding the rest of the page.
      setDocs(await api(`/cars/${id}/documents`).catch(() => []));
    } catch (e) {
      setErr(e.message);
    }

    // Reviews are cosmetic — a failure here must not blank the page.
    try {
      setCarReviews(await api(`/cars/${id}/reviews`));
    } catch {
      setCarReviews({ reviews: [], avg_rating: 0, total_reviews: 0 });
    } finally {
      setReviewsLoading(false);
    }
  }
  useEffect(() => { load(); }, [id]);

  async function act(fn) {
    setErr(''); setMsg('');
    try { const r = await fn(); if (r?.message) setMsg(r.message); load(); } catch (e) { setErr(e.message); }
  }

  const docByType = Object.fromEntries((docs || []).map((d) => [d.doc_type, d]));

  /** Uploads one document type and keeps the row busy until the server answers. */
  async function uploadDoc(type, file) {
    setErr(''); setMsg(''); setUploadingDoc(type); setJustUploaded('');
    try {
      const fd = new FormData();
      fd.append('doc_type', type);
      fd.append('file', file);
      await api(`/cars/${id}/documents`, { method: 'POST', form: fd });
      setMsg(`${DOC_LABEL[type]} uploaded`);
      await load();
      setJustUploaded(type);
      setTimeout(() => setJustUploaded((t) => (t === type ? '' : t)), 4000);
    } catch (e) {
      setErr(e.message);
    } finally {
      setUploadingDoc('');
    }
  }

  async function removeDoc(type) {
    if (!window.confirm(`Remove the ${DOC_LABEL[type]} from this car?`)) return;
    await act(() => api(`/cars/${id}/documents/${type}`, { method: 'DELETE' }));
  }

  // Save only this car's location: the same suggestion lists the profile uses,
  // and an arbitrary town is still accepted, because not every town is bundled.
  async function saveLocation() {
    const typedCity = String(place.city ?? '');
    const typedState = String(place.state ?? '');
    const city = canonicalCity(typedCity, typedState);
    const state = typedState.trim() ? canonicalState(typedState) : stateOfCity(city);
    await act(async () => {
      await api(`/cars/${id}`, { method: 'PATCH', body: { city: city || '', state: state || '' } });
      return {
        message: city
          ? `This car is rented from ${city}${state ? `, ${state}` : ''}`
          : 'Location cleared — this car follows the city on your profile',
      };
    });
  }

  async function runVerify() {
    setErr(''); setMsg('');
    setVerifying(true);
    try {
      const r = await api(`/cars/${id}/verify`, { method: 'POST' });
      setVerifyResult(r);
      setMsg(r.message || (r.live ? 'Live RC check complete' : 'RC check complete (demo mode)'));
      load();
    } catch (e) { setErr(e.message); } finally { setVerifying(false); }
  }

  if (!car) return err ? <div className="alert err">{err}</div> : <p className="muted">Loading…</p>;

  const stateOptions = STATE_NAMES.map((value) => ({ value }));
  const cityOptions = citiesForState(place.state).map((value) => ({ value }));
  const rentedFrom = car.city || '';

  // What still stands between this car and a renter's search result. The API
  // only ever lists approved ('active') cars, so a draft is invisible no matter
  // how complete it looks from here.
  const photoCount = car.photos?.length || 0;
  const missingForReview = [
    ...(photoCount < 4 ? [`${4 - photoCount} more photo${4 - photoCount === 1 ? '' : 's'}`] : []),
    ...(!docByType.rc_book ? ['RC book'] : []),
    ...(!docByType.insurance ? ['Insurance'] : []),
  ];
  const readyToSubmit = photoCount >= 4 && !!docByType.rc_book && !!docByType.insurance;
  const canSubmitNow = readyToSubmit && ['draft', 'rejected'].includes(car.status);
  const hiddenFromRenters = car.status !== 'active';
  const awaitingReview = car.status === 'draft' || car.status === 'rejected';

  return (
    <div className="wrap">
      <div className="page-header-row">
        <h1>{car.make} {car.model} <span className="muted fw-normal">{car.plate_number}</span></h1>
        <span className={`pill ${car.status} h-fit`}>{car.status}</span>
      </div>
      {msg && <div className="alert good">{msg}</div>}
      {err && <div className="alert err">{err}</div>}
      {car.rejection_reason && <div className="alert err">Rejected: {car.rejection_reason}</div>}
      {hiddenFromRenters && (
        <div className="alert info" style={{ margin: '10px 0 16px' }}>
          <b>Not visible to renters yet</b>
          <p style={{ margin: '6px 0 0' }}>
            {car.status === 'pending_review'
              ? 'It is waiting for the Super Admin to approve it. Search only lists approved cars.'
              : car.status === 'inactive'
                ? 'This listing is paused. Resume it below to put it back in search.'
                : 'Search only lists approved cars. Finish the checklist, then submit it for review.'}
          </p>
          {awaitingReview && (missingForReview.length ? (
            <p style={{ margin: '8px 0 0' }}>
              Still needed: <b>{missingForReview.join(', ')}</b>.
            </p>
          ) : (
            <p style={{ margin: '8px 0 0' }}>
              Everything needed is uploaded — use <b>Submit for review</b> below.
            </p>
          ))}
        </div>
      )}

      <div className="card">
        <h2>Photos ({car.photos.length}/4 minimum)</h2>
        <div className="photo-grid">
          {car.photos.map((p) => <Photo key={p.id} url={p.file_url} className="photo-thumb" alt="Car photo" />)}
        </div>
        <div className="form-group mt-10">
          <input type="file" accept="image/*" multiple onChange={(e) => e.target.files.length && act(() => api(`/cars/${id}/photos`, { method: 'POST', form: (() => { const fd = new FormData(); for (const f of e.target.files) fd.append('files', f); return fd; })() }))} />
        </div>
      </div>

      <div className="card">
        <h2>Documents</h2>
        {['rc_book', 'insurance', 'puc', 'fitness', 'permit'].map((t) => {
          const d = docByType[t];
          return (
            <div key={t} className="info-row doc-row">
              <span className="info-label">{DOC_LABEL[t]}</span>
              <div className="doc-actions">
                {uploadingDoc === t ? (
                  <span className="doc-state" role="status">
                    <span className="spinner sm" aria-hidden="true" /> Uploading…
                  </span>
                ) : d ? (
                  <>
                    <span className={`pill ${d.status} h-fit`}>{d.status}</span>
                    {/* Reads the file through the signed-in session: /uploads
                        refuses an anonymous request, so a bare link would 404. */}
                    <PrivateDocument url={d.file_url} label="View" />
                    <button type="button" className="btn warn sm" onClick={() => removeDoc(t)}>Delete</button>
                  </>
                ) : (
                  <span className="muted">Not uploaded</span>
                )}
                {justUploaded === t && <span className="doc-ok" role="status">✓ Uploaded</span>}
                <input type="file" accept="image/*,application/pdf" className="doc-file"
                  disabled={uploadingDoc === t}
                  onChange={(e) => {
                    const f = e.target.files[0];
                    e.target.value = '';
                    if (f) uploadDoc(t, f);
                  }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <h2>Location</h2>
        <p className="muted">
          Where this car is rented from. Renters browsing that city find it there. Leave it
          empty and the car follows the city on your profile
          {car.owner?.city ? <> (<b>{car.owner.city}</b>)</> : null}.
        </p>
        <div className="row">
          <div className="form-group">
            <label className="f" htmlFor="car-state">State</label>
            <SuggestInput id="car-state" inputClassName="f" value={place.state} ariaLabel="State this car is rented from"
              onChange={(e) => setPlace({ ...place, state: e.target.value })} options={stateOptions} placeholder="Karnataka" />
          </div>
          <div className="form-group">
            <label className="f" htmlFor="car-city">City</label>
            <SuggestInput id="car-city" inputClassName="f" value={place.city} ariaLabel="City this car is rented from"
              onChange={(e) => setPlace({ ...place, city: e.target.value })} options={cityOptions} placeholder="Bengaluru" />
          </div>
        </div>
        <p className="muted" style={{ marginTop: 10 }}>
          {rentedFrom
            ? <>Listed in <b>{rentedFrom}</b>. Renters searching other cities will not see this car.</>
            : 'No city set for this car yet, so it is listed wherever your profile says you are.'}
        </p>
        <br />
        <button className="btn sm" onClick={saveLocation}>Save location</button>
      </div>

      <div className="card">
        <h2>RC verification</h2>
        <p>
          Status: <span className={`pill ${verificationPillClass(car.verification_status)} h-fit`}>{car.verification_status}</span>
          {car.verified_at && <span className="muted" style={{ marginLeft: 8 }}>verified {new Date(car.verified_at).toLocaleDateString()}</span>}
        </p>
        <p className="muted">RC details are checked against the RTO (VAHAN) database before a car can go live. You can self-check anytime; the super admin re-checks at approval.</p>
        {(verifyResult || verify?.history?.[0]) && <RcVerifyBlock v={verifyResult || verify.history[0]} />}
        <div className="verify-actions" style={{ marginTop: 10 }}>
          <button className="btn sm" disabled={verifying} onClick={runVerify}>
            {verifying ? 'Checking RTO…' : car.verification_status === 'verified' ? 'Re-verify RC' : 'Run RC verification'}
          </button>
          {!verifyResult?.live && !verify?.history?.[0]?.live && <span className="muted">Demo mode — no live RTO key configured yet.</span>}
        </div>
      </div>

      <div className="card">
        <h2>Pricing (₹ per period)</h2>
        <div className="row">
          <div className="form-group"><label className="f">Daily *</label><input className="f" type="number" value={pricing.daily_rate_paise} onChange={(e) => setPricing({ ...pricing, daily_rate_paise: e.target.value })} /></div>
          <div className="form-group"><label className="f">Weekly</label><input className="f" type="number" value={pricing.weekly_rate_paise} onChange={(e) => setPricing({ ...pricing, weekly_rate_paise: e.target.value })} /></div>
          <div className="form-group"><label className="f">Monthly</label><input className="f" type="number" value={pricing.monthly_rate_paise} onChange={(e) => setPricing({ ...pricing, monthly_rate_paise: e.target.value })} /></div>
          <div className="form-group"><label className="f">Deposit</label><input className="f" type="number" value={pricing.security_deposit_paise} onChange={(e) => setPricing({ ...pricing, security_deposit_paise: e.target.value })} /></div>
        </div>
        <br />
        <button className="btn sm" onClick={() => act(() => api(`/cars/${id}/pricing`, {
          method: 'PUT',
          body: {
            daily_rate_paise: Math.round(pricing.daily_rate_paise * 100),
            ...(pricing.weekly_rate_paise ? { weekly_rate_paise: Math.round(pricing.weekly_rate_paise * 100) } : {}),
            ...(pricing.monthly_rate_paise ? { monthly_rate_paise: Math.round(pricing.monthly_rate_paise * 100) } : {}),
            security_deposit_paise: Math.round((pricing.security_deposit_paise || 0) * 100),
          },
        }))}>Save pricing</button>
      </div>

      <div className="card">
        <h2>Block dates</h2>
        <p className="muted">Maintenance or personal use — blocked days can't be booked.</p>
        <div className="photo-grid">
          <input className="f max-w-200" type="date" value={blockDate} onChange={(e) => setBlockDate(e.target.value)} />
          <button className="btn warn sm" onClick={() => blockDate && act(() => api(`/cars/${id}/availability`, { method: 'PUT', body: { dates: [blockDate], is_available: false, reason: 'Blocked by owner' } }))}>Block</button>
          <button className="btn ok sm" disabled={!avail.some((a) => !a.is_available)}
            onClick={() => act(() => api(`/cars/${id}/availability`, { method: 'PUT', body: { dates: avail.filter((a) => !a.is_available).map((a) => a.date), is_available: true } }))}>Unblock all shown</button>
        </div>
        <div className="table-wrap mt-12">
          <table className="t">
            <thead><tr><th>Date</th><th>Status</th></tr></thead>
            <tbody>
              {avail.map((a) => (
                <tr key={a.date}><td>{a.date}</td><td>{a.is_available ? <span className="pill active">available</span> : <span className="pill cancelled">blocked</span>}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reviews section */}
      <div className="card">
        <h2>Reviews</h2>
        {reviewsLoading || !carReviews ? <p className="muted">Loading reviews…</p> : carReviews.reviews.length === 0 ? (
          <p className="muted">No reviews yet.</p>
        ) : (
          <>
            <div className="rating-summary">
              <RatingSummary avg={carReviews.avg_rating} count={carReviews.total_reviews} emptyText="No reviews yet" />
            </div>
            <div className="review-list">
              {carReviews.reviews.map((rev) => (
                <div key={rev.id} className="review-card">
                  <div className="review-card-header">
                    <span className="review-card-name">{rev.reviewer_name}</span>
                    <span className="rating">
                      <Stars value={rev.rating} />
                    </span>
                  </div>
                  {rev.comment && <p className="review-card-comment">{rev.comment}</p>}
                  {rev.created_at && <p className="review-card-date">{new Date(rev.created_at).toLocaleDateString()}</p>}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
        <button
          className="btn"
          disabled={!canSubmitNow}
          title={
            canSubmitNow
              ? 'Send this car to the Super Admin for approval'
              : car.status === 'pending_review'
                ? 'Already submitted — waiting for approval'
                : car.status === 'active' || car.status === 'inactive'
                  ? 'This car is already approved'
                  : 'Upload 4 photos, the RC book and insurance first'
          }
          onClick={() => act(() => api(`/cars/${id}/submit`, { method: 'POST' }))}
        >
          Submit for review
        </button>
        {['draft', 'rejected'].includes(car.status) && !readyToSubmit && (
          <span className="muted why-disabled">Add 4 photos, the RC book and insurance to enable this.</span>
        )}
        {car.status === 'active' && (
          <button className="btn warn" onClick={() => act(() => api(`/cars/${id}`, { method: 'PATCH', body: { status: 'inactive' } }))}>
            Pause listing
          </button>
        )}
        {car.status === 'inactive' && (
          <button className="btn ok" onClick={() => act(() => api(`/cars/${id}`, { method: 'PATCH', body: { status: 'active' } }))}>
            Resume listing
          </button>
        )}
      </div>
    </div>
  );
}