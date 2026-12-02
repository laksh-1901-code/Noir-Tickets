const router = require('express').Router();
const passport = require('passport');
const ctrl = require('./auth.controller');
const requireAuth = require('../../middleware/requireAuth');

const githubOn = () => !!(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
const off = (req, res) => res.status(501).json({ success: false, message: 'GitHub sign-in is not set up on this server' });

router.post('/signup', ctrl.signup);
router.post('/signin', ctrl.signin);
router.get('/me', requireAuth, ctrl.me);
router.put('/me', requireAuth, ctrl.updateMe);

router.get('/github', (req, res, next) =>
  githubOn() ? passport.authenticate('github', { session: false, scope: ['user:email'] })(req, res, next) : off(req, res)
);
router.get(
  '/github/callback',
  (req, res, next) =>
    githubOn() ? passport.authenticate('github', { session: false, failureRedirect: '/login.html?error=github' })(req, res, next) : off(req, res),
  ctrl.githubDone
);

module.exports = router;
