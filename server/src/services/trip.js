import mongoose from 'mongoose';
import Trip from '../models/Trip.js';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

export async function getTrip(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid trip id');
  const trip = await Trip.findById(id);
  if (!trip) throw new HttpError(404, 'Trip not found');
  return trip;
}

// ---------- validation ----------
const money = (v, field) => {
  if (v === null || v === '' || v === undefined) return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new HttpError(400, `${field} must be a number of 0 or more`);
  return Math.round(n * 100) / 100;
};

export function cleanTrip(b, partial = false) {
  const out = {};
  if (!partial || 'title' in b) {
    if (!String(b.title || '').trim()) throw new HttpError(400, 'Trip title is required');
    out.title = String(b.title).trim();
  }
  if ('destination' in b) out.destination = String(b.destination || '').trim();
  if ('currency' in b) out.currency = String(b.currency || 'INR').toUpperCase().slice(0, 3);
  if ('budget' in b) out.budget = money(b.budget, 'Budget') ?? 0;
  if (!partial) {
    const s = new Date(b.startDate), e = new Date(b.endDate);
    if (isNaN(s) || isNaN(e)) throw new HttpError(400, 'Valid start and end dates are required');
    if (e < s) throw new HttpError(400, 'End date must not be before start date');
    if ((e - s) / 864e5 > 59) throw new HttpError(400, 'Trips can span at most 60 days');
    out.startDate = s; out.endDate = e;
  }
  return out;
}

export function cleanActivity(b, trip, partial = false) {
  const out = {};
  if (!partial || 'title' in b) {
    if (!String(b.title || '').trim()) throw new HttpError(400, 'Activity title is required');
    out.title = String(b.title).trim();
  }
  if ('startTime' in b) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.startTime)) throw new HttpError(400, 'Time must be HH:MM');
    out.startTime = b.startTime;
  }
  if ('notes' in b) out.notes = String(b.notes || '').slice(0, 1000);
  if ('estimatedCost' in b) out.estimatedCost = money(b.estimatedCost, 'Estimated cost') ?? 0;
  if ('actualCost' in b) out.actualCost = money(b.actualCost, 'Actual cost');
  if (b.destinationId) {
    const d = trip.destinations.id(b.destinationId);
    if (!d) throw new HttpError(400, 'Unknown destination');
    const { placeId, name, address, lat, lng, rating, ratingCount } = d;
    out.place = { placeId, name, address, lat, lng, rating, ratingCount };
  }
  return out;
}

export function buildDays(start, end) {
  const days = [];
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) days.push({ date: new Date(d), activities: [] });
  return days;
}

// ---------- budget logic (single source of truth) ----------
export function budgetSummary(trip) {
  let planned = 0, actual = 0;
  const perDay = trip.days.map((d) => {
    const p = d.activities.reduce((s, a) => s + (a.estimatedCost || 0), 0);
    const a = d.activities.reduce((s, x) => s + (x.actualCost || 0), 0);
    planned += p; actual += a;
    return { dayId: d._id, planned: p, actual: a };
  });
  const budget = trip.budget || 0;
  const pct = (n) => (budget > 0 ? Math.round((n / budget) * 1000) / 10 : 0);
  const percentPlanned = pct(planned), percentActual = pct(actual);
  const peak = Math.max(percentPlanned, percentActual);
  return {
    budget, planned, actual, remaining: budget - planned, variance: actual - planned,
    percentPlanned, percentActual,
    status: budget === 0 ? 'unset' : peak > 100 ? 'over' : peak >= 80 ? 'warning' : 'ok',
    perDay,
  };
}

export function present(trip) {
  const t = trip.toObject();
  t.days.sort((a, b) => a.date - b.date);
  t.days.forEach((d, i) => {
    d.dayNumber = i + 1;
    d.activities.sort((a, b) => a.startTime.localeCompare(b.startTime));
  });
  t.budgetSummary = budgetSummary(t);
  return t;
}
export { Trip };
