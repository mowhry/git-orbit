import type { StyleOptions } from './style.js';

/** Normalized, cumulative activity. No GitHub response objects reach the renderer. */
export interface GitHubActivity {
  commits: number;
  pullRequests: number;
  reviews: number;
  /** Work the token cannot see, of any kind. Zero unless the user shows it on their profile. */
  privateContributions?: number;
  starsReceived: number;
  accountAgeDays: number;
  currentStreak?: number;
}

export interface OrbitState {
  score: number;
  satelliteCount: number;
  satelliteTier: number;
  orbitCount: number;
  orbitCapacity: number;
  starDensity: number;
  communicationLevel: number;
  activityLevel: number;
  /** Sections of the mothership, from 0 (no ship) to 8. */
  mothershipLevel: number;
  /** Moons around the world, from 0 to 3. */
  moonCount: number;
}

export interface Satellite {
  id: number;
  orbitIndex: number;
  angle: number;
  speed: number;
  tier: number;
  variant: number;
}

export type { Theme } from './renderer/themes.js';
/** Style values are validated by the renderer; see STYLE_CHOICES for what each one accepts. */
export interface RenderOptions extends StyleOptions { animation?: boolean }

export interface ActivitySnapshot {
  version: 1;
  username: string;
  fetchedAt: string;
  activity: GitHubActivity;
}
