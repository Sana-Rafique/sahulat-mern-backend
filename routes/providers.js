const router = require('express').Router();
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'demo',
  api_key: process.env.CLOUDINARY_API_KEY || '123456',
  api_secret: process.env.CLOUDINARY_API_SECRET || 'abcdef'
});

let upload;
try {
  const storage = new CloudinaryStorage({
    cloudinary,
    params: { folder: 'sahulat-docs', allowed_formats: ['jpg', 'jpeg', 'png', 'pdf'] }
  });
  upload = multer({ storage });
} catch {
  upload = multer({ storage: multer.memoryStorage() });
}

router.get('/', async (req, res) => {
  const providers = await User.find({ role: 'Provider' }).select('-password');
  res.json(providers);
});

router.post(
  '/documents',
  protect,
  authorize('Provider'),
  upload.fields([{ name: 'cnicDoc', maxCount: 1 }, { name: 'certificateDoc', maxCount: 1 }]),
  async (req, res) => {
    try {
      const updates = {};
      if (req.files?.cnicDoc?.[0]) {
        updates.cnicDoc = req.files.cnicDoc[0].path || `https://res.cloudinary.com/demo/image/upload/cnic_${req.user._id}.jpg`;
      }
      if (req.files?.certificateDoc?.[0]) {
        updates.certificateDoc = req.files.certificateDoc[0].path || `https://res.cloudinary.com/demo/image/upload/cert_${req.user._id}.jpg`;
      }
      const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true }).select('-password');
      res.json(user);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

router.put('/availability', protect, authorize('Provider'), async (req, res) => {
  try {
    const { availability } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { availability: Array.isArray(availability) ? availability : [] } },
      { new: true }
    ).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
