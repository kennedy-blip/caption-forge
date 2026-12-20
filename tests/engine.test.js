import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTimecode, formatTimecode } from '../src/engine/timecode.js';
import { parseSrt, serializeSrt } from '../src/engine/srt.js';

test('integer timecodes round trip', () => {
  assert.equal(parseTimecode('01:02:03,456'), 3723456);
  assert.equal(formatTimecode(3723456), '01:02:03,456');
});

test('timecode accepts dot separator and emits selected separator', () => {
  assert.equal(parseTimecode('00:00:01.025'), 1025);
  assert.equal(formatTimecode(1025, '.'), '00:00:01.025');
});

test('timecode rejects invalid components and unsafe ranges', () => {
  for (const value of ['00:60:00,000', '00:00:60,000', '00:00:00,1000', '1:00:00,000', '00:00:00']) {
    assert.throws(() => parseTimecode(value));
  }
  assert.throws(() => formatTimecode(-1));
  assert.throws(() => formatTimecode(1.5));
});

test('SRT import handles BOM, CRLF and multiline captions', () => {
  const parsed = parseSrt('\uFEFF1\r\n00:00:01,000 --> 00:00:02,250\r\nFirst line\r\nSecond line\r\n');
  assert.equal(parsed.cues.length, 1);
  assert.equal(parsed.cues[0].startMs, 1000);
  assert.equal(parsed.cues[0].endMs, 2250);
  assert.equal(parsed.cues[0].text, 'First line\nSecond line');
  assert.equal(parsed.unparsed.length, 0);
});

test('SRT serialization sorts cues and numbers them sequentially', () => {
  const output = serializeSrt([
    { startMs: 3000, endMs: 4000, text: 'Later' },
    { startMs: 1000, endMs: 2000, text: 'Earlier' }
  ]);
  assert.ok(output.indexOf('Earlier') < output.indexOf('Later'));
  assert.match(output, /^1\n00:00:01,000/);
  assert.match(output, /\n\n2\n00:00:03,000/);
});

test('malformed SRT blocks are reported without discarding valid cues', () => {
  const parsed = parseSrt('bad block\n\n1\n00:00:01,000 --> 00:00:02,000\nHello\n\n2\n00:00:03,000 --> 00:00:02,000\nBackwards');
  assert.equal(parsed.cues.length, 1);
  assert.equal(parsed.unparsed.length, 2);
  assert.ok(parsed.unparsed.every(block => block.error));
});

test('empty SRT produces no cues', () => {
  assert.deepEqual(parseSrt('  \n\r\n').cues, []);
});

test('SRT export and import preserve cue text and millisecond timing', () => {
  const original = [
    { startMs: 125, endMs: 1875, text: 'A short line' },
    { startMs: 2500, endMs: 4750, text: 'Two lines\\nwith a break' }
  ];
  const parsed = parseSrt(serializeSrt(original));
  assert.equal(parsed.unparsed.length, 0);
  assert.deepEqual(parsed.cues.map(({startMs,endMs,text}) => ({startMs,endMs,text})), original);
});

test('timecode supports the documented upper boundary', () => {
  assert.equal(parseTimecode('99:59:59,999'), 359999999);
  assert.equal(formatTimecode(359999999), '99:59:59,999');
  assert.throws(() => parseTimecode('100:00:00,000'));
});
