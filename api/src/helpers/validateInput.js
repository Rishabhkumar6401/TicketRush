// Checks input against a zod schema and returns the cleaned values.
// Bad input throws a ZodError, which the error handler sends back as a 400.
function validateInput(schema, input) {
  return schema.parse(input ?? {});
}

module.exports = { validateInput };
