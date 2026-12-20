import assert from 'node:assert/strict';
import { parseTimecode, formatTimecode } from '../src/engine/timecode.js';

// Stable golden vectors form the contract for future Rust/Java/Go implementations.
const vectors = [
  { text: '00:00:00,000', ms: 0 },
  { text: '00:00:00,001', ms: 1 },
  { text: '00:00:59,999', ms: 59999 },
  { text: '00:01:00,000', ms: 60000 },
  { text: '01:00:00,000', ms: 3600000 },
  { text: '99:59:59,999', ms: 359999999 }
];
for (const vector of vectors) {
  assert.equal(parseTimecode(vector.text), vector.ms, vector.text);
  assert.equal(formatTimecode(vector.ms), vector.text, String(vector.ms));
}
console.log(`Parity reference passed: ${vectors.length} golden timecode vectors.`);
