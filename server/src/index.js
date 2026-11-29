import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import trips from './routes/trips.js';
import places from './routes/places.js';
import assistant from './routes/assistant.js';

const app = express();
const dir = path.dirname(fileURLToPath(import.meta.url));
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(path.join(dir, '../uploads')));
app.use('/api/trips', trips);
app.use('/api/places', places);
app.use('/api/assistant', assistant);
app.get('/api/health', (_, res) => res.json({ ok: true }));

app.use((err, _req, res, _next) => {
  if (err.name === 'ValidationError') err.status = 400;
  if (err.name === 'MulterError') err.status = 400;
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Internal server error' });
});

await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/travel-planner');
app.listen(process.env.PORT || 5000, () => console.log('API running on :' + (process.env.PORT || 5000)));
