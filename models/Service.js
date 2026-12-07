const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  title: { type: String, required: true },
  titleUr: { type: String, default: '' },
  category: { type: String, required: true },
  description: { type: String, default: '' },
  basePrice: { type: Number, required: true },
  image: { type: String, default: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=800' },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Service', serviceSchema);
