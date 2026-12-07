const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  idempotencyKey: { type: String, unique: true, sparse: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
  amount: { type: Number, required: true },
  type: { type: String, enum: ['Topup', 'BookingPayment', 'Payout'], required: true },
  status: { type: String, default: 'Success' }
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
