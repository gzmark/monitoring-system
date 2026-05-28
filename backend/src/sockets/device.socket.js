function registerDeviceSocket(io, state = null) {
  io.on("connection", (socket) => {
    console.log("Client connected");

    socket.on("join_device", (deviceId) => {
      if (!deviceId) return;
      socket.join(String(deviceId));
      console.log(`Joined device room: ${deviceId}`);
    });

    socket.on("battery", (payload) => {
      if (!payload?.device_id) return;

      const now = Date.now();

      if (state) {
        state.lastSeen.set(payload.device_id, now);
        const level = Number(payload.battery ?? payload.level);
        if (Number.isFinite(level)) {
          state.lastLevelByDevice?.set(payload.device_id, level);
        }
      }

      // re-emit to everyone listening to that device
      io.to(payload.device_id).emit("battery", payload);
    });

    socket.on("heartbeat", ({ device_id }) => {
      if (!device_id) return;

      const now = Date.now();

      if (state) {
        state.lastSeen.set(device_id, now);
      }

      io.to(device_id).emit("device_seen", {
        device_id,
        ts: now,
      });
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected");
    });
  });
}

module.exports = { registerDeviceSocket };
