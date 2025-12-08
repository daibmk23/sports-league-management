import { Match, MatchStatusCode } from "./mock-data";

export const MATCH_STATUS_META: Record<
  MatchStatusCode,
  { label: string; badge: string; dot: string; description: string }
> = {
  0: {
    label: "Pending",
    badge: "bg-slate-100 text-slate-700 border border-slate-200",
    dot: "bg-slate-400",
    description: "Waiting for coaches to upload rosters",
  },
  1: {
    label: "Roster Uploaded",
    badge: "bg-blue-100 text-blue-800 border border-blue-200",
    dot: "bg-blue-500",
    description: "Rosters are in; ready to play",
  },
  2: {
    label: "Playing",
    badge: "bg-amber-100 text-amber-800 border border-amber-200",
    dot: "bg-amber-500",
    description: "Match is in progress",
  },
  3: {
    label: "Ended",
    badge: "bg-emerald-100 text-emerald-800 border border-emerald-200",
    dot: "bg-emerald-500",
    description: "Result submitted by referee",
  },
};

export const MATCH_STORAGE_KEY = "league_matches_state";
const MATCH_STORAGE_VERSION = "v1";
export const LEAGUE_DATE_KEY = "league_current_date";

export function statusCodeFrom(raw?: string | number | null): MatchStatusCode {
  if (raw === 0 || raw === "0") return 0;
  if (raw === 1 || raw === "1") return 1;
  if (raw === 2 || raw === "2") return 2;
  if (raw === 3 || raw === "3") return 3;
  if (typeof raw === "string") {
    const lower = raw.toLowerCase();
    if (lower.includes("roster")) return 1;
    if (lower.includes("play")) return 2;
    if (lower.includes("end") || lower.includes("complete") || lower.includes("final") || lower.includes("finish")) return 3;
  }
  return 0;
}

export function statusLabelFrom(
  code?: MatchStatusCode,
  fallback: string = "Pending"
): string {
  if (typeof code === "number" && MATCH_STATUS_META[code]) {
    return MATCH_STATUS_META[code].label;
  }
  return fallback;
}

export function ensureMatchStatus(match: Match): Match {
  const code = statusCodeFrom(match.status_code ?? (match as any).statusCode ?? match.status);
  const label = statusLabelFrom(code, typeof match.status === "string" ? match.status : "Pending");
  return { ...match, status_code: code, status: label };
}

export function normalizeMatches(list: Match[]): Match[] {
  return list.map((m) => ensureMatchStatus(m));
}

export function mergeMatches(base: Match[], overrides: Match[] = []): Match[] {
  const map = new Map<string, Match>();
  normalizeMatches(base).forEach((m) => map.set(m.id, m));
  normalizeMatches(overrides).forEach((m) => map.set(m.id, m));
  return Array.from(map.values()).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
}

export function loadMatches(base: Match[] = []): Match[] {
  if (typeof window === "undefined") return normalizeMatches(base);
  try {
    const raw = localStorage.getItem(MATCH_STORAGE_KEY);
    if (!raw) return normalizeMatches(base);
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== MATCH_STORAGE_VERSION || !Array.isArray(parsed.matches)) {
      return normalizeMatches(base);
    }
    return mergeMatches(base, parsed.matches);
  } catch (err) {
    console.error("Failed to load stored matches", err);
    return normalizeMatches(base);
  }
}

export function persistMatches(matches: Match[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      MATCH_STORAGE_KEY,
      JSON.stringify({ version: MATCH_STORAGE_VERSION, matches: normalizeMatches(matches) })
    );
  } catch (err) {
    console.error("Failed to persist matches", err);
  }
}

export function upsertMatch(matches: Match[], updated: Match): Match[] {
  const copy = mergeMatches(matches, [updated]);
  persistMatches(copy);
  return copy;
}

export function loadLeagueDate(): Date {
  if (typeof window === "undefined") {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  }
  try {
    const stored = localStorage.getItem(LEAGUE_DATE_KEY);
    if (stored) {
      const parsed = new Date(stored);
      if (!isNaN(parsed.getTime())) {
        parsed.setHours(0, 0, 0, 0);
        return parsed;
      }
    }
  } catch (err) {
    console.error("Failed to load league date", err);
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

export function saveLeagueDate(date: Date) {
  if (typeof window === "undefined") return;
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  localStorage.setItem(LEAGUE_DATE_KEY, formatDateKey(copy));
}

export function formatDateKey(date: Date): string {
  return date.toISOString().split("T")[0];
}

export function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0 is Sunday
  // Start on Monday
  const diff = d.getDate() - ((day + 6) % 7);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getWeekDays(anchor: Date): Date[] {
  const start = startOfWeek(anchor);
  return Array.from({ length: 7 }).map((_, idx) => {
    const d = new Date(start);
    d.setDate(start.getDate() + idx);
    return d;
  });
}

export function matchesOnDate(matches: Match[], dateKey: string): Match[] {
  return normalizeMatches(matches).filter((m) => m.date === dateKey);
}

export function matchesInRange(matches: Match[], start: Date, end: Date): Match[] {
  const startKey = formatDateKey(start);
  const endKey = formatDateKey(end);
  return normalizeMatches(matches).filter((m) => m.date >= startKey && m.date <= endKey);
}

export function areAllEnded(list: Match[]): boolean {
  return normalizeMatches(list).every((m) => (m.status_code ?? statusCodeFrom(m.status)) === 3);
}

export function coachNamesForTeam(teamName?: string): string[] {
  // In production we should fetch coaches by team; placeholder empty array to avoid mock data.
  return [];
}
