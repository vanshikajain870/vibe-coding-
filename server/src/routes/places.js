import { Router } from 'express';
import { wrap, HttpError } from '../services/trip.js';

const r = Router();
// Proxy to Google Places API (New) so the API key never reaches the browser.
r.get('/search', wrap(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) throw new HttpError(400, 'Search text is required');
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) throw new HttpError(503, 'GOOGLE_MAPS_API_KEY is not configured on the server');
  const resp = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount',
    },
    body: JSON.stringify({ textQuery: q, maxResultCount: 8 }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new HttpError(502, data.error?.message || 'Google Places request failed');
  res.json((data.places || []).map((p) => ({
    placeId: p.id, name: p.displayName?.text, address: p.formattedAddress,
    lat: p.location?.latitude, lng: p.location?.longitude, rating: p.rating, ratingCount: p.userRatingCount,
  })));
}));
export default r;
