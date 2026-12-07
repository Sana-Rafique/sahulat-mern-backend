require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Service = require('./models/Service');
const Booking = require('./models/Booking');
const Notification = require('./models/Notification');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/sahulat');
  await Promise.all([
    User.deleteMany({}),
    Service.deleteMany({}),
    Booking.deleteMany({}),
    Notification.deleteMany({})
  ]);

  const pw = await bcrypt.hash('123456', 10);

  const customer = await User.create({
    name: 'Ayesha Khan',
    email: 'customer@sahulat.pk',
    password: pw,
    phone: '+92-300-1112233',
    city: 'Karachi',
    role: 'Customer',
    walletBalance: 15000
  });

  const provider = await User.create({
    name: 'Bilal Ahmed',
    email: 'provider@sahulat.pk',
    password: pw,
    phone: '+92-321-4445566',
    city: 'Karachi',
    role: 'Provider',
    walletBalance: 8500,
    verified: true,
    category: 'AC & Electrical',
    hourlyRate: 1500,
    rating: 4.9,
    cnicDoc: 'https://res.cloudinary.com/demo/image/upload/sample_cnic.jpg',
    certificateDoc: 'https://res.cloudinary.com/demo/image/upload/sample_cert.jpg',
    availability: [
      { date: '2026-12-08', slot: '10:00 AM - 12:00 PM' },
      { date: '2026-12-08', slot: '02:00 PM - 04:00 PM' },
      { date: '2026-12-09', slot: '11:00 AM - 01:00 PM' }
    ]
  });

  const admin = await User.create({
    name: 'Zainab Tariq',
    email: 'admin@sahulat.pk',
    password: pw,
    phone: '+92-333-7778899',
    city: 'Lahore',
    role: 'Admin',
    walletBalance: 0,
    verified: true
  });

  const services = await Service.insertMany([
    {
      title: 'Split AC Deep Service & Gas Check',
      titleUr: 'اسپلٹ اے سی سروس اور گیس چیک',
      category: 'AC & Electrical',
      description: 'Complete coil wash, filter sanitization, and refrigerant pressure test.',
      basePrice: 2500,
      provider: provider._id
    },
    {
      title: 'Emergency Pipe Leak & Tap Fix',
      titleUr: 'ایمرجنسی پائپ لیک اور نل مرمت',
      category: 'Plumbing',
      description: 'Fast leak containment, valve replacement, and pressure testing.',
      basePrice: 1800,
      provider: provider._id
    },
    {
      title: 'Home Deep Cleaning & Sanitization',
      titleUr: 'گھر کی مکمل صفائی اور سینیٹائزیشن',
      category: 'Cleaning',
      description: 'Eco-friendly floor, kitchen, and bathroom deep cleaning crew.',
      basePrice: 4500,
      provider: provider._id
    },
    {
      title: 'UPS, Inverter & Wiring Diagnostics',
      titleUr: 'یو پی ایس، انورٹر اور وائرنگ چیک',
      category: 'AC & Electrical',
      description: 'Circuit breaker balancing, UPS backup tuning, and fault repair.',
      basePrice: 2200,
      provider: provider._id
    }
  ]);

  await Booking.create({
    bookingNumber: 'SH-2026-0001',
    customer: customer._id,
    provider: provider._id,
    service: services[0]._id,
    date: '2026-12-08',
    slot: '10:00 AM - 12:00 PM',
    address: 'Federal B Area, Block 14, Karachi',
    emergency: false,
    promoCode: 'SAHULAT10',
    totalAmount: 2250,
    status: 'On the way',
    otp: '1234',
    paymentStatus: 'Paid',
    history: [
      { status: 'Requested', timestamp: new Date(Date.now() - 3600000 * 3), by: 'Ayesha Khan (Customer)' },
      { status: 'Accepted', timestamp: new Date(Date.now() - 3600000 * 2), by: 'Bilal Ahmed (Provider)' },
      { status: 'On the way', timestamp: new Date(Date.now() - 1800000), by: 'Bilal Ahmed (Provider)' }
    ],
    messages: [
      { sender: 'Ayesha Khan', role: 'Customer', text: 'Assalam-o-Alaikum, please call when reaching Block 14.', time: new Date() },
      { sender: 'Bilal Ahmed', role: 'Provider', text: 'Walaikum Assalam, on the way with AC kit.', time: new Date() }
    ]
  });

  await Notification.insertMany([
    { user: customer._id, title: 'Provider On The Way', message: 'Bilal Ahmed is heading to Federal B Area for SH-2026-0001.' },
    { user: provider._id, title: 'Active Job SH-2026-0001', message: 'Customer paid PKR 2,250 via Sahulat Wallet. Completion OTP: 1234.' },
    { user: admin._id, title: 'Platform Ready', message: 'Seed data loaded for Karachi & Lahore.' }
  ]);

  console.log('Seed completed: customer@sahulat.pk, provider@sahulat.pk, admin@sahulat.pk (123456)');
  process.exit(0);
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
