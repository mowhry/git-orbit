/** Turns an animated constellation into a GIF, for places that do not play SVG. */

/** The pace of the scene itself: 16 images per second. */
export const FRAMES = 128;
export const SECONDS = FRAMES / 16;

/** How many times an animation plays during the loop. The body has two lines of frames, hence two of
 * its short animations; the ship crosses the scene twice per lap. */
function plays(name: string): number {
  if (name === 'led' || name.endsWith('-turn') || /^ship-(x|y|side|pose-\d|shuttle-\d)$/.test(name)) return 2;
  return name === 'ship-flame' ? SECONDS : name === 'ship-window' || name === 'ship-light' ? SECONDS / 2 : 1;
}

/** The scene frozen at a moment of the loop, from 0 to 1. Every craft flies exactly one lap and
 * the body turns once, so the last frame meets the first; at their real pace that would take minutes. */
export function freeze(svg: string, moment: number): string {
  return svg
    // Relays are timed on the real pace of two craft.
    .replace(/animation:relay-\d+ [^"]*/g, '')
    .replace(/ style="animation-delay:(-?[\d.]+s)"/g, ' style="--delay:$1"')
    .replace(/@media\(prefers-reduced-motion:reduce\)\{[^}]*\}\}/, '')
    .replace(/animation:([\w-]+) ([\d.]+)s([^;}"]*)/g, (rule, name: string, duration: string) =>
      `${rule};animation-play-state:paused;animation-delay:calc(var(--delay,0s) - ${duration}s*(1 + ${plays(name)}*var(--moment)))`)
    .replace('style="image-rendering', `style="--moment:${moment};image-rendering`);
}

/** Variable-length LZW, as GIF wants it: codes grow from 9 to 12 bits, then the table restarts. */
function compress(pixels: Uint8Array): Uint8Array {
  const CLEAR = 256, END = 257, output: number[] = [];
  let table = new Map<number, number>(), next = 258, size = 9, bits = 0, held = 0;
  const write = (code: number): void => {
    held |= code << bits;
    for (bits += size; bits >= 8; bits -= 8) { output.push(held & 255); held >>>= 8; }
  };
  write(CLEAR);
  let prefix = pixels[0]!;
  for (let i = 1; i < pixels.length; i++) {
    const key = prefix << 8 | pixels[i]!, known = table.get(key);
    if (known !== undefined) { prefix = known; continue; }
    write(prefix);
    if (next === 4096) { write(CLEAR); table = new Map(); next = 258; size = 9; }
    else {
      if (next === 1 << size) size++;
      table.set(key, next++);
    }
    prefix = pixels[i]!;
  }
  write(prefix);
  // The reader has added one more entry by now, and may already expect longer codes.
  if (next === 1 << size && size < 12) size++;
  write(END);
  if (bits) output.push(held & 255);
  return Uint8Array.from(output);
}

/** The colors that cover the most pixels. Craft move by fractions of a pixel, so their edges add
 * thousands of blended shades that nobody would miss. */
export function mostUsed(frames: Iterable<Uint8ClampedArray>): number[] {
  const counts = new Map<number, number>();
  for (const rgba of frames) for (const pixel of new Uint32Array(rgba.slice().buffer)) counts.set(pixel, (counts.get(pixel) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 255).map(([color]) => color);
}

/** Collects frames of RGBA pixels. Each one stores only the rectangle that changed. */
export class Gif {
  private readonly indices = new Map<number, number>();
  private readonly parts: Uint8Array<ArrayBuffer>[] = [];
  private previous: Uint32Array | undefined;
  /** Index 255 means "same as the frame before". */
  private static readonly SAME = 255;

  /** `palette` holds at most 255 colors; any other one becomes the nearest of them. */
  constructor(private readonly width: number, private readonly height: number, private readonly palette: readonly number[]) {
    palette.forEach((color, i) => this.indices.set(color, i));
  }

  private index(pixel: number): number {
    let index = this.indices.get(pixel);
    if (index !== undefined) return index;
    let best = Infinity;
    this.palette.forEach((color, i) => {
      const distance = [0, 8, 16].reduce((sum, shift) => sum + ((color >> shift & 255) - (pixel >> shift & 255)) ** 2, 0);
      if (distance < best) { best = distance; index = i; }
    });
    this.indices.set(pixel, index!);
    return index!;
  }

  /** `delay` is in hundredths of a second. */
  add(rgba: Uint8ClampedArray, delay: number): void {
    const { width, height, previous } = this, frame = new Uint32Array(rgba.slice().buffer);
    let left = width, right = -1, top = height, bottom = -1;
    for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
      if (previous && previous[i] === frame[i]) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      bottom = y;
    }
    // Nothing moved: a single unchanged pixel keeps the time.
    if (right < 0) left = right = top = bottom = 0;
    const w = right - left + 1, h = bottom - top + 1, pixels = new Uint8Array(w * h);
    for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o++) {
      const i = (top + y) * width + left + x;
      pixels[o] = previous && previous[i] === frame[i] ? Gif.SAME : this.index(frame[i]!);
    }
    this.previous = frame;
    const word = (value: number): number[] => [value & 255, value >> 8], data = compress(pixels);
    this.parts.push(Uint8Array.of(0x21, 0xf9, 4, 1 << 2 | 1, ...word(delay), Gif.SAME, 0,
      0x2c, ...word(left), ...word(top), ...word(w), ...word(h), 0, 8));
    for (let i = 0; i < data.length; i += 255) {
      const block = data.subarray(i, i + 255);
      this.parts.push(Uint8Array.of(block.length, ...block));
    }
    this.parts.push(Uint8Array.of(0));
  }

  finish(): Blob {
    const colors = new Uint8Array(256 * 3);
    this.palette.forEach((color, i) => colors.set([color & 255, color >> 8 & 255, color >> 16 & 255], i * 3));
    const text = (value: string): number[] => [...value].map(letter => letter.charCodeAt(0));
    return new Blob([Uint8Array.of(...text('GIF89a'), this.width & 255, this.width >> 8, this.height & 255, this.height >> 8, 0xf7, 0, 0),
      colors, Uint8Array.of(0x21, 0xff, 11, ...text('NETSCAPE2.0'), 3, 1, 0, 0, 0), ...this.parts, Uint8Array.of(0x3b)], { type: 'image/gif' });
  }
}

