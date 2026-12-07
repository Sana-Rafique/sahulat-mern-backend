const router = require('express').Router();
const Service = require('../models/Service');
const { protect, authorize } = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    const { category, q } = req.query;
    const query = { active: true };
    if (category && category !== 'All') query.category = category;
    if (q) query.$or = [{ title: { $regex: q, $options: 'i' } }, { category: { $regex: q, $options: 'i' } }];
    const services = await Service.find(query).populate('provider', 'name verified rating city availability category hourlyRate');
    res.json(services);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, authorize('Provider', 'Admin'), async (req, res) => {
  try {
    const service = await Service.create({ ...req.body, provider: req.user._id });
    res.status(201).json(service);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
