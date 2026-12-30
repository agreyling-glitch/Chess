import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import test from 'node:test';
import { buildId } from '../scripts/build-id.mjs';

const root = resolve(import.meta.dirname, '..');

test('Workers Builds supplies the deployed revision even with other CI metadata present', () => {
  assert.equal(buildId(root, {
    WORKERS_CI_COMMIT_SHA: 'a1b2c3d4'.repeat(5),
    GITHUB_SHA: '5'.repeat(40),
  }), 'a1b2c3d4');
});

test('invalid CI input cannot be stamped into scripts', () => {
  assert.equal(buildId(root, { WORKERS_CI_COMMIT_SHA: "invalid'", GITHUB_SHA: '6'.repeat(40) }), '66666666');
});

test('local packaging reads the current checkout rather than a previous WASM build', () => {
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' });
  assert.equal(buildId(root, {}), head.slice(0, 8));
});
