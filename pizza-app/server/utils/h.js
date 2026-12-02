exports.h = fn => (req, res) => fn(req, res).catch(e => res.status(e.status || 500).json({ message: e.message }));
exports.fail = (status, message) => { const e = new Error(message); e.status = status; throw e; };
