import { SATELLITE_NAMES } from './renderer/assets.generated.js';
import { BODY_NAMES, type Body } from './renderer/body.js';
import { isHexColor, LIVERY_NAMES } from './renderer/liveries.js';
import { ORBIT_STYLES, type OrbitStyle } from './renderer/orbit.js';
import { SKY_NAMES, type Sky } from './renderer/sky.js';
import { THEME_NAMES, type Theme } from './renderer/themes.js';
import { makeRng } from './utils/seed.js';

export type SatelliteType = typeof SATELLITE_NAMES[number];

/** A fully resolved look. `satellites` and `colors` may still be "mixed", decided per craft. */
export interface Style {
  theme: Theme;
  body: Body;
  satellites: SatelliteType | 'mixed';
  /** Livery name, "mixed", or a custom #rrggbb. */
  colors: string;
  orbits: OrbitStyle;
  sky: Sky;
}
export type StyleOptions = { preset?: string } & { [K in keyof Style]?: string };

const DEFAULT_STYLE: Style = {
  theme: 'transparent', body: 'earth', satellites: 'cubesat', colors: 'classic', orbits: 'dots', sky: 'stars',
};

/** Ready-made looks. Any option given explicitly wins over the preset. */
export const PRESETS = {
  classic: {},
  interstellar: { theme: 'dark', body: 'black-hole', satellites: 'probe', colors: 'gold', sky: 'nebula' },
  warp: { theme: 'midnight', body: 'wormhole', satellites: 'mixed', colors: 'violet', sky: 'galaxy' },
  'red-planet': { theme: 'ember', body: 'mars', satellites: 'rocket', colors: 'crimson', orbits: 'dashes' },
  moonshot: { theme: 'dark', body: 'moon', satellites: 'astronaut', orbits: 'dashes', sky: 'meteors' },
  invasion: { theme: 'aurora', body: 'alien', satellites: 'ufo', colors: 'emerald' },
  synthwave: { theme: 'synthwave', body: 'saturn', satellites: 'sputnik', colors: 'neon', orbits: 'line' },
  lighthouse: { theme: 'midnight', body: 'pulsar', satellites: 'telescope', colors: 'mono', sky: 'nebula' },
  inferno: { theme: 'ember', body: 'lava', satellites: 'station', colors: 'gold', sky: 'meteors' },
} satisfies Record<string, Partial<Style>>;

const RANDOM = 'random';
/** Accepted values per option, as shown by --help and in error messages. */
export const STYLE_CHOICES = {
  preset: [...Object.keys(PRESETS), RANDOM],
  theme: THEME_NAMES,
  body: [...BODY_NAMES, RANDOM],
  satellites: [...SATELLITE_NAMES, 'mixed', RANDOM],
  colors: [...LIVERY_NAMES, 'mixed', RANDOM],
  orbits: [...ORBIT_STYLES, RANDOM],
  sky: [...SKY_NAMES, RANDOM],
} satisfies Record<keyof StyleOptions, readonly string[]>;
export const STYLE_KEYS = Object.keys(STYLE_CHOICES) as (keyof StyleOptions)[];

/**
 * Every value gets its own seeded score and the best one wins. Unlike indexing into the
 * list, adding a value later only moves the few users who draw the new one.
 */
export function pick<T extends string>(username: string, key: string, values: readonly T[]): T {
  const score = (value: T): number => makeRng(`${username}:style:${key}:${value}`)();
  return values.reduce((best, value) => score(value) > score(best) ? value : best);
}

/**
 * Validate user input and settle every option. Empty strings count as "not set" so that
 * blank GitHub Action inputs fall through. "random" is drawn from the username: it is a
 * personal look, and the same one on every run.
 */
export function resolveStyle(username: string, options: StyleOptions = {}): Style {
  username = username.toLowerCase();
  const given: StyleOptions = {};
  for (const key of STYLE_KEYS) {
    let value = options[key]?.trim().toLowerCase();
    if (!value) continue;
    // A bare hex value avoids having to escape "#" in URLs, YAML and shells.
    if (key === 'colors' && isHexColor(`#${value.replace(/^#/, '')}`)) value = `#${value.replace(/^#/, '')}`;
    else if (!(STYLE_CHOICES[key] as readonly string[]).includes(value))
      throw new Error(`Unknown ${key} "${value}". Choose ${STYLE_CHOICES[key].join(', ')}${key === 'colors' ? ', or a #rrggbb colour' : ''}.`);
    given[key] = value;
  }
  const { preset = 'classic', ...explicit } = given;
  const base: { [K in keyof Style]?: string } = preset === RANDOM
    ? { body: RANDOM, satellites: RANDOM, colors: RANDOM, orbits: RANDOM, sky: RANDOM }
    : PRESETS[preset as keyof typeof PRESETS];
  const style: Record<keyof Style, string> = { ...DEFAULT_STYLE, ...base, ...explicit };
  if (style.body === RANDOM) style.body = pick(username, 'body', BODY_NAMES);
  if (style.satellites === RANDOM) style.satellites = pick(username, 'satellites', SATELLITE_NAMES);
  if (style.colors === RANDOM) style.colors = pick(username, 'colors', LIVERY_NAMES);
  // Hiding the orbits has to be a deliberate choice.
  if (style.orbits === RANDOM) style.orbits = pick(username, 'orbits', ORBIT_STYLES.filter(o => o !== 'none'));
  if (style.sky === RANDOM) style.sky = pick(username, 'sky', SKY_NAMES);
  return style as Style;
}

/** The type and colours of one craft; its position never depends on them. */
export function craftStyle(username: string, id: number, style: Style): { type: SatelliteType; color: string } {
  return {
    type: style.satellites === 'mixed' ? pick(username, `craft:${id}`, SATELLITE_NAMES) : style.satellites,
    color: style.colors === 'mixed' ? pick(username, `livery:${id}`, LIVERY_NAMES) : style.colors,
  };
}
