const Readings = require("../models/readings.model");
const Device = require("../models/device.model");

async function resolveDeviceDbId(raw) {
  if (raw === undefined || raw === null) return null;
  const s = String(raw).trim();
  if (!s) return null;
  if (/^\d+$/.test(s)) {
    const n = Number(s);
    if (Number.isFinite(n) && n > 0) return n;
  }
  const row = await Device.findByUID(s);
  return row?.id ?? null;
}

async function createReading(req, res) {
  const { device_id, level, raw } = req.body || {};
  if (device_id === undefined || level === undefined) {
    return res.status(400).json({ message: "Missing fields" });
  }
  const dbId = await resolveDeviceDbId(device_id);
  if (!dbId) return res.status(400).json({ message: "Invalid device_id" });
  const id = await Readings.insertReading({ device_id: dbId, level, raw });
  return res.status(201).json({ message: "Reading stored", id });
}

async function getReadings(req, res) {
  const dbId = await resolveDeviceDbId(req.query.device_id);
  if (!dbId) return res.status(400).json({ message: "Invalid device_id" });

  const from = req.query.from ? String(req.query.from) : null;
  const to = req.query.to ? String(req.query.to) : null;

  const rows = await Readings.getReadingsByDeviceAndDateRange({ device_id: dbId, from, to, user: req.user });
  return res.json(rows);
}

async function getStats(req, res) {
  const dbId = await resolveDeviceDbId(req.query.device_id);
  if (!dbId) return res.status(400).json({ message: "Invalid device_id" });

  const from = req.query.from ? String(req.query.from) : null;
  const to = req.query.to ? String(req.query.to) : null;

  const stats = await Readings.getStats({ device_id: dbId, from, to, user: req.user });
  return res.json(stats);
}

module.exports = { createReading, getReadings, getStats };

