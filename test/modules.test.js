const test = require('node:test');
const assert = require('node:assert/strict');
const { clamp, withDeviceSettings } = require('../device');
const { isAvailable, smartClick, switchMode } = require('../accessibility');
const config = { clickRetries: 3, clickInterval: 10, loginWait: 20, device: { enabled: false } };

function mock(nodes) {
  const calls = [];
  const env = {
    auto: { service: {} }, log: message => calls.push(['log', message]),
    text: label => ({ findOnce: () => nodes[label] ? { bounds: () => ({ centerX: () => 1, centerY: () => 2 }) } : null }),
    click: (x, y) => { calls.push(['click', x, y]); return true; },
    sleep: ms => calls.push(['sleep', ms]),
    launchApp: name => { calls.push(['launch', name]); return true; }
  };
  return { env, calls };
}

test('数值限制在有效范围并拒绝无效值', () => {
  assert.equal(clamp(-1, 15), 0);
  assert.equal(clamp(99, 15), 15);
  assert.equal(clamp(4.6, 15), 5);
  assert.throws(() => clamp(NaN, 15));
});

test('无障碍服务未开启时安全退出', () => {
  const { env, calls } = mock({});
  env.auto.service = null;
  assert.equal(isAvailable(env), false);
  assert.equal(switchMode(env, config, '睡觉'), false);
  assert.equal(calls.some(call => call[0] === 'launch'), false);
});

test('直接点击和启动应用后的降级流程', () => {
  const direct = mock({ '睡觉': true });
  assert.equal(switchMode(direct.env, config, '睡觉'), true);
  assert.equal(direct.calls.filter(c => c[0] === 'click').length, 1);
  const fallback = mock({ '我的': true });
  fallback.env.launchApp = () => { fallback.calls.push(['launch']); fallback.env.text = label => ({ findOnce: () => ['我的', '睡觉'].includes(label) ? { bounds: () => ({ centerX: () => 1, centerY: () => 2 }) } : null }); return true; };
  assert.equal(switchMode(fallback.env, config, '睡觉'), true);
  assert.equal(fallback.calls.filter(c => c[0] === 'launch').length, 1);
});

test('目标和登录按钮持续缺失或持续存在时均有界退出', () => {
  for (const nodes of [{}, { '登录': true }]) {
    const { env, calls } = mock(nodes);
    assert.equal(smartClick(env, '目标', config), false);
    assert.equal(calls.filter(c => c[0] === 'sleep').length, 2);
  }
});

test('设备调整钳制并在任务结束后恢复', () => {
  const calls = [];
  const device = {
    getMusicVolume: () => 7, getMusicMaxVolume: () => 15,
    setMusicVolume: v => calls.push(['volume', v]),
    getBrightnessMode: () => 1, getBrightness: () => 100,
    setBrightnessMode: v => calls.push(['mode', v]), setBrightness: v => calls.push(['brightness', v])
  };
  const manager = { isNotificationPolicyAccessGranted: () => true, getCurrentInterruptionFilter: () => 1, setInterruptionFilter: v => calls.push(['filter', v]) };
  const env = { device, context: { NOTIFICATION_SERVICE: 'notification', getSystemService: () => manager }, log: () => {} };
  assert.equal(withDeviceSettings(env, { enabled: true, musicVolume: -1, brightness: 999, interruptionFilter: 2 }, () => true), true);
  assert.deepEqual(calls, [['volume', 0], ['mode', 0], ['brightness', 255], ['filter', 2], ['filter', 1], ['brightness', 100], ['mode', 1], ['volume', 7]]);
});

test('权限异常与任务异常均回滚已修改设备状态', () => {
  const calls = [];
  const env = { device: { getMusicVolume: () => 5, getMusicMaxVolume: () => 10, setMusicVolume: v => calls.push(v) }, context: { getSystemService: () => ({ isNotificationPolicyAccessGranted: () => false }) }, log: () => {} };
  assert.throws(() => withDeviceSettings(env, { enabled: true, musicVolume: 0, interruptionFilter: 2 }, () => {}), /权限/);
  assert.deepEqual(calls, [0, 5]);
  assert.throws(() => withDeviceSettings(env, { enabled: true, musicVolume: 0 }, () => { throw Error('失败'); }), /失败/);
  assert.deepEqual(calls, [0, 5, 0, 5]);
});

test('查找和点击发生权限异常时安全退出', () => {
  const { env } = mock({});
  env.text = () => { throw Error('权限异常'); };
  assert.equal(switchMode(env, config, '睡觉'), false);
});
