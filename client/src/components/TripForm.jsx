import { useState } from 'react';
export default function TripForm({ onSubmit, onCancel, initial = {} }) {
  const [f, setF] = useState({ title: '', destination: '', startDate: '', endDate: '', budget: '', currency: 'INR', ...initial });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="sheet" onKeyDown={(e) => e.key === 'Escape' && onCancel()}>
      <label>Trip name<input value={f.title} onChange={set('title')} placeholder="Jaipur long weekend" autoFocus /></label>
      <label>Main destination<input value={f.destination} onChange={set('destination')} placeholder="Jaipur, India" /></label>
      <label>Start<input type="date" value={f.startDate} onChange={set('startDate')} /></label>
      <label>End<input type="date" value={f.endDate} onChange={set('endDate')} /></label>
      <label>Budget<input type="number" min="0" value={f.budget} onChange={set('budget')} /></label>
      <label>Currency<input value={f.currency} maxLength={3} onChange={set('currency')} /></label>
      <div className="row"><button className="primary" onClick={() => onSubmit(f)}>Create trip</button><button className="ghost" onClick={onCancel}>Cancel</button></div>
    </div>
  );
}
