// Pure daily-session logic. No native imports, so it can be tested with plain Node.

export type Photo = { id: string; createdAt: number | null };
export type Decision = 'keep' | 'delete';

export type Session = {
  day: string;
  photos: Photo[];
  /** decisions[i] belongs to photos[i]; shorter than photos until the round is finished. */
  decisions: Decision[];
  /** How many leading photos are settled: kept for good, or already moved to the trash. */
  settled: number;
};

export type Stats = { streak: number; lastDay: string | null; deleted: number; kept: number };
export type Phase = 'empty' | 'swipe' | 'review' | 'done';

export const emptyStats: Stats = { streak: 0, lastDay: null, deleted: 0, kept: 0 };

export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function previousDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d - 1, 12));
}

/** Random photos the user has not kept before; falls back to kept ones once those run out. */
export function pickPhotos(
  library: Photo[],
  count: number,
  kept: ReadonlySet<string>,
  exclude: ReadonlySet<string> = new Set(),
  random: () => number = Math.random,
): Photo[] {
  const available = library.filter((p) => !exclude.has(p.id));
  const sample = (pool: Photo[], n: number) => {
    const a = [...pool];
    const size = Math.min(n, a.length);
    for (let i = 0; i < size; i++) {
      const j = i + Math.floor(random() * (a.length - i));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, size);
  };
  const fresh = sample(available.filter((p) => !kept.has(p.id)), count);
  if (fresh.length === count) return fresh;
  return [...fresh, ...sample(available.filter((p) => kept.has(p.id)), count - fresh.length)];
}

export function newSession(day: string, photos: Photo[]): Session {
  return { day, photos, decisions: [], settled: 0 };
}

export function phase(s: Session): Phase {
  if (s.photos.length === 0) return 'empty';
  if (s.decisions.length < s.photos.length) return 'swipe';
  return s.settled < s.photos.length ? 'review' : 'done';
}

export function decide(s: Session, decision: Decision): Session {
  if (s.decisions.length >= s.photos.length) return s;
  return { ...s, decisions: [...s.decisions, decision] };
}

export const canUndo = (s: Session) => s.decisions.length > s.settled;

export function undo(s: Session): Session {
  return canUndo(s) ? { ...s, decisions: s.decisions.slice(0, -1) } : s;
}

/** Changes the decision for a photo that is still waiting to be settled. */
export function setDecision(s: Session, id: string, decision: Decision): Session {
  return {
    ...s,
    decisions: s.decisions.map((d, i) =>
      i >= s.settled && s.photos[i].id === id ? decision : d,
    ),
  };
}

const unsettled = (s: Session, wanted: Decision) =>
  s.photos.filter((_, i) => i >= s.settled && s.decisions[i] === wanted);

export const pendingDeletes = (s: Session) => unsettled(s, 'delete');
export const pendingKeeps = (s: Session) => unsettled(s, 'keep');

export function settle(s: Session): Session {
  return { ...s, settled: s.decisions.length };
}

export function countDecisions(s: Session, decision: Decision): number {
  return s.decisions.filter((d) => d === decision).length;
}

export function addToStats(stats: Stats, s: Session): Stats {
  const streak =
    stats.lastDay === s.day
      ? stats.streak
      : stats.lastDay === previousDay(s.day)
        ? stats.streak + 1
        : 1;
  return {
    streak,
    lastDay: s.day,
    deleted: stats.deleted + pendingDeletes(s).length,
    kept: stats.kept + pendingKeeps(s).length,
  };
}

/** Applies a new daily amount to a running session without touching decided photos. */
export function resize(
  s: Session,
  count: number,
  library: Photo[],
  kept: ReadonlySet<string>,
  random: () => number = Math.random,
): Session {
  if (count <= s.photos.length) {
    return { ...s, photos: s.photos.slice(0, Math.max(count, s.decisions.length)) };
  }
  const used = new Set(s.photos.map((p) => p.id));
  return {
    ...s,
    photos: [...s.photos, ...pickPhotos(library, count - s.photos.length, kept, used, random)],
  };
}

/** Drops undecided photos that were removed from the library outside the app. */
export function dropMissing(s: Session, library: Photo[]): Session {
  const ids = new Set(library.map((p) => p.id));
  return { ...s, photos: s.photos.filter((p, i) => i < s.decisions.length || ids.has(p.id)) };
}
