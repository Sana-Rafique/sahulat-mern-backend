const router = require('express').Router();
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const User = require('../models/User');
const Notification = require('../models/Notification');
const Review = require('../models/Review');
const { protect } = require('../middleware/auth');

const NEXT_MAP = {
  'Requested': ['Accepted', 'Cancelled'],
  'Accepted': ['On the way', 'Cancelled'],
  'On the way': ['In Progress', 'Cancelled'],
  'In Progress': ['Completed', 'Cancelled'],
  'Completed': [],
  'Cancelled': []
};

router.post('/', protect, async (req, res) => {
  try {
    const { serviceId, providerId, date, slot, address, emergency, promoCode } = req.body;
    const service = await Service.findById(serviceId);
    if (!service) return res.status(404).json({ message: 'Service not found' });

    const targetProviderId = providerId || service.provider;
    if (targetProviderId && date && slot) {
      const conflict = await Booking.findOne({
        provider: targetProviderId,
        date,
        slot,
        status: { $nin: ['Cancelled', 'Completed'] }
      });
      if (conflict) {
        return res.status(409).json({ message: 'Provider already booked for this date & slot' });
      }
    }

    let amount = service.basePrice;
    if (emergency) amount = Math.round(amount * 1.2); // +20% emergency charge
    if ((promoCode || '').trim().toUpperCase() === 'SAHULAT10') {
      amount = Math.round(amount * 0.9); // 10% promo discount
    }

    const booking = await Booking.create({
      customer: req.user._id,
      provider: targetProviderId || null,
      service: service._id,
      date,
      slot,
      address,
      emergency: Boolean(emergency),
      promoCode: (promoCode || '').trim().toUpperCase() === 'SAHULAT10' ? 'SAHULAT10' : '',
      totalAmount: amount,
      status: 'Requested',
      otp: '1234',
      history: [{ status: 'Requested', timestamp: new Date(), by: req.user.name }]
    });

    if (targetProviderId) {
      await Notification.create({
        user: targetProviderId,
        title: 'New Booking Request',
        message: `${booking.bookingNumber} for ${service.title} on ${date} (${slot})`
      });
    }

    const populated = await Booking.findById(booking._id)
      .populate('service customer provider', 'name email phone city verified rating category');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/', protect, async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'Customer') filter = { customer: req.user._id };
    else if (req.user.role === 'Provider') filter = { $or: [{ provider: req.user._id }, { provider: null, status: 'Requested' }] };

    const bookings = await Booking.find(filter)
      .populate('service customer provider', 'name email phone city verified rating category')
      .sort('-createdAt');
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('service customer provider', 'name email phone city verified rating category');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id/status', protect, async (req, res) => {
  try {
    const { status, otp } = req.body;
    const booking = await Booking.findById(req.params.id).populate('service customer provider');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (!NEXT_MAP[booking.status]?.includes(status) && req.user.role !== 'Admin') {
      return res.status(400).json({ message: `Cannot transition from ${booking.status} to ${status}` });
    }

    if (status === 'Completed' && otp !== '1234' && otp !== booking.otp) {
      return res.status(400).json({ message: 'Invalid completion OTP. Use 1234.' });
    }

    if (status === 'Accepted' && !booking.provider && req.user.role === 'Provider') {
      booking.provider = req.user._id;
    }

    booking.status = status;
    // Append-only history entry
    booking.history.push({ status, timestamp: new Date(), by: `${req.user.name} (${req.user.role})` });

    if (status === 'Completed' && booking.provider) {
      await User.findByIdAndUpdate(booking.provider._id, { $inc: { walletBalance: Math.round(booking.totalAmount * 0.9) } });
    }

    await booking.save();

    await Notification.create({
      user: booking.customer._id,
      title: `Booking ${booking.bookingNumber}: ${status}`,
      message: `Your service status is now ${status}.`
    });

    const io = req.app.get('io');
    if (io) io.to(`booking_${booking._id}`).emit('booking_updated', booking);

    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/:id/chat', protect, async (req, res) => {
  try {
    const { text } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const msg = { sender: req.user.name, role: req.user.role, text, time: new Date() };
    booking.messages.push(msg);
    await booking.save();

    const io = req.app.get('io');
    if (io) io.to(`booking_${booking._id}`).emit('new_message', msg);

    res.json(msg);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/:id/review', protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const review = await Review.create({
      booking: booking._id,
      customer: req.user._id,
      provider: booking.provider,
      rating: Number(rating) || 5,
      comment
    });
    if (booking.provider) {
      const reviews = await Review.find({ provider: booking.provider });
      const avg = reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;
      await User.findByIdAndUpdate(booking.provider, { rating: Number(avg.toFixed(1)) });
    }
    res.status(201).json(review);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
