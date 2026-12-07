const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  phone: { type: String, default: '' },
  city: { type: String, default: 'Karachi' },
  role: { type: String, enum: ['Customer', 'Provider', 'Admin'], default: 'Customer' },
  walletBalance: { type: Number, default: 5000 },
  verified: { type: Boolean, default: false },
  cnicDoc: { type: String, default: '' },
  certificateDoc: { type: String, default: '' },
  category: { type: String, default: 'Plumbing' },
  hourlyRate: { type: Number, default: 1200 },
  rating: { type: Number, default: 4.8 },
  availability: [{ date: String, slot: String }]
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
