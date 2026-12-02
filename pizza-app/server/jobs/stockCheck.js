const { Item, User } = require('../models');
const { sendMail } = require('../utils/mail');

// Emails admin(s) once per low-stock episode. Alert re-arms after the item is restocked.
module.exports = async function checkStock() {
  try {
    await Item.updateMany({ $expr: { $gte: ['$stock', '$threshold'] }, alerted: true }, { alerted: false });
    const low = await Item.find({ $expr: { $lt: ['$stock', '$threshold'] }, alerted: false });
    if (!low.length) return;
    const admins = await User.find({ role: 'admin' });
    const rows = low.map(i => `<li><b>${i.name}</b> (${i.category}): ${i.stock} left, threshold ${i.threshold}</li>`).join('');
    for (const a of admins) await sendMail(a.email, `Low stock alert: ${low.length} item(s)`, `<p>These items are below their threshold:</p><ul>${rows}</ul>`);
    await Item.updateMany({ _id: { $in: low.map(i => i._id) } }, { alerted: true });
    console.log(`[stock] alert sent for ${low.length} item(s)`);
  } catch (e) { console.error('[stock] check failed', e.message); }
};
