const router = require('express').Router();
const User = require('../models/User');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('Admin'));

router.get('/overview', async (req, res) => {
  try {
    const [users, bookings, payments] = await Promise.all([
      User.find().select('-password').sort('-createdAt'),
      Booking.find().populate('service customer provider', 'name email city verified').sort('-createdAt'),
      Payment.find().sort('-createdAt').limit(50)
    ]);
    const revenue = payments.filter(p => p.type === 'BookingPayment').reduce((s, p) => s + p.amount, 0);
    res.json({
      stats: {
        totalUsers: users.length,
        providersCount: users.filter(u => u.role === 'Provider').length,
        verifiedProviders: users.filter(u => u.role === 'Provider' && u.verified).length,
        totalBookings: bookings.length,
        revenue
      },
      users,
      bookings,
      payments
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/verify/:providerId', async (req, res) => {
  try {
    const verified = req.body.verified !== undefined ? Boolean(req.body.verified) : true;
    const provider = await User.findByIdAndUpdate(req.params.providerId, { $set: { verified } }, { new: true }).select('-password');
    if (!provider) return res.status(404).json({ message: 'Provider not found' });

    await Notification.create({
      user: provider._id,
      title: verified ? 'Provider Verified!' : 'Verification Updated',
      message: verified
        ? 'Your CNIC & trade documents are verified. Verified badge is now active.'
        : 'Your verification status has been updated by Admin.'
    });

    res.json(provider);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
