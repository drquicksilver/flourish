import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as shaders from '../../src/shaders.js';

// These work on one graphics card and not on the next, so no picture would show them up here
test('no smoothstep runs from a higher edge to a lower one', () => {
  let seen = 0;
  for (const [name, source] of Object.entries(shaders))
    for (const [call, from, to] of source.matchAll(/smoothstep\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,/g)) {
      seen++;
      assert.ok(+from < +to, `${name}: ${call}`);
    }
  assert.ok(seen > 10);
});

test('slopes across the screen are only asked for where every point asks', () => {
  for (const [name, source] of Object.entries(shaders)) {
    const code = source.replace(/\/\/.*/g, ''),
      main = code.slice(code.indexOf('void main()'));
    for (const { index } of main.matchAll(/dFdx|dFdy|fwidth/g)) {
      const before = main.slice(0, index);
      assert.equal(before.split('{').length - before.split('}').length, 1, `${name}: ${main.slice(index, index + 30)}`);
    }
  }
});
