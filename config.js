// 巴法云连接与场景配置；设备调整默认关闭。
module.exports = {
  host: "bemfa.com",
  port: 8344,
  uid: "API_KEY", // 替换为你的巴法云 uid
  topics: { sleep: "sleep006", meal: "meal006", leave: "leave006", welcome: "wel006", read: "read006" },
  pairTopics: { storage: "storage006", bathroom: "bathroom006", kitchen: "kitchen006" },
  actions: {
    sleep: "睡觉", meal: "吃饭", leave: "离家", welcome: "迎宾", read: "卧室浪漫阅读",
    storageEnter: "来到杂物间", storageExit: "离开杂物间",
    bathroomEnter: "来到洗手间", bathroomExit: "离开洗手间",
    kitchenEnter: "来到厨房间", kitchenExit: "离开厨房间"
  },
  heartbeatInterval: 50000,
  retryInterval: 5000,
  clickRetries: 3,
  clickInterval: 1000,
  loginWait: 5000,
  // 需要临时调整时设置 enabled；勿扰使用 Android interruption filter 常量。
  device: { enabled: false, musicVolume: 0, brightness: 0, interruptionFilter: null }
};
