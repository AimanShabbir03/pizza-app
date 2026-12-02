require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Item, Pizza } = require('./models');

// Prices in Pakistani rupees (Rs.)
const data = {
  base: [['Classic Hand-tossed', 450], ['Thin Crust', 400], ['Cheese Burst', 650], ['Whole Wheat', 500], ['Multigrain', 550]],
  sauce: [['Tomato Marinara', 60], ['Spicy Arrabbiata', 80], ['Basil Pesto', 120], ['White Garlic', 100], ['Smoky BBQ', 90]],
  cheese: [['Mozzarella', 250], ['Cheddar', 220], ['Parmesan', 300], ['Vegan Cheese', 350]],
  veggie: [['Onion', 40], ['Capsicum', 60], ['Tomato', 40], ['Mushroom', 120], ['Black Olives', 100], ['Sweet Corn', 70], ['Jalapeno', 60], ['Paneer', 180]],
};
const thresholds = { base: 20, sauce: 10, cheese: 10, veggie: 10 };

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await User.deleteOne({ role: 'admin' });
  await User.create({ name: 'Admin', email: process.env.ADMIN_EMAIL, password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 10), role: 'admin', verified: true });
  await Item.deleteMany(); await Pizza.deleteMany();
  const items = {};
  for (const [category, list] of Object.entries(data))
    for (const [name, price] of list)
      items[name] = await Item.create({ category, name, price, stock: 50, threshold: thresholds[category] });
  const id = n => items[n]._id;
  await Pizza.insertMany([
    { name: 'Margherita', description: 'Tomato sauce, mozzarella and fresh tomato. Simple and always good.', base: id('Classic Hand-tossed'), sauce: id('Tomato Marinara'), cheese: id('Mozzarella'), veggies: [id('Tomato')] },
    { name: 'Veggie Supreme', description: 'Mushrooms, capsicum, onion and tomato on a hand-tossed base.', base: id('Classic Hand-tossed'), sauce: id('Tomato Marinara'), cheese: id('Mozzarella'), veggies: [id('Onion'), id('Capsicum'), id('Mushroom'), id('Tomato')] },
    { name: 'Paneer Tikka Fire', description: 'Spicy arrabbiata, cheddar, paneer, jalapeno and onion.', base: id('Thin Crust'), sauce: id('Spicy Arrabbiata'), cheese: id('Cheddar'), veggies: [id('Paneer'), id('Jalapeno'), id('Onion')] },
    { name: 'Pesto Garden', description: 'Basil pesto, parmesan, olives, mushrooms and capsicum.', base: id('Whole Wheat'), sauce: id('Basil Pesto'), cheese: id('Parmesan'), veggies: [id('Black Olives'), id('Mushroom'), id('Capsicum')] },
    { name: 'Corn Burst', description: 'Cheese-stuffed crust, white garlic sauce and sweet corn.', base: id('Cheese Burst'), sauce: id('White Garlic'), cheese: id('Mozzarella'), veggies: [id('Sweet Corn')] },
    { name: 'BBQ Garden', description: 'Smoky BBQ sauce with capsicum, onion and sweet corn.', base: id('Multigrain'), sauce: id('Smoky BBQ'), cheese: id('Mozzarella'), veggies: [id('Capsicum'), id('Onion'), id('Sweet Corn')] },
  ]);
  console.log(`Seeded. Admin login: ${process.env.ADMIN_EMAIL} / ${process.env.ADMIN_PASSWORD}`);
  process.exit(0);
})();
