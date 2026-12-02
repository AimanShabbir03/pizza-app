const router = require('express').Router();
const { Item, Pizza } = require('../models');
const { auth, adminOnly } = require('../middleware/auth');
const { h } = require('../utils/h');

// Customers: ingredient list without stock numbers
router.get('/public', auth, h(async (req, res) => {
  const items = await Item.find().select('category name price stock').lean();
  res.json(items.map(({ stock, ...i }) => ({ ...i, inStock: stock > 0 })));
}));

router.get('/pizzas', auth, h(async (req, res) => {
  res.json(await Pizza.find().populate('base sauce cheese veggies', 'category name price'));
}));

// Admin: full inventory
router.get('/', auth, adminOnly, h(async (req, res) => res.json(await Item.find().sort('category name'))));

router.patch('/:id', auth, adminOnly, h(async (req, res) => {
  const it = await Item.findById(req.params.id);
  for (const k of ['stock', 'threshold', 'price']) {
    const v = Number(req.body[k]);
    if (req.body[k] !== undefined && v >= 0) it[k] = v;
  }
  if (it.stock >= it.threshold) it.alerted = false; // re-arm the low-stock alert
  await it.save();
  res.json(it);
}));

module.exports = router;
