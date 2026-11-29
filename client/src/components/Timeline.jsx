import { useState } from 'react';
import { api } from '../api.js';
import { money } from './BudgetBar.jsx';

const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

function AddActivity({ trip, day, run }) {
  const blank = { title: '', startTime: '09:00', estimatedCost: '', destinationId: '' };
  const [f, setF] = useState(blank);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async () => { if (await run(() => api.addActivity(trip._id, day._id, f))) setF(blank); };
  return (
    <div className="add">
      <input type="time" value={f.startTime} onChange={set('startTime')} aria-label="Start time" />
      <input value={f.title} onChange={set('title')} placeholder="Add an activity" onKeyDown={(e) => e.key === 'Enter' && submit()} />
      <select value={f.destinationId} onChange={set('destinationId')} aria-label="Linked place">
        <option value="">No place</option>
        {trip.destinations.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
      </select>
      <input type="number" min="0" value={f.estimatedCost} onChange={set('estimatedCost')} placeholder="Est. cost" aria-label="Estimated cost" />
      <button className="primary" onClick={submit}>Add</button>
    </div>
  );
}

function Activity({ trip, day, a, run }) {
  const patch = (body) => run(() => api.updateActivity(trip._id, day._id, a._id, body));
  const cost = (key) => (
    <input type="number" min="0" defaultValue={a[key] ?? ''} key={a._id + key + (a[key] ?? '')} placeholder={key === 'actualCost' ? 'Actual' : 'Estimate'}
      aria-label={key === 'actualCost' ? 'Actual cost' : 'Estimated cost'}
      onBlur={(e) => e.target.value !== String(a[key] ?? '') && patch({ [key]: e.target.value })} />
  );
  return (
    <li>
      <time>{a.startTime}</time>
      <div className="body">
        <strong>{a.title}</strong>
        {a.place?.name && <small>{a.place.name}{a.place.rating ? ` · ${a.place.rating}★` : ''}</small>}
        <input className="note" defaultValue={a.notes} placeholder="Notes" onBlur={(e) => e.target.value !== a.notes && patch({ notes: e.target.value })} />
      </div>
      <div className="costs">{cost('estimatedCost')}{cost('actualCost')}</div>
      <button className="x" aria-label={`Remove ${a.title}`} onClick={() => run(() => api.removeActivity(trip._id, day._id, a._id))}>×</button>
    </li>
  );
}

export default function Timeline({ trip, run }) {
  return (
    <section className="timeline">
      <h2>Itinerary</h2>
      {trip.days.map((day) => {
        const pd = trip.budgetSummary.perDay.find((p) => p.dayId === day._id);
        return (
          <article key={day._id}>
            <h3>Day {day.dayNumber}<span>{fmtDate(day.date)}</span><em>{money(pd?.planned, trip.currency)} planned · {money(pd?.actual, trip.currency)} spent</em></h3>
            {day.activities.length === 0 && <p className="empty">Nothing planned yet.</p>}
            <ol>{day.activities.map((a) => <Activity key={a._id} {...{ trip, day, a, run }} />)}</ol>
            <AddActivity {...{ trip, day, run }} />
          </article>
        );
      })}
    </section>
  );
}
