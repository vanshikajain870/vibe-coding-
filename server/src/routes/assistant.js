import { Router } from 'express';
import { wrap, getTrip, present, HttpError } from '../services/trip.js';
import { chat, generate } from '../services/assistant.js';

const r = Router();
r.post('/chat', wrap(async (req, res) => {
  const { tripId, message, history } = req.body;
  if (!String(message || '').trim()) throw new HttpError(400, 'Message is required');
  const trip = await getTrip(tripId);
  res.json({ reply: await chat(trip, String(message).slice(0, 1000), Array.isArray(history) ? history : []) });
}));
r.post('/generate', wrap(async (req, res) => {
  const trip = await getTrip(req.body.tripId);
  const added = await generate(trip, String(req.body.prompt || '').slice(0, 500));
  res.json({ added, trip: present(trip) });
}));
export default r;
