# 瑞诺家智能家居自动化脚本

通过巴法云 TCP 主题触发 AutoJS6 操作瑞诺家智能家居中的场景。脚本使用无障碍服务查找并点击场景按钮；直接查找失败后会尝试启动应用并进入“我的”页面。

## 使用方法

1. 在 Android 上安装 AutoJS6（原脚本基于 6.6.1），开启其无障碍服务，并安装、登录瑞诺家智能家居。
2. 将 `main.js`、`config.js`、`accessibility.js` 和 `device.js` 放在 AutoJS6 中同一目录，编辑 `config.js` 中的巴法云 UID、主题及场景名称，然后运行 `main.js`。
3. 单次主题触发对应场景，`leave` 仅在消息为 `off` 时触发；房间主题使用 `on` 和 `off` 分别触发进入和离开场景。

无障碍服务未开启时脚本会退出；控件查找有重试次数上限，权限或点击异常会结束当前场景操作。TCP 连接断开后会重试。

## 可选设备设置

`config.js` 中的 `device.enabled` 默认为 `false`。设为 `true` 后，可配置场景操作期间的 `musicVolume`、`brightness` 和 `interruptionFilter`；设为 `null` 表示不修改对应项目。音量按设备最大媒体音量钳制，亮度钳制到 0–255。勿扰值使用 Android interruption filter 常量，需要授予勿扰访问权限；亮度调整需要系统设置写入权限。操作完成或出错后脚本会尽力恢复原有状态，恢复失败会记录日志。

## 测试

在安装 Node.js 的电脑上运行：

```sh
node --test test/modules.test.js
```

测试使用模拟对象，不能替代 Android 真机权限与界面验证。

## 许可证

Made by 千啾略 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans)

本脚本仅供学习或个人使用，使用本脚本导致的任何问题由使用者自行承担。
