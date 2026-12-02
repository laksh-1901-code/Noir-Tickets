// GitHub OAuth. We don't use sessions - after GitHub confirms the user we issue our own JWT.
const passport = require('passport');
const { Strategy: GitHubStrategy } = require('passport-github2');
const User = require('../modules/auth/user.model');

const enabled = process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET;

if (enabled) {
  passport.use(
    new GitHubStrategy(
      {
        clientID: process.env.GITHUB_CLIENT_ID,
        clientSecret: process.env.GITHUB_CLIENT_SECRET,
        callbackURL: process.env.GITHUB_CALLBACK_URL,
        scope: ['user:email'],
      },
      async (_at, _rt, profile, done) => {
        try {
          const existing = await User.findOne({ githubId: profile.id });
          if (existing) return done(null, existing);

          const fallback = `${profile.username}@users.noreply.github.com`;
          let email = profile.emails?.[0]?.value || fallback;
          if (await User.exists({ email: email.toLowerCase() })) email = fallback;

          const created = await User.create({
            name: profile.displayName || profile.username,
            email,
            githubId: profile.id,
          });
          done(null, created);
        } catch (err) {
          done(err);
        }
      }
    )
  );
} else {
  console.log('GitHub OAuth is off (set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to enable)');
}
