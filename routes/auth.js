const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET || 'sahulat_super_secret_2026', { expiresIn: '7d' });

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, city, role, inviteCode, category } = req.body;
    if (role === 'Admin') {
      const validCode = process.env.ADMIN_INVITE_CODE || 'SAHULAT-ADMIN-2026';
      if (inviteCode !== validCode) {
        return res.status(403).json({ message: 'Invalid Admin Invite Code' });
      }
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(400).json({ message: 'Email already registered' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      phone,
      city: city || 'Karachi',
      role: ['Customer', 'Provider', 'Admin'].includes(role) ? role : 'Customer',
      category: category || 'Plumbing'
    });

    await Notification.create({
      user: user._id,
      title: 'Welcome to Sahulat',
      message: `Account created as ${user.role}. PKR 5,000 demo wallet credit added.`
    });

    const safeUser = user.toObject();
    delete safeUser.password;
    res.status(201).json({ token: signToken(user), user: safeUser });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() });
    if (!user || !(await bcrypt.compare(password || '', user.password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const safeUser = user.toObject();
    delete safeUser.password;
    res.json({ token: signToken(user), user: safeUser });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/me', protect, async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id }).sort('-createdAt').limit(25);
  const unreadCount = await Notification.countDocuments({ user: req.user._id, read: false });
  res.json({ user: req.user, notifications, unreadCount });
});

router.put('/notifications/read', protect, async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } });
  res.json({ success: true });
});

module.exports = router;
