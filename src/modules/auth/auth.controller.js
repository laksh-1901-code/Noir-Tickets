const User = require('./user.model');
const HttpError = require('../../utils/httpError');
const wrap = require('../../utils/wrap');

const respondWithToken = (res, status, user) =>
  res.status(status).json({ success: true, token: user.createToken(), user: user.toPublic() });

// POST /api/auth/signup  - role is always 'customer'; admins come from the seed script
exports.signup = wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (!password) throw new HttpError(400, 'Password is required');
  const user = await User.create({ name, email, password });
  respondWithToken(res, 201, user);
});

// POST /api/auth/signin
exports.signin = wrap(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new HttpError(400, 'Email and password are required');
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await user.checkPassword(password))) throw new HttpError(401, 'Wrong email or password');
  respondWithToken(res, 200, user);
});

// GET /api/auth/me
exports.me = (req, res) => res.json({ success: true, user: req.user.toPublic() });

// PUT /api/auth/me  - change display name and/or password
exports.updateMe = wrap(async (req, res) => {
  const { name, password } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (name) user.name = name;
  if (password) user.password = password;
  await user.save();
  res.json({ success: true, user: user.toPublic() });
});

// GET /api/auth/github/callback -> hand the JWT to the browser in the URL #hash
// (a hash is never sent to servers, so it stays out of logs)
exports.githubDone = (req, res) => res.redirect(`/auth-success.html#token=${req.user.createToken()}`);
