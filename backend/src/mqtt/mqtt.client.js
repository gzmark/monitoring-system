const mqtt = require("mqtt");
const Device = require("../models/device.model");
const Readings = require("../models/readings.model");

function localHourKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${date.getHours()}`;
}

function createMqttClient({ io, state }) {
  //const mqttUrl = process.env.MQTT_URL;
  const topic = process.env.MQTT_TOPIC || "devices/+/+";
  //if (!mqttUrl) throw new Error("Missing MQTT_URL");
  
  const port = Number(process.env.MQTT_PORT || 1883);

  const client = mqtt.connect({
    protocol: process.env.MQTT_PROTOCOL || 'mqtt',
    host: process.env.MQTT_HOST || 'localhost',
    port: port,
    username: process.env.MQTT_USERNAME || undefined,
    password: process.env.MQTT_PASSWORD || undefined,
  });

  client.on("connect", () => {
    console.log(`MQTT connected, port: ${port}`);
    client.subscribe(topic);
  });
  
  client.on("error", (err) => {
    console.error("MQTT error:", err.message);
  });

  client.on("message", async (topicStr, buf) => {
    try {
      const payload = buf.toString();
      const parts = String(topicStr).split("/");
      if (parts.length < 3) return;

      const device_uid = parts[1];
      const type = parts[2];
      const now = Date.now();

      //console.log("MQTT:", device_uid, type, payload);

      //both last seen and last update
      state.lastSeen.set(device_uid, now);

      if (type === "heartbeat") {
        // Emit a generic "seen" so UIs can compute online/offline from WS only
        io.to(device_uid).emit("device_seen", { device_id: device_uid, ts: now }); // alive, seen, heartbeat, device_online
      }

      if (type === "battery") {
        const level = Number(payload);
        const msg = { device_id: device_uid, level, ts: now };

        // Back-compat: your old backend/front uses "battery" event name
        io.to(device_uid).emit("battery", { device_id: device_uid, battery: level, ts: now });
        io.to(device_uid).emit("level", msg);
        io.emit("device_level", msg); // dashboards listening globally

        if (Number.isFinite(level)) {
          state.lastLevelByDevice?.set(device_uid, level);
        }

        // Immediate persist (optional): keep separate from hourly rollup
        const minMs = process.env.READING_MIN_INTERVAL_MS
          ? Number(process.env.READING_MIN_INTERVAL_MS)
          : 0;
        if (minMs > 0 && Number.isFinite(level)) {
          const last = state.lastReadingStoredAt.get(device_uid) || 0;
          if (now - last >= minMs) {
            const device = await Device.findByUID(device_uid);
            if (device?.id) {
              await Readings.insertReading({ device_id: device.id, level, raw: null });
              state.lastReadingStoredAt.set(device_uid, now);
              state.lastHourlyReadingHourKey?.set(device_uid, localHourKey(new Date()));
            }
          }
        }
      }
    } catch (e) {
      console.error("MQTT message error:", e);
    }
  });

  return client;
}

module.exports = { createMqttClient };
