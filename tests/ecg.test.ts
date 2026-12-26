import assert from 'node:assert/strict';
import { test } from 'node:test';
import { easeInOut, heartbeat, wave } from '../src/lib/ecg.ts';

test('心跳波形：首尾回到基线，依次出现短波、尖峰、回落、恢复波', () => {
  assert.ok(Math.abs(heartbeat(0)) < 1e-3);
  assert.ok(Math.abs(heartbeat(0.9999)) < 1e-3);
  assert.ok(Math.abs(heartbeat(0.8)) < 1e-3, '心跳之间应有平稳基线');
  assert.ok(heartbeat(0.17) > 0.08, '短波');
  assert.ok(heartbeat(0.3) > 0.85, '尖峰');
  assert.ok(heartbeat(0.325) < -0.15, '回落');
  assert.ok(heartbeat(0.47) > 0.18, '恢复波');
});

test('连续波形无缝循环：相隔一个完整周期的值相同，且相邻采样没有跳变', () => {
  const gains = [1, 0.8, 0.9];
  const period = 330;
  const loop = period * gains.length;
  for (let x = 0; x < loop; x += 3.7) assert.ok(Math.abs(wave(x, period, gains) - wave(x + loop, period, gains)) < 1e-9);
  for (const edge of [0, period, period * 2, loop]) assert.ok(Math.abs(wave(edge - 0.01, period, gains) - wave(edge + 0.01, period, gains)) < 1e-3);
  assert.ok(Number.isFinite(wave(-50, period, gains)), '负坐标也应有定义');
});

test('波形幅度有界，不会超出画布预留的高度', () => {
  for (let x = 0; x < 2000; x += 0.5) {
    const v = wave(x, 250, [1, 0.7]);
    assert.ok(v <= 1.02 && v >= -0.36, `越界：${v}`);
  }
});

test('开场缓动从 0 到 1 单调递增', () => {
  assert.equal(easeInOut(0), 0);
  assert.equal(easeInOut(1), 1);
  let last = -1;
  for (let p = 0; p <= 1; p += 0.05) {
    const v = easeInOut(p);
    assert.ok(v >= last);
    last = v;
  }
});
