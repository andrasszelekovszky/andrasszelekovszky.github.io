// Spaced repetition, a small SM-2 variant.
// grade: 1 Again, 2 Hard, 3 Good, 4 Easy.
const DAY = 864e5;

export function schedule(prev, grade, now = Date.now()) {
  const s = {
    reps: prev?.reps ?? 0,
    lapses: prev?.lapses ?? 0,
    ease: prev?.ease ?? 2.5,
    interval_days: prev?.interval_days ?? 0,
  };
  let wait; // milliseconds until the card is due again
  if (grade === 1) {
    s.lapses += 1;
    s.reps = 0;
    s.ease = Math.max(1.3, s.ease - 0.2);
    s.interval_days = 0;
    wait = 10 * 60e3;
  } else if (grade === 2) {
    s.ease = Math.max(1.3, s.ease - 0.15);
    s.interval_days = Math.max(1, s.interval_days * 1.2);
    s.reps += 1;
    wait = s.interval_days * DAY;
  } else if (grade === 3) {
    s.interval_days = s.reps === 0 ? 1 : s.reps === 1 ? 3 : s.interval_days * s.ease;
    s.reps += 1;
    wait = s.interval_days * DAY;
  } else {
    s.interval_days = s.reps === 0 ? 3 : s.interval_days * s.ease * 1.3;
    s.ease += 0.15;
    s.reps += 1;
    wait = s.interval_days * DAY;
  }
  s.interval_days = Math.round(s.interval_days * 100) / 100;
  s.due_at = new Date(now + wait).toISOString();
  s.last_reviewed_at = new Date(now).toISOString();
  return s;
}

// A phrase counts as known once it has survived a few days.
export const KNOWN_DAYS = 4;
export const isKnown = st => !!st && st.interval_days >= KNOWN_DAYS;

// Consecutive days with at least one review, counting back from today
// (or from yesterday, so a streak is not lost before today's session).
export function streak(timestamps) {
  const days = new Set(timestamps.map(t => dayKey(new Date(t))));
  const d = new Date();
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(d))) { n += 1; d.setDate(d.getDate() - 1); }
  return n;
}

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export const isToday = t => dayKey(new Date(t)) === dayKey(new Date());
