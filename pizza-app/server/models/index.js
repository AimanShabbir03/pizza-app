const mongoose = require('mongoose');
const { Schema } = mongoose;
const ref = n => ({ type: Schema.Types.ObjectId, ref: n });

exports.User = mongoose.model('User', new Schema({
  name: String,
  email: { type: String, unique: true, lowercase: true, trim: true },
  password: String,
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  verified: { type: Boolean, default: false },
  verifyToken: String,
  resetToken: String,
  resetExpires: Date,
}, { timestamps: true }));

exports.Item = mongoose.model('Item', new Schema({
  category: { type: String, enum: ['base', 'sauce', 'cheese', 'veggie'] },
  name: String,
  stock: { type: Number, default: 0 },
  threshold: { type: Number, default: 20 },
  price: { type: Number, default: 0 },
  alerted: { type: Boolean, default: false },
}));

exports.Pizza = mongoose.model('Pizza', new Schema({
  name: String, description: String, image: String, // optional photo URL, e.g. /pizzas/margherita.jpg
  base: ref('Item'), sauce: ref('Item'), cheese: ref('Item'), veggies: [ref('Item')],
}));

exports.Order = mongoose.model('Order', new Schema({
  user: ref('User'),
  name: String,
  ingredients: [{ item: ref('Item'), name: String, category: String }],
  quantity: Number,
  total: Number,
  status: { type: String, enum: ['Pending Payment', 'Order Received', 'In Kitchen', 'Sent to Delivery'], default: 'Pending Payment' },
  razorpayOrderId: String,
  paymentId: String,
}, { timestamps: true }));
