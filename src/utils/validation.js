function requiredString(value, field, max = 180) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw new Error(`${field} is required and must be at most ${max} characters.`);
  }
  return value.trim();
}
function validEmail(value) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
function positiveInt(value, field = 'Quantity') {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 10000) throw new Error(`${field} must be a positive whole number.`);
  return n;
}
module.exports = { requiredString, validEmail, positiveInt };
