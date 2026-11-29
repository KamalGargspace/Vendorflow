/**
 * Validate req.body against a Zod schema and replace with parsed output.
 * @param {import('zod').ZodSchema} schema
 */
export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.parse(req.body);
    req.body = parsed;
    next();
  };
}

/**
 * Validate req.query against a Zod schema.
 * @param {import('zod').ZodSchema} schema
 */
export function validateQuery(schema) {
  return (req, _res, next) => {
    const parsed = schema.parse(req.query);
    req.query = parsed;
    next();
  };
}
