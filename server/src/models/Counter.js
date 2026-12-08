import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.model('Counter', counterSchema);

export async function generateNextTrackingCode() {
  const year = new Date().getUTCFullYear();
  const counterKey = `complaint_${year}`;
  const updated = await Counter.findByIdAndUpdate(
    counterKey,
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  const padded = String(updated.seq).padStart(5, '0');
  return `CMP-${year}-${padded}`;
}
