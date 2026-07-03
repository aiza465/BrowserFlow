// Minimal 5-field cron validator: minute hour day-of-month month day-of-week
// Supports *, numbers, ranges (a-b), steps (*/n), and comma lists.

const FIELD_RANGES = [
  [0, 59], // minute
  [0, 23], // hour
  [1, 31], // day of month
  [1, 12], // month
  [0, 7], // day of week (0 and 7 both = Sunday)
];

function isValidField(field, [min, max]) {
  return field.split(",").every((part) => {
    if (part === "*") return true;
    const stepMatch = part.match(/^(\*|\d+(-\d+)?)\/(\d+)$/);
    if (stepMatch) {
      const [, base] = stepMatch;
      return base === "*" || isValidField(base, [min, max]);
    }
    const rangeMatch = part.match(/^(\d+)-(\d+)$/);
    if (rangeMatch) {
      const a = Number(rangeMatch[1]);
      const b = Number(rangeMatch[2]);
      return a >= min && b <= max && a <= b;
    }
    if (/^\d+$/.test(part)) {
      const n = Number(part);
      return n >= min && n <= max;
    }
    return false;
  });
}

function isValid(expr) {
  if (typeof expr !== "string") return false;
  const fields = expr.trim().split(/\s+/);
  if (fields.length !== 5) return false;
  return fields.every((field, i) => isValidField(field, FIELD_RANGES[i]));
}

export default { isValid };
