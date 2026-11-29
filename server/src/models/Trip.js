import mongoose from 'mongoose';
const { Schema } = mongoose;

const place = { placeId: String, name: String, address: String, lat: Number, lng: Number, rating: Number, ratingCount: Number };

const activity = new Schema({
  title: { type: String, required: true, trim: true },
  startTime: { type: String, default: '09:00' },
  notes: { type: String, default: '' },
  estimatedCost: { type: Number, default: 0, min: 0 },
  actualCost: { type: Number, default: null, min: 0 },
  place,
});
const day = new Schema({ date: { type: Date, required: true }, activities: [activity] });
const destination = new Schema({ ...place, notes: { type: String, default: '' } });
const document = new Schema({ originalName: String, filename: String, mimetype: String, size: Number });

const trip = new Schema({
  title: { type: String, required: true, trim: true },
  destination: { type: String, default: '' },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  budget: { type: Number, default: 0, min: 0 },
  currency: { type: String, default: 'INR' },
  destinations: [destination],
  days: [day],
  documents: [document],
}, { timestamps: true });

export default mongoose.model('Trip', trip);
