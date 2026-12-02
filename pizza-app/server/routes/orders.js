const router = require('express').Router();
const crypto = require('crypto');
const Razorpay = require('razorpay');
const { Item, Order } = require('../models');
const { auth, adminOnly } = require('../middleware/auth');
const { h, fail } = require('../utils/h');

const STATUSES = ['Order Received', 'In Kitchen', 'Sent to Delivery'];

// Demo mode: no Razorpay account needed. Used when PAYMENT_MODE=demo or no Razorpay key is set.
const isDemo = () => process.env.PAYMENT_MODE === 'demo' || !process.env.RAZORPAY_KEY_ID;

// Step 1: validate selection + stock, create a pending order (and a Razorpay order in real mode)
router.post('/checkout', auth, h(async (req, res) => {
  const { base, sauce, cheese, name, quantity } = req.body;
  const veggies = [...new Set(req.body.veggies || [])];
  if (!base || !sauce || !cheese || !veggies.length) fail(400, 'Choose a base, sauce, cheese and at least one vegetable');
  const qty = Math.max(1, Math.min(10, parseInt(quantity) || 1));

  const found = await Item.find({ _id: { $in: [base, sauce, cheese, ...veggies] } });
  const chosen = [[base, 'base'], [sauce, 'sauce'], [cheese, 'cheese'], ...veggies.map(v => [v, 'veggie'])].map(([id, cat]) => {
    const it = found.find(i => String(i._id) === String(id));
    if (!it || it.category !== cat) fail(400, 'Invalid ingredient selected');
    if (it.stock < qty) fail(400, `${it.name} is out of stock`);
    return it;
  });
  const total = chosen.reduce((s, i) => s + i.price, 0) * qty;

  const order = await Order.create({
    user: req.user.id, name: name || 'Custom pizza', quantity: qty, total,
    ingredients: chosen.map(i => ({ item: i._id, name: i.name, category: i.category })),
  });

  if (isDemo()) {
    order.razorpayOrderId = 'demo_' + order._id; await order.save();
    return res.json({ demo: true, orderId: order._id, amount: total * 100 });
  }
  if (!process.env.RAZORPAY_KEY_SECRET) fail(500, 'RAZORPAY_KEY_SECRET is missing in server/.env');
  const rzp = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
  const r = await rzp.orders.create({ amount: total * 100, currency: 'INR', receipt: String(order._id) });
  order.razorpayOrderId = r.id; await order.save();
  res.json({ orderId: order._id, razorpayOrderId: r.id, amount: r.amount, key: process.env.RAZORPAY_KEY_ID });
}));

// Step 2: confirm payment (Razorpay signature, or demo), confirm order, decrement stock
router.post('/verify', auth, h(async (req, res) => {
  const { orderId, demo, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const order = await Order.findOne({ _id: orderId, user: req.user.id });
  if (!order) fail(404, 'Order not found');

  let paymentId;
  if (isDemo()) {
    if (!demo || order.razorpayOrderId !== 'demo_' + order._id) fail(400, 'Invalid demo payment');
    paymentId = 'demo_pay_' + Date.now();
  } else {
    if (order.razorpayOrderId !== razorpay_order_id) fail(404, 'Order not found');
    const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
    if (expected !== razorpay_signature) fail(400, 'Payment verification failed');
    paymentId = razorpay_payment_id;
  }

  if (order.status === 'Pending Payment') {
    order.status = 'Order Received'; order.paymentId = paymentId; await order.save();
    await Item.updateMany({ _id: { $in: order.ingredients.map(i => i.item) } }, { $inc: { stock: -order.quantity } });
    await order.populate('user', 'name email');
    req.app.get('io').to('admins').emit('order:new', order);
  }
  res.json(order);
}));

router.get('/mine', auth, h(async (req, res) =>
  res.json(await Order.find({ user: req.user.id, status: { $ne: 'Pending Payment' } }).sort('-createdAt'))));

router.get('/', auth, adminOnly, h(async (req, res) =>
  res.json(await Order.find({ status: { $ne: 'Pending Payment' } }).populate('user', 'name email').sort('-createdAt'))));

router.patch('/:id/status', auth, adminOnly, h(async (req, res) => {
  if (!STATUSES.includes(req.body.status)) fail(400, 'Invalid status');
  const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true }).populate('user', 'name email');
  if (!order) fail(404, 'Order not found');
  req.app.get('io').to(`user:${order.user._id}`).emit('order:update', { id: order._id, status: order.status });
  res.json(order);
}));

module.exports = router;
