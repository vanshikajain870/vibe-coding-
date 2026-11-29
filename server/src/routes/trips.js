import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { Trip, wrap, getTrip, cleanTrip, cleanActivity, buildDays, present, budgetSummary, HttpError } from '../services/trip.js';

const r = Router();
const uploads = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
const upload = multer({
  storage: multer.diskStorage({
    destination: uploads,
    filename: (_q, f, cb) => cb(null, crypto.randomUUID() + path.extname(f.originalname).toLowerCase()),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_q, f, cb) =>
    /^(application\/pdf|image\/(png|jpe?g|webp))$/.test(f.mimetype) ? cb(null, true) : cb(new HttpError(400, 'Only PDF, PNG, JPG or WEBP files are allowed')),
});

// ----- trips -----
r.get('/', wrap(async (_q, res) => {
  const trips = await Trip.find().sort({ startDate: -1 });
  res.json(trips.map((t) => ({ _id: t._id, title: t.title, destination: t.destination, startDate: t.startDate, endDate: t.endDate, budgetSummary: budgetSummary(t) })));
}));
r.post('/', wrap(async (req, res) => {
  const data = cleanTrip(req.body);
  const trip = await Trip.create({ ...data, days: buildDays(data.startDate, data.endDate) });
  res.status(201).json(present(trip));
}));
r.get('/overview', wrap(async (_q, res) => {
  const now = Date.now();
  const items = (await Trip.find().sort({ startDate: 1 })).map((t) => {
    const phase = t.endDate < now ? 'past' : t.startDate <= now ? 'ongoing' : 'upcoming';
    return {
      _id: t._id, title: t.title, destination: t.destination, startDate: t.startDate, endDate: t.endDate, currency: t.currency,
      dayCount: t.days.length, placeCount: t.destinations.length, phase,
      daysUntil: phase === 'upcoming' ? Math.ceil((t.startDate - now) / 864e5) : null,
      budgetSummary: budgetSummary(t),
    };
  });
  const upcoming = items.filter((i) => i.phase === 'upcoming');
  res.json({
    trips: items,
    totals: { count: items.length, upcoming: upcoming.length, ongoing: items.filter((i) => i.phase === 'ongoing').length,
      places: items.reduce((n, i) => n + i.placeCount, 0), nextTripDays: upcoming[0]?.daysUntil ?? null },
  });
}));
r.get('/:id', wrap(async (req, res) => res.json(present(await getTrip(req.params.id)))));
r.patch('/:id', wrap(async (req, res) => {
  const trip = await getTrip(req.params.id);
  trip.set(cleanTrip(req.body, true));
  await trip.save();
  res.json(present(trip));
}));
r.delete('/:id', wrap(async (req, res) => {
  const trip = await getTrip(req.params.id);
  await Promise.all(trip.documents.map((d) => fs.unlink(path.join(uploads, d.filename)).catch(() => {})));
  await trip.deleteOne();
  res.status(204).end();
}));

// ----- destinations (cards) -----
r.post('/:id/destinations', wrap(async (req, res) => {
  const trip = await getTrip(req.params.id);
  const { placeId, name, address, lat, lng, rating, ratingCount, notes } = req.body;
  if (!name || typeof lat !== 'number' || typeof lng !== 'number') throw new HttpError(400, 'name, lat and lng are required');
  if (placeId && trip.destinations.some((d) => d.placeId === placeId)) throw new HttpError(409, 'Destination already added');
  trip.destinations.push({ placeId, name, address, lat, lng, rating, ratingCount, notes: String(notes || '').slice(0, 1000) });
  await trip.save();
  res.status(201).json(present(trip));
}));
r.patch('/:id/destinations/:destId', wrap(async (req, res) => {
  const trip = await getTrip(req.params.id);
  const d = trip.destinations.id(req.params.destId);
  if (!d) throw new HttpError(404, 'Destination not found');
  d.notes = String(req.body.notes || '').slice(0, 1000);
  await trip.save();
  res.json(present(trip));
}));
r.delete('/:id/destinations/:destId', wrap(async (req, res) => {
  const trip = await getTrip(req.params.id);
  trip.destinations.pull(req.params.destId);
  await trip.save();
  res.json(present(trip));
}));

// ----- activities (timeline + budget) -----
const findDay = (trip, id) => trip.days.id(id) || (() => { throw new HttpError(404, 'Day not found'); })();
r.post('/:id/days/:dayId/activities', wrap(async (req, res) => {
  const trip = await getTrip(req.params.id);
  findDay(trip, req.params.dayId).activities.push(cleanActivity(req.body, trip));
  await trip.save();
  res.status(201).json(present(trip));
}));
r.patch('/:id/days/:dayId/activities/:actId', wrap(async (req, res) => {
  const trip = await getTrip(req.params.id);
  const a = findDay(trip, req.params.dayId).activities.id(req.params.actId);
  if (!a) throw new HttpError(404, 'Activity not found');
  a.set(cleanActivity(req.body, trip, true));
  await trip.save();
  res.json(present(trip));
}));
r.delete('/:id/days/:dayId/activities/:actId', wrap(async (req, res) => {
  const trip = await getTrip(req.params.id);
  findDay(trip, req.params.dayId).activities.pull(req.params.actId);
  await trip.save();
  res.json(present(trip));
}));

// ----- travel documents -----
r.post('/:id/documents', upload.single('file'), wrap(async (req, res) => {
  const trip = await getTrip(req.params.id);
  if (!req.file) throw new HttpError(400, 'No file uploaded');
  const { originalname, filename, mimetype, size } = req.file;
  trip.documents.push({ originalName: originalname, filename, mimetype, size });
  await trip.save();
  res.status(201).json(present(trip));
}));
r.delete('/:id/documents/:docId', wrap(async (req, res) => {
  const trip = await getTrip(req.params.id);
  const d = trip.documents.id(req.params.docId);
  if (!d) throw new HttpError(404, 'Document not found');
  await fs.unlink(path.join(uploads, d.filename)).catch(() => {});
  trip.documents.pull(d._id);
  await trip.save();
  res.json(present(trip));
}));

export default r;
