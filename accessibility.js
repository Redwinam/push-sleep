var deviceSettings = require('./device');

function isAvailable(env) {
  try { return !!(env.auto && env.auto.service); }
  catch (error) { env.log("检查无障碍服务失败: " + error); return false; }
}

function smartClick(env, label, config) {
  for (var i = 0; i < config.clickRetries; i++) {
    if (!isAvailable(env)) throw new Error("无障碍服务未开启或已断开");
    var button = env.text(label).findOnce();
    if (button) {
      var bounds = button.bounds();
      if (!env.click(bounds.centerX(), bounds.centerY())) throw new Error("点击失败: " + label);
      env.log("已点击 '" + label + "' 按钮");
      return true;
    }
    var login = env.text("登录").findOnce();
    if (login) {
      var loginBounds = login.bounds();
      if (!env.click(loginBounds.centerX(), loginBounds.centerY())) throw new Error("点击登录失败");
      if (i < config.clickRetries - 1) env.sleep(config.loginWait);
    } else if (i < config.clickRetries - 1) {
      env.sleep(config.clickInterval);
    }
  }
  env.log("等待按钮超时: " + label);
  return false;
}

function switchMode(env, config, modeName) {
  try {
    if (!isAvailable(env)) throw new Error("无障碍服务未开启或已断开");
    return deviceSettings.withDeviceSettings(env, config.device, function () {
      if (smartClick(env, modeName, config)) return true;
      env.log("直接切换失败，尝试启动应用");
      if (!env.launchApp("瑞诺家智能家居")) throw new Error("无法启动瑞诺家智能家居");
      return smartClick(env, "我的", config) && smartClick(env, modeName, config);
    });
  } catch (error) {
    env.log("执行模式失败: " + error);
    return false;
  }
}

module.exports = { isAvailable: isAvailable, smartClick: smartClick, switchMode: switchMode };
