const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { User } = require('../models');
const { sendMail } = require('../utils/mail');
const { h, fail } = require('../utils/h');

const sign = u => jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
const out = u => ({ token: sign(u), user: { id: u._id, name: u.name, email: u.email, role: u.role } });
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

// Registration always creates a normal "user" - admins can never be created from here.
router.post('/register', h(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6) fail(400, 'Name, email and a password of 6+ characters are required');
  if (await User.findOne({ email: email.toLowerCase() })) fail(409, 'This email is already registered');
  const verifyToken = crypto.randomBytes(32).toString('hex');
  await User.create({ name, email, password: await bcrypt.hash(password, 10), verifyToken });
  const link = `${process.env.CLIENT_URL}/verify/${verifyToken}`;
  await sendMail(email, 'Verify your email', `<p>Hi ${name},</p><p><a href="${link}">Click here to verify your email</a>.</p><p>${link}</p>`);
  res.json({ message: 'Account created. Check your email for the verification link.' });
}));

router.get('/verify/:token', h(async (req, res) => {
  const user = await User.findOne({ verifyToken: req.params.token });
  if (!user) fail(400, 'This verification link is invalid');
  user.verified = true; await user.save();
  res.json({ message: 'Email verified. You can sign in now.' });
}));

const loginAs = role => h(async (req, res) => {
  const { email = '', password = '' } = req.body;
  const user = await User.findOne({ email: email.toLowerCase(), role });
  if (!user || !(await bcrypt.compare(password, user.password))) fail(401, 'Wrong email or password');
  if (role === 'user' && !user.verified) fail(403, 'Verify your email first. Check your inbox.');
  res.json(out(user));
});
router.post('/login', loginAs('user'));
router.post('/admin/login', loginAs('admin'));

router.post('/forgot', h(async (req, res) => {
  const user = await User.findOne({ email: (req.body.email || '').toLowerCase(), role: 'user' });
  if (user) {
    const raw = crypto.randomBytes(32).toString('hex');
    user.resetToken = sha(raw); user.resetExpires = Date.now() + 3600_000; await user.save();
    const link = `${process.env.CLIENT_URL}/reset/${raw}`;
    await sendMail(user.email, 'Reset your password', `<p><a href="${link}">Reset your password</a> (valid for 1 hour).</p><p>${link}</p>`);
  }
  res.json({ message: 'If that email is registered, a reset link is on its way.' });
}));

router.post('/reset/:token', h(async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 6) fail(400, 'Password must be 6+ characters');
  const user = await User.findOne({ resetToken: sha(req.params.token), resetExpires: { $gt: Date.now() } });
  if (!user) fail(400, 'This reset link is invalid or expired');
  user.password = await bcrypt.hash(password, 10); user.resetToken = undefined; user.resetExpires = undefined;
  await user.save();
  res.json({ message: 'Password updated. You can sign in now.' });
}));

module.exports = router;
