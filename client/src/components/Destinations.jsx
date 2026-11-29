import { useState } from 'react';
import { api } from '../api.js';

function Card({ trip, d, i, run }) {
  return (
    <li className="card">
      <span className="pin">{i + 1}</span>
      <div>
        <strong>{d.name}</strong>
        <small>{d.address}</small>
        {d.rating && <small className="rating">{d.rating}★ ({d.ratingCount?.toLocaleString('en-IN')} reviews)</small>}
        <textarea defaultValue={d.notes} placeholder="Your notes: tickets, timings, ideas" rows={2}
          onBlur={(e) => e.target.value !== d.notes && run(() => api.noteDestination(trip._id, d._id, e.target.value))} />
      </div>
      <button className="x" aria-label={`Remove ${d.name}`} onClick={() => run(() => api.removeDestination(trip._id, d._id))}>×</button>
    </li>
  );
}

export default function Destinations({ trip, run }) {
  const [q, setQ] = useState(''), [results, setResults] = useState([]), [msg, setMsg] = useState('');
  const search = async () => {
    if (!q.trim()) return;
    setMsg('Searching…');
    try { const r = await api.search(q); setResults(r); setMsg(r.length ? '' : 'No places found.'); } catch (e) { setResults([]); setMsg(e.message); }
  };
  const add = async (p) => { if (await run(() => api.addDestination(trip._id, p))) { setResults([]); setQ(''); } };
  return (
    <section>
      <h2>Destinations</h2>
      <div className="add">
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()} placeholder="Search a place, e.g. Amber Fort" />
        <button className="primary" onClick={search}>Search</button>
      </div>
      {msg && <p className="empty">{msg}</p>}
      <ul className="results">
        {results.map((p) => (
          <li key={p.placeId}><span><strong>{p.name}</strong><small>{p.address}{p.rating ? ` · ${p.rating}★` : ''}</small></span><button onClick={() => add(p)}>Save</button></li>
        ))}
      </ul>
      {trip.destinations.length === 0 && !msg && <p className="empty">Search above and save places to pin them on the map.</p>}
      <ul className="cards">{trip.destinations.map((d, i) => <Card key={d._id} {...{ trip, d, i, run }} />)}</ul>
    </section>
  );
}
