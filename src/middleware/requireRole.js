const HttpError = require('../utils/httpError');

// Authorization (RBAC): requireRole('admin')
module.exports = (...roles) => (req, res, next) =>
  roles.includes(req.user.role)
    ? next()
    : next(new HttpError(403, `The '${req.user.role}' role cannot do this`));
