require("dotenv").config();

const http = require("http");
const { Server } = require("socket.io");

const { createApp } = require("./app");
const { pingDb } = require("./config/db");
const { registerDeviceSocket } = require("./sockets/device.socket");
const { createMqttClient } = require("./mqtt/mqtt.client");
const Device = require("./models/device.model");
const Readings = require("./models/readings.model");

async function main() {
  if (!process.env.JWT_SECRET) {
    throw new Error("Missing JWT_SECRET. Create backend/.env from backend/.env.example");
  }

  await pingDb();
  console.log("MySQL connected");

  const app = createApp();
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: { origin: "*" },
  });
  
  const state = {
    lastSeen: new Map(), // device_uid -> ms
    lastReadingStoredAt: new Map(), // device_uid -> ms (optional MQTT throttle)
    lastLevelByDevice: new Map(), // device_uid -> last numeric level (from MQTT battery)
    lastHourlyReadingHourKey: new Map(), // device_uid -> local calendar hour key last stored
    offline: new Set(), // device_uid
    dirtyLastSeen: new Set(), // device_uid seen since last flush
  };
  
  registerDeviceSocket(io, state);

  // MQTT -> WS bridge
  createMqttClient({ io, state });

  // Mark devices offline when no heartbeat/updates for threshold
  const offlineMs = process.env.DEVICE_OFFLINE_MS ? Number(process.env.DEVICE_OFFLINE_MS) : 10_000;
  const offlineCheckMs = process.env.DEVICE_OFFLINE_CHECK_MS
    ? Number(process.env.DEVICE_OFFLINE_CHECK_MS)
    : 5_000;

  function localHourKey(date) {
    return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${date.getHours()}`;
  }

  const hourlyReadingMs = process.env.READING_HOURLY_TICK_MS
    ? Number(process.env.READING_HOURLY_TICK_MS)
    : 60_000;

  setInterval(async () => {
    const nowMs = Date.now();
    const hk = localHourKey(new Date());
    for (const [device_uid, last] of state.lastSeen.entries()) {
      if (nowMs - last > offlineMs) continue;
      const level = state.lastLevelByDevice.get(device_uid);
      if (!Number.isFinite(level)) continue;
      if (state.lastHourlyReadingHourKey.get(device_uid) === hk) continue;
      try {
        const device = await Device.findByUID(device_uid);
        if (!device?.id) continue;
        await Readings.insertReading({ device_id: device.id, level, raw: null });
        state.lastHourlyReadingHourKey.set(device_uid, hk);
      } catch (e) {
        console.error("Hourly reading insert:", e);
      }
    }
  }, hourlyReadingMs);

  setInterval(() => {
    const now = Date.now();
    for (const [device_uid, last] of state.lastSeen.entries()) {
      const isOffline = now - last > offlineMs;
      const wasOffline = state.offline.has(device_uid);

      if (isOffline && !wasOffline) {
        state.offline.add(device_uid);
        io.to(device_uid).emit("device_status", { device_id: device_uid, status: "offline", ts: now });
        //io.to(device_uid).emit("device_offline", { device_id: device_uid, status: "offline", ts: now });
        //console.log("Device offline:", device_uid);
        //io.emit("device_status", { device_id: device_uid, status: "offline", ts: now });
      }

      if (!isOffline && wasOffline) {
        state.offline.delete(device_uid);
        io.to(device_uid).emit("device_status", { device_id: device_uid, status: "online", ts: now });
        //io.to(device_uid).emit("device_online", { device_id: device_uid, status: "online", ts: now });
        //io.emit("device_status", { device_id: device_uid, status: "online", ts: now });
      }
    }
  }, offlineCheckMs);

  // Also mark dirty on any MQTT update (more reliable than socket hooks)
  const origSet = state.lastSeen.set.bind(state.lastSeen);
  state.lastSeen.set = (k, v) => {
    state.dirtyLastSeen.add(String(k));
    return origSet(k, v);
  };

  const flushMs = process.env.LAST_SEEN_FLUSH_MS ? Number(process.env.LAST_SEEN_FLUSH_MS) : 60_000;
  setInterval(async () => {
    const ids = Array.from(state.dirtyLastSeen.values());
    state.dirtyLastSeen.clear();
    if (!ids.length) return;
    await Promise.allSettled(ids.map((uid) => Device.setLastSeenByUID(uid)));
  }, flushMs);

  const port = process.env.PORT ? Number(process.env.PORT) : 3002;
  server.listen(port, () => {
    console.log(`Backend listening on ${port}`);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

/*
setInterval(async () => {
  const now = Date.now();
  const timeout = 15000; // 15s (3 missed heartbeats)

  for (const [device_uid, last] of state.lastSeen.entries()) {
    if (now - last > timeout) {
      console.log(`Device offline: ${device_uid}`);

      // update DB
      await Device.updateLastSeen(device_uid, last, false);
    }
  }
}, 5000);
*/
