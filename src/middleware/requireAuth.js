const jwt = require('jsonwebtoken');
const User = require('../modules/auth/user.model');
const HttpError = require('../utils/httpError');
const wrap = require('../utils/wrap');

// Authentication: valid JWT -> req.user
module.exports = wrap(async (req, res, next) => {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) throw new HttpError(401, 'Please sign in first');

  let payload;
  try {
    payload = jwt.verify(auth.slice(7), process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, 'Your session has expired. Please sign in again');
  }
  const user = await User.findById(payload.id);
  if (!user) throw new HttpError(401, 'Account no longer exists');
  req.user = user;
  next();
});
