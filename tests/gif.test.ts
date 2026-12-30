import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateOrbitState, renderScene } from '../src/index.js';
import { STYLE_CHOICES } from '../src/style.js';
import { freeze, Gif, mostUsed } from '../studio/gif.js';
import { STAGES } from '../studio/model.js';

/** A small GIF reader, written from the specification, to check the writer. */
function read(file: Uint8Array): { width: number; height: number; frames: Uint32Array[]; delays: number[] } {
  let at = 0;
  const byte = (): number => file[at++]!, word = (): number => byte() | byte() << 8;
  assert.equal(String.fromCharCode(...file.subarray(0, 6)), 'GIF89a'); at = 6;
  const width = word(), height = word(); at += 3;
  const colors = file.subarray(at, at += 768), screen = new Uint32Array(width * height), frames: Uint32Array[] = [], delays: number[] = [];
  let transparent = -1;
  for (let kind = byte(); kind !== 0x3b; kind = byte()) {
    if (kind === 0x21) {
      if (byte() === 0xf9) { at += 2; delays.push(word()); transparent = byte(); at++; continue; }
      for (let size = byte(); size; size = byte()) at += size;
      continue;
    }
    assert.equal(kind, 0x2c);
    const left = word(), top = word(), w = word(), h = word(); at++;
    assert.equal(byte(), 8);
    const data: number[] = [];
    for (let size = byte(); size; size = byte()) { data.push(...file.subarray(at, at + size)); at += size; }
    let bits = 0, held = 0, position = 0, size = 9, table: number[][] = [], before: number[] | undefined;
    const pixels: number[] = [];
    for (;;) {
      while (bits < size) { assert.ok(position < data.length, 'the data ends too early'); held |= data[position++]! << bits; bits += 8; }
      const code = held & (1 << size) - 1; held >>>= size; bits -= size;
      if (code === 257) break;
      if (code === 256) { table = Array.from({ length: 258 }, (_, i) => [i]); size = 9; before = undefined; continue; }
      const entry: number[] = table[code] ?? [...before!, before![0]!];
      assert.ok(code <= table.length);
      for (const pixel of entry) pixels.push(pixel);
      if (before && table.length < 4096) table.push([...before, entry[0]!]);
      if (table.length === 1 << size && size < 12) size++;
      before = entry;
    }
    assert.equal(pixels.length, w * h);
    pixels.forEach((pixel, i) => {
      if (pixel !== transparent) screen[(top + Math.floor(i / w)) * width + left + i % w] = (colors[pixel * 3]! | colors[pixel * 3 + 1]! << 8 | colors[pixel * 3 + 2]! << 16 | 255 << 24) >>> 0;
    });
    frames.push(screen.slice());
  }
  return { width, height, frames, delays };
}

test('a GIF gives back the pixels that were drawn', async () => {
  const width = 300, height = 100, drawn: Uint32Array[] = [];
  let seed = 1;
  const random = (): number => (seed = seed * 48271 % 2147483647) / 2147483647;
  // Noise fills the code table several times over; then a small change, no change, and flat color.
  const noise = Uint32Array.from({ length: width * height }, () => (0xff000000 | Math.floor(random() * 200) * 0x010203) >>> 0);
  const small = noise.slice(); small[width * 40 + 7] = 0xff000000; small[width * 42 + 90] = 0xffffffff;
  const bytes = (frame: Uint32Array) => new Uint8ClampedArray(frame.slice().buffer);
  const all = [noise, small, small, new Uint32Array(width * height).fill(0xff17110d), noise], gif = new Gif(width, height, mostUsed(all.map(bytes)));
  for (const frame of all) {
    drawn.push(frame);
    gif.add(new Uint8ClampedArray(frame.slice().buffer), 10);
  }
  const result = read(new Uint8Array(await gif.finish().arrayBuffer()));
  assert.deepEqual([result.width, result.height, result.delays], [width, height, [10, 10, 10, 10, 10]]);
  drawn.forEach((frame, i) => assert.deepEqual(result.frames[i], frame, `frame ${i}`));
});

test('every length of image ends cleanly, and more than 255 colors fall back to the nearest', async () => {
  for (let width = 1; width < 1200; width += 7) {
    const frame = Uint32Array.from({ length: width }, (_, i) => (0xff000000 | i * i % 251) >>> 0), bytes = new Uint8ClampedArray(frame.slice().buffer);
    const gif = new Gif(width, 1, mostUsed([bytes]));
    gif.add(bytes, 5);
    assert.deepEqual(read(new Uint8Array(await gif.finish().arrayBuffer())).frames[0], frame);
  }
  // A thousand rare shades first, then a large flat area: the area keeps its exact color.
  const many = Uint32Array.from({ length: 5000 }, (_, i) => (i < 1000 ? 0xff000000 | i * 16001 : 0xff5c1543) >>> 0), bytes = new Uint8ClampedArray(many.slice().buffer);
  const gif = new Gif(5000, 1, mostUsed([bytes]));
  gif.add(bytes, 5);
  assert.ok(read(new Uint8Array(await gif.finish().arrayBuffer())).frames[0]!.subarray(1000).every(color => color === 0xff5c1543));
});

test('a frozen scene has every animation paused at the chosen moment, in every style', () => {
  for (const body of STYLE_CHOICES.body) for (const sky of STYLE_CHOICES.sky) {
    const svg = freeze(renderScene('octocat', calculateOrbitState(STAGES.veteran), { body, sky }), .25);
    const rules = svg.match(/animation:[^;}"]*[^}"]*/g) ?? [];
    assert.ok(rules.length > 20);
    for (const rule of rules) assert.match(rule, /^animation:[\w-]+ [\d.]+s[^;]*;animation-play-state:paused;animation-delay:calc\(/);
    assert.doesNotMatch(svg, /relay-\d+ |prefers-reduced|style="animation/);
    assert.match(svg, /<svg [^>]*style="--moment:0.25;image-rendering/);
  }
});
