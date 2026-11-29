import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { money } from './BudgetBar.jsx';

const PRESETS = [
  { label: 'Weekend getaway', days: 3, budget: 15000, hint: '3 days · ₹15,000' },
  { label: 'Week-long holiday', days: 7, budget: 60000, hint: '7 days · ₹60,000' },
  { label: 'Road trip', days: 5, budget: 30000, hint: '5 days · ₹30,000' },
];
const FILTERS = [['all', 'All'], ['upcoming', 'Upcoming'], ['ongoing', 'On now'], ['past', 'Past']];
const iso = (d) => d.toISOString().slice(0, 10);
const short = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const badge = (t) => t.phase === 'ongoing' ? 'On now' : t.phase === 'past' ? 'Completed' : t.daysUntil === 0 ? 'Starts today' : `In ${t.daysUntil} day${t.daysUntil === 1 ? '' : 's'}`;

export default function Home({ onOpen, onCreate, refreshKey }) {
  const [data, setData] = useState(null), [q, setQ] = useState(''), [phase, setPhase] = useState('all'), [err, setErr] = useState('');
  useEffect(() => { api.overview().then(setData).catch((e) => setErr(e.message)); }, [refreshKey]);

  const startPreset = (p) => {
    const s = new Date(); s.setDate(s.getDate() + 14);
    const e = new Date(s); e.setDate(e.getDate() + p.days - 1);
    onCreate({ title: p.label, startDate: iso(s), endDate: iso(e), budget: p.budget });
  };
  const trips = (data?.trips || []).filter((t) => (phase === 'all' || t.phase === phase) && `${t.title} ${t.destination}`.toLowerCase().includes(q.trim().toLowerCase()));
  const t = data?.totals;
  const tiles = t ? [
    ['all', t.count, 'Trips planned'], ['upcoming', t.upcoming, 'Coming up'], ['ongoing', t.ongoing, 'On right now'],
  ] : [];

  return (
    <div className="home">
      <section className="hero">
        <h2>Where to next?</h2>
        <div className="hero-search">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your trips or type a new destination" aria-label="Search trips or name a destination"
            onKeyDown={(e) => e.key === 'Enter' && (trips.length === 1 ? onOpen(trips[0]._id) : q.trim() && !trips.length && onCreate({ title: `${q.trim()} trip`, destination: q.trim() }))} />
          {q.trim() && <button className="primary" onClick={() => onCreate({ title: `${q.trim()} trip`, destination: q.trim() })}>Plan a trip to {q.trim()}</button>}
        </div>
        {t?.nextTripDays != null && <p className="next">Your next trip starts in {t.nextTripDays} day{t.nextTripDays === 1 ? '' : 's'}.</p>}
      </section>

      {err && <p className="error">{err}</p>}
      {t && (
        <div className="tiles">
          {tiles.map(([key, n, label]) => (
            <button key={key} className={'tile' + (phase === key ? ' on' : '')} onClick={() => setPhase(phase === key ? 'all' : key)}><b>{n}</b><span>{label}</span></button>
          ))}
          <div className="tile static"><b>{t.places}</b><span>Places saved</span></div>
        </div>
      )}

      <div className="chips" role="tablist" aria-label="Filter trips">
        {FILTERS.map(([k, l]) => <button key={k} role="tab" aria-selected={phase === k} className={phase === k ? 'chip on' : 'chip'} onClick={() => setPhase(k)}>{l}</button>)}
      </div>

      <ul className="trip-grid">
        {trips.map((tr) => {
          const b = tr.budgetSummary;
          return (
            <li key={tr._id}>
              <button className={'trip-card ' + b.status} onClick={() => onOpen(tr._id)}>
                <span className={'badge ' + tr.phase}>{badge(tr)}</span>
                <strong>{tr.title}</strong>
                <small>{tr.destination || 'No destination yet'} · {short(tr.startDate)} to {short(tr.endDate)}</small>
                <span className="mini"><span style={{ width: Math.min(b.percentPlanned, 100) + '%' }} /></span>
                <small>{b.budget ? `${money(b.planned, tr.currency)} of ${money(b.budget, tr.currency)} planned` : 'No budget set'} · {tr.placeCount} place{tr.placeCount === 1 ? '' : 's'}</small>
              </button>
            </li>
          );
        })}
        <li>
          <button className="trip-card new" onClick={() => onCreate({})}><strong>+ New trip</strong><small>Start from scratch</small></button>
        </li>
      </ul>
      {data && !trips.length && data.trips.length > 0 && <p className="empty">No trips match. Clear the search or filter.</p>}

      <h3 className="sub">Quick start</h3>
      <div className="presets">
        {PRESETS.map((p) => <button key={p.label} className="preset" onClick={() => startPreset(p)}><strong>{p.label}</strong><small>{p.hint}</small></button>)}
      </div>
    </div>
  );
}
