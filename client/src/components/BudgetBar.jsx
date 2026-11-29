import { useState, useEffect } from 'react';
export const money = (n, c) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: c || 'INR', maximumFractionDigits: 0 }).format(n || 0);

// Presentation only: all numbers come from trip.budgetSummary calculated on the server.
export default function BudgetBar({ trip, onBudget }) {
  const b = trip.budgetSummary, c = trip.currency;
  const [val, setVal] = useState(b.budget);
  useEffect(() => setVal(b.budget), [b.budget]);
  const width = (p) => Math.min(p, 100) + '%';
  return (
    <section className={'meter ' + b.status} aria-label="Trip budget">
      <div className="meter-head">
        <h2>{trip.title}</h2>
        <label className="inline">Budget {c}
          <input type="number" min="0" value={val} onChange={(e) => setVal(e.target.value)} onBlur={() => Number(val) !== b.budget && onBudget(val)} />
        </label>
      </div>
      <div className="track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(b.percentPlanned, 100)}>
        <div className="fill planned" style={{ width: width(b.percentPlanned) }} />
        <div className="fill actual" style={{ width: width(b.percentActual) }} />
      </div>
      <p className="figures">
        <span>Estimated <b>{money(b.planned, c)}</b> ({b.percentPlanned}%)</span>
        <span>Actual <b>{money(b.actual, c)}</b> ({b.percentActual}%)</span>
        <span>{b.remaining >= 0 ? 'Left to plan' : 'Over budget by'} <b>{money(Math.abs(b.remaining), c)}</b></span>
      </p>
    </section>
  );
}
