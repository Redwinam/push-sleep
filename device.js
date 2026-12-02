// 临时设备调整。先完整记录状态，任何失败均尝试恢复所有已修改的项目。
function clamp(value, max) {
  value = Number(value);
  max = Number(max);
  if (!isFinite(value) || !isFinite(max) || max < 0) throw new Error("无效的设备数值");
  return Math.max(0, Math.min(max, Math.round(value)));
}

function withDeviceSettings(env, options, task) {
  if (!options || !options.enabled) return task();
  var undo = [];
  try {
    var device = env.device;
    if (options.musicVolume != null) {
      var volume = device.getMusicVolume();
      var maxVolume = device.getMusicMaxVolume();
      var nextVolume = clamp(options.musicVolume, maxVolume);
      undo.push(function () { device.setMusicVolume(clamp(volume, maxVolume)); });
      device.setMusicVolume(nextVolume);
    }
    if (options.brightness != null) {
      var brightnessMode = device.getBrightnessMode();
      var brightness = device.getBrightness();
      var nextBrightness = clamp(options.brightness, 255);
      // 即使设置中途抛错，也要恢复自动亮度模式与亮度。
      undo.push(function () {
        try { device.setBrightness(clamp(brightness, 255)); }
        finally { device.setBrightnessMode(brightnessMode); }
      });
      device.setBrightnessMode(0);
      device.setBrightness(nextBrightness);
    }
    if (options.interruptionFilter != null) {
      var manager = env.context.getSystemService(env.context.NOTIFICATION_SERVICE);
      if (!manager || !manager.isNotificationPolicyAccessGranted()) {
        throw new Error("缺少勿扰模式访问权限");
      }
      var filter = manager.getCurrentInterruptionFilter();
      undo.push(function () { manager.setInterruptionFilter(filter); });
      manager.setInterruptionFilter(options.interruptionFilter);
    }
    return task();
  } finally {
    for (var i = undo.length - 1; i >= 0; i--) {
      try { undo[i](); } catch (error) { env.log("恢复设备状态失败: " + error); }
    }
  }
}

module.exports = { clamp: clamp, withDeviceSettings: withDeviceSettings };
