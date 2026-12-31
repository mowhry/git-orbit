import { currentStreak, normalizeActivity } from '../src/github/activity.js';
import type { GitHubActivity } from '../src/types.js';

/** "profile": the figures behind the image on the profile. "estimate": rebuilt from public pages.
 * "minimum": the same without the figures GitHub refused to give, because it limits anonymous requests. */
export interface Found { activity: GitHubActivity; source: 'profile' | 'estimate' | 'minimum'; unknown: Unknown[] }
/** Counted as zero in the activity, which must not be shown as a fact. */
export type Unknown = 'pullRequests' | 'reviews' | 'starsReceived';
export type Reading = Found | 'missing' | 'unavailable';
type Get = (url: string) => Promise<Response>;

/** Same service as many profile tools: https://github.com/grubersjoe/github-contributions-api */
const CALENDAR = 'https://github-contributions-api.jogruber.de/v4/';

interface Calendar { total: Record<string, number>; contributions: { date: string; count: number }[] }

/** Browsers cannot use GitHub's exact API without a token. The calendar knows how many contributions
 * there are, private ones included when shown, but not their kind: only what the search confirms as
 * pull requests and reviews is worth more than one point. */
export function estimate(calendar: Calendar, pullRequests: number, reviews: number, starsReceived: number, today: string): GitHubActivity {
  const total = Object.values(calendar.total).reduce((sum, count) => sum + count, 0);
  pullRequests = Math.min(pullRequests, total);
  reviews = Math.min(reviews, total - pullRequests);
  return normalizeActivity({ commits: total - pullRequests - reviews, pullRequests, reviews, starsReceived, accountAgeDays: 0,
    currentStreak: currentStreak(new Map(calendar.contributions.map(({ date, count }) => [date, count])), today) });
}

/** Everything here is public and read without an account. */
export async function readActivity(name: string, get: Get, today: string): Promise<Reading> {
  const json = async <T>(url: string, fallback: T): Promise<T> => {
    try { const response = await get(url); return response.ok ? await response.json() as T : fallback; } catch { return fallback; }
  };
  const saved = await json<{ activity?: unknown }>(`https://raw.githubusercontent.com/${name}/${name}/HEAD/output/.orbit-state/${name}.json`, {});
  try { return { activity: normalizeActivity(saved.activity), source: 'profile', unknown: [] }; } catch { /* not installed yet */ }

  const count = async (query: string): Promise<number | undefined> =>
    (await json<{ total_count?: number }>(`https://api.github.com/search/issues?per_page=1&q=${query}`, {})).total_count;
  try {
    const [calendar, pullRequests, reviews, repositories] = await Promise.all([
      get(`${CALENDAR}${name}?y=all`), count(`author:${name}+type:pr`), count(`reviewed-by:${name}+-author:${name}+type:pr`),
      json<{ stargazers_count: number }[] | undefined>(`https://api.github.com/users/${name}/repos?per_page=100&type=owner`, undefined)]);
    if (calendar.status === 404) return 'missing';
    if (!calendar.ok) return 'unavailable';
    const stars = repositories?.reduce((sum, repository) => sum + repository.stargazers_count, 0);
    const unknown = Object.entries({ pullRequests, reviews, starsReceived: stars }).filter(([, value]) => value === undefined).map(([key]) => key as Unknown);
    return { activity: estimate(await calendar.json() as Calendar, pullRequests ?? 0, reviews ?? 0, stars ?? 0, today),
      source: unknown.length ? 'minimum' : 'estimate', unknown };
  } catch { return 'unavailable'; }
}
