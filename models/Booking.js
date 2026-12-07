const mongoose = require('mongoose');

const historySchema = new mongoose.Schema({
  status: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  by: { type: String, required: true }
}, { _id: false });

const chatSchema = new mongoose.Schema({
  sender: String,
  role: String,
  text: String,
  time: { type: Date, default: Date.now }
}, { _id: false });

const bookingSchema = new mongoose.Schema({
  bookingNumber: { type: String, unique: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  date: { type: String, required: true },
  slot: { type: String, required: true },
  address: { type: String, required: true },
  emergency: { type: Boolean, default: false },
  promoCode: { type: String, default: '' },
  totalAmount: { type: Number, required: true },
  status: {
    type: String,
    enum: ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'],
    default: 'Requested'
  },
  otp: { type: String, default: '1234' },
  paymentStatus: { type: String, enum: ['Pending', 'Paid'], default: 'Pending' },
  history: { type: [historySchema], default: [] },
  messages: { type: [chatSchema], default: [] },
  location: {
    lat: { type: Number, default: 24.918 },
    lng: { type: Number, default: 67.097 }
  }
}, { timestamps: true });

bookingSchema.pre('save', async function (next) {
  if (!this.bookingNumber) {
    const count = await mongoose.model('Booking').countDocuments();
    this.bookingNumber = `SH-2026-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

// Prevent editing existing history entries
bookingSchema.pre('findOneAndUpdate', async function (next) {
  const update = this.getUpdate() || {};
  if (update.$set && update.$set.history) {
    delete update.$set.history;
  }
  if (update.history) {
    delete update.history;
  }
  next();
});

module.exports = mongoose.model('Booking', bookingSchema);
