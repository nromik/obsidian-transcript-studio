import assert from 'node:assert/strict';
import sharp from 'sharp';

export async function validateImage(buffer, size) {
  const metadata = await sharp(buffer).metadata();
  assert.equal(metadata.width, size.width);
  assert.equal(metadata.height, size.height);
  assert.equal(metadata.format, 'webp');
  assert(buffer.length <= 5_000_000, 'Screenshot exceeds 5 MB');
}
