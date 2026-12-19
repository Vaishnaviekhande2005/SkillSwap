export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) {
      return next(Object.assign(new Error('Validation failed'), {
        statusCode: 400,
        details: parsed.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      }));
    }
    req[source] = parsed.data;
    return next();
  };
}