/** Draw the whole loop. `progress` receives values from 0 to 1. */
export async function record(svg: string, background: string, progress: (done: number) => void): Promise<Blob> {
  const canvas = document.createElement('canvas'), { width, height } = Object.assign(canvas, { width: 800, height: 400 });
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const pixels = (): Uint8ClampedArray => context.getImageData(0, 0, width, height).data;
  // Browsers that resist tracking give back noise instead of what was drawn.
  context.fillStyle = '#123456';
  context.fillRect(0, 0, width, height);
  if (pixels().some((value, i) => value !== [0x12, 0x34, 0x56, 255][i % 4])) throw new Error('This browser does not let pages read a drawing.');

  const draw = async (frame: number): Promise<Uint8ClampedArray> => {
    const image = new Image(), url = URL.createObjectURL(new Blob([freeze(svg, frame / FRAMES)], { type: 'image/svg+xml' }));
    try {
      image.src = url;
      await image.decode();
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0);
    } finally { URL.revokeObjectURL(url); }
    return pixels();
  };
  const samples: Uint8ClampedArray[] = [], every = 16, steps = FRAMES + FRAMES / every;
  for (let i = 0; i < FRAMES; i += every) { samples.push(await draw(i)); progress(samples.length / steps); }
  const gif = new Gif(width, height, mostUsed(samples)), time = (frame: number): number => Math.round(frame * SECONDS * 100 / FRAMES);
  for (let i = 0; i < FRAMES; i++) {
    gif.add(await draw(i), time(i + 1) - time(i));
    progress((samples.length + i + 1) / steps);
  }
  return gif.finish();
}
