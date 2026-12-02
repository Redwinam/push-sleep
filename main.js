var CONFIG = require('./config');
var accessibility = require('./accessibility');
var modeLock = threads.lock();
var env = {
  auto: auto, device: device, context: context, text: text, click: click,
  sleep: sleep, log: log, launchApp: launchApp
};

function handleLine(line) {
  var topicMatch = line.match(/topic=([^&]+)/);
  var msgMatch = line.match(/msg=([^&]+)/);
  if (!topicMatch) return;
  var topic = topicMatch[1];
  var msg = msgMatch ? String(msgMatch[1]).trim().toLowerCase() : null;
  var action = null;
  var key;
  for (key in CONFIG.pairTopics) {
    if (CONFIG.pairTopics.hasOwnProperty(key) && topic === CONFIG.pairTopics[key]) {
      if (msg === 'on') action = CONFIG.actions[key + 'Enter'];
      if (msg === 'off') action = CONFIG.actions[key + 'Exit'];
      break;
    }
  }
  if (!action) {
    for (key in CONFIG.topics) {
      if (CONFIG.topics.hasOwnProperty(key) && topic === CONFIG.topics[key]) {
        if (key !== 'leave' || msg === 'off') action = CONFIG.actions[key];
        break;
      }
    }
  }
  if (action) {
    // 捕获本次消息的动作，避免异步线程读到后续消息的变量。
    (function (name) { threads.start(function () {
      modeLock.lock();
      try { accessibility.switchMode(env, CONFIG, name); } finally { modeLock.unlock(); }
    }); })(action);
  } else log('收到未知主题或消息未匹配: ' + topic);
}

function startTcpClient() {
  threads.start(function () {
    while (accessibility.isAvailable(env)) {
      var socket = null;
      var heartbeat = null;
      try {
        socket = new java.net.Socket(CONFIG.host, CONFIG.port);
        var output = new java.io.PrintWriter(socket.getOutputStream(), true);
        var input = new java.io.BufferedReader(new java.io.InputStreamReader(socket.getInputStream()));
        var topics = [];
        var key;
        for (key in CONFIG.topics) if (CONFIG.topics.hasOwnProperty(key)) topics.push(CONFIG.topics[key]);
        for (key in CONFIG.pairTopics) if (CONFIG.pairTopics.hasOwnProperty(key)) topics.push(CONFIG.pairTopics[key]);
        output.write('cmd=1&uid=' + CONFIG.uid + '&topic=' + topics.join(',') + '\r\n');
        output.flush();
        if (output.checkError()) throw new Error('订阅发送失败');
        log('TCP 连接成功，已订阅: ' + topics.join(','));
        heartbeat = (function (connection, writer) { return threads.start(function () {
          try {
            while (!connection.isClosed()) {
              writer.write('ping\r\n');
              writer.flush();
              if (writer.checkError()) { connection.close(); break; }
              sleep(CONFIG.heartbeatInterval);
            }
          } catch (error) { log('心跳结束: ' + error); }
        }); })(socket, output);
        var line;
        while ((line = input.readLine()) !== null) {
          if (!accessibility.isAvailable(env)) break;
          if (line) handleLine(String(line));
        }
        log('TCP 连接已断开');
      } catch (error) {
        log('TCP 连接错误: ' + error);
      } finally {
        if (socket) try { socket.close(); } catch (error) { log('关闭连接失败: ' + error); }
        if (heartbeat) heartbeat.interrupt();
      }
      if (accessibility.isAvailable(env)) sleep(CONFIG.retryInterval);
    }
    log('无障碍服务未开启或已断开，停止 TCP 客户端');
  });
}

if (accessibility.isAvailable(env)) {
  toast('启动TCP连接');
  startTcpClient();
} else {
  log('无障碍服务未开启，脚本已退出');
  toast('请先开启无障碍服务');
}
