const fs = require('fs');

(async () => {
  const target = await fetch('http://127.0.0.1:9333/json/new?http://127.0.0.1:4300/', { method: 'PUT' }).then(r => r.json());
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(resolve => socket.addEventListener('open', resolve, { once: true }));
  let id = 0;
  const pending = new Map();
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const requestId = ++id;
    pending.set(requestId, message => message.error ? reject(message.error) : resolve(message.result));
    socket.send(JSON.stringify({ id: requestId, method, params }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await new Promise(resolve => setTimeout(resolve, 1800));
  await send('Runtime.evaluate', { expression: `
    localStorage.setItem('prista_user_email', 'padhmavignesh99@gmail.com');
    localStorage.setItem('prista_user', 'Padhma Vignesh');
    localStorage.setItem('prista_user_id', '99');
    localStorage.setItem('prista_roles', '["User"]');
  ` });
  for (const viewport of [
    { name: 'desktop', width: 1600, height: 2317, mobile: false },
    { name: 'mobile', width: 487, height: 1627, mobile: true }
  ]) {
    await send('Emulation.setDeviceMetricsOverride', { width: viewport.width, height: viewport.height, deviceScaleFactor: 1, mobile: viewport.mobile });
    await send('Page.navigate', { url: 'http://127.0.0.1:4300/profile' });
    await new Promise(resolve => setTimeout(resolve, 3000));
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, fromSurface: true });
    fs.writeFileSync(`.codex-build/profile-${viewport.name}.png`, Buffer.from(shot.data, 'base64'));
  }
  socket.close();
})().catch(error => { console.error(error); process.exit(1); });
