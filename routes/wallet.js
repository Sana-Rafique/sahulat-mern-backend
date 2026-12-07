const router = require('express').Router();
const User = require('../models/User');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const { protect } = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  const user = await User.findById(req.user._id).select('walletBalance');
  const payments = await Payment.find({ user: req.user._id }).sort('-createdAt').limit(30);
  res.json({ balance: user.walletBalance, payments });
});

router.post('/topup', protect, async (req, res) => {
  try {
    const idemKey = req.headers['idempotency-key'] || req.body.idempotencyKey;
    if (idemKey) {
      const existing = await Payment.findOne({ idempotencyKey: idemKey });
      if (existing) {
        const u = await User.findById(req.user._id).select('walletBalance');
        return res.json({ duplicate: true, balance: u.walletBalance, payment: existing });
      }
    }
    const amt = Number(req.body.amount || 0);
    if (amt <= 0) return res.status(400).json({ message: 'Invalid top-up amount' });

    const payment = await Payment.create({
      idempotencyKey: idemKey || undefined,
      user: req.user._id,
      amount: amt,
      type: 'Topup',
      status: 'Success'
    });
    const user = await User.findByIdAndUpdate(req.user._id, { $inc: { walletBalance: amt } }, { new: true });
    res.json({ balance: user.walletBalance, payment });
  } catch (err) {
    if (err.code === 11000) {
      const existing = await Payment.findOne({ idempotencyKey: req.headers['idempotency-key'] });
      const u = await User.findById(req.user._id).select('walletBalance');
      return res.json({ duplicate: true, balance: u.walletBalance, payment: existing });
    }
    res.status(500).json({ message: err.message });
  }
});

router.post('/pay/:bookingId', protect, async (req, res) => {
  try {
    const idemKey = req.headers['idempotency-key'] || req.body.idempotencyKey;
    if (idemKey) {
      const existing = await Payment.findOne({ idempotencyKey: idemKey });
      if (existing) {
        const u = await User.findById(req.user._id).select('walletBalance');
        return res.json({ duplicate: true, balance: u.walletBalance, payment: existing });
      }
    }

    const booking = await Booking.findById(req.params.bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.paymentStatus === 'Paid') {
      const u = await User.findById(req.user._id).select('walletBalance');
      return res.json({ alreadyPaid: true, balance: u.walletBalance, booking });
    }

    const user = await User.findById(req.user._id);
    if (user.walletBalance < booking.totalAmount) {
      return res.status(400).json({ message: 'Insufficient wallet balance' });
    }

    const payment = await Payment.create({
      idempotencyKey: idemKey || undefined,
      user: req.user._id,
      booking: booking._id,
      amount: booking.totalAmount,
      type: 'BookingPayment',
      status: 'Success'
    });

    user.walletBalance -= booking.totalAmount;
    await user.save();

    booking.paymentStatus = 'Paid';
    await booking.save();

    res.json({ balance: user.walletBalance, payment, booking });
  } catch (err) {
    if (err.code === 11000) {
      const existing = await Payment.findOne({ idempotencyKey: req.headers['idempotency-key'] });
      const u = await User.findById(req.user._id).select('walletBalance');
      return res.json({ duplicate: true, balance: u.walletBalance, payment: existing });
    }
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
