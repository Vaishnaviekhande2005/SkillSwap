export function requireAdmin(req, _res, next) {
  if (req.user?.role !== 'admin') {
    return next(Object.assign(new Error('Administrator access required'), { statusCode: 403 }));
  }
  return next();
}
