import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { BODIES } from '../src/renderer/assets.generated.js';
import { body, bodyMotion, type Body } from '../src/renderer/body.js';

for (const [name, { dataUri, frameCount, width, height, solid, symbol }] of Object.entries(BODIES)) {
  test(`${name}: the animation strip has distinct, nonempty frames and stays light`, () => {
    const png = Buffer.from(dataUri.split(',')[1]!, 'base64');
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    assert.equal(png.readUInt32BE(16), frameCount * width);
    assert.equal(png.readUInt32BE(20), height);
    assert.equal(png[25], 3, 'indexed palette');
    assert.ok(png.length <= 40000, `${png.length} bytes`);
    assert.ok(frameCount * width <= 6912, 'no wider than the original Earth strip');
    assert.match(symbol, new RegExp(`^<symbol id="${name}" viewBox="0 0 ${width} ${height}">`));
    let offset = 8;
    const data: Buffer[] = [];
    while (offset < png.length) {
      const length = png.readUInt32BE(offset);
      if (png.toString('ascii', offset + 4, offset + 8) === 'IDAT') data.push(png.subarray(offset + 8, offset + 8 + length));
      offset += length + 12;
    }
    const pixels = inflateSync(Buffer.concat(data));
    const rowWidth = frameCount * width + 1;
    const hashes = new Set<string>(), masks = new Set<string>();
    for (let frame = 0; frame < frameCount; frame++) {
      const image = Buffer.alloc(width * height);
      for (let y = 0; y < height; y++) {
        assert.equal(pixels[y * rowWidth], 0, 'unfiltered pixel scanline');
        pixels.copy(image, y * width, y * rowWidth + 1 + frame * width, y * rowWidth + 1 + (frame + 1) * width);
      }
      const mask = Buffer.from(image.map(value => value > 0 ? 1 : 0));
      assert.ok(mask.reduce((sum, value) => sum + value, 0) > 600, 'no blank frame');
      masks.add(mask.toString('base64'));
      hashes.add(createHash('sha256').update(image).digest('hex'));
    }
    assert.equal(hashes.size, frameCount);
    if (solid) assert.equal(masks.size, 1, 'a solid body stays round and stationary');
  });
}

test('only bodies with a fixed opaque silhouette keep a still underneath', () => {
  assert.ok(BODIES.earth.solid);
  for (const [name, { solid }] of Object.entries(BODIES))
    assert.equal(body(name as Body, true).includes(`href="#${name}"`), solid, name);
});

test('Earth uses discrete pixel frames with a static fallback and no external resources', () => {
  assert.match(bodyMotion('earth'), /96s steps\(96,end\) infinite/);
  assert.match(body('earth', true), /overflow="hidden"/);
  assert.match(body('earth', true), /href="data:image\/png;base64,/);
  assert.doesNotMatch(body('earth', false), /<image|earth-turn/);
  assert.match(body('earth', false), /href="#earth"/);
});
