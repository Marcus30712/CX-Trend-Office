import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { PM_POSES, pmArt } from '../app/pm-art.js';

test('PM art: six poses exist, small JPEGs', () => {
  assert.deepEqual(PM_POSES, ['face', 'brief', 'weekly', 'waiting', 'alert', 'ideas']);
  for (const pose of PM_POSES) {
    const file = new URL(`../${pmArt(pose)}`, import.meta.url);
    assert.ok(statSync(file).size <= 120 * 1024, pose);
    const head = readFileSync(file).subarray(0, 2);
    assert.deepEqual([...head], [0xff, 0xd8], pose);
  }
  assert.equal(pmArt('brief'), 'assets/pm/brief.jpg');
});
