const Device = require("../models/device.model");
const { toIntOrNull } = require("../utils/helpers");

async function initDevice(req, res) {
  const { device_uid, device_id, lat, lng } = req.body || {};
  const uid = String(device_uid || device_id || "").trim();
  if (!uid) return res.status(400).json({ message: "Missing device_uid" });

  const lt = lat !== undefined && lat !== null
    ? Number(lat)
    : null;

  const lg = lng !== undefined && lng !== null
    ? Number(lng)
    : null;

  const label = `ESP32-${uid}`;
  await Device.insertIfNotExists(uid, label, lt, lg);
  return res.json({ message: "Device initialized" });
}

async function getAllDevices(req, res) {
  const rows = await Device.getAllDevices();
  return res.json(rows);
}

async function getUnregisteredDevices(req, res) {
  const rows = await Device.getUnregistered();
  return res.json(rows);
}

async function getRegisteredDevices(req, res) {
  const rows = await Device.getRegisteredWithRelations({ user: req.user });
  return res.json(rows);
}

async function registerDevice(req, res) {
  const uid = String(req.params.device_uid || "").trim();
  if (!uid) return res.status(400).json({ message: "Missing device_uid" });

  const result = await Device.registerByUID(uid);
  if (!result.affectedRows) {
    return res.status(404).json({ message: "Device not found or already registered" });
  }

  return res.json({ message: "Device registered", id: uid });
}

async function searchDevice(req, res) {
  const uid = String(req.params.device_uid || "").trim();
  if (!uid) return res.status(400).json({ message: "Missing device_uid" });

  const device = await Device.findByUID(uid);
  if (!device) return res.status(404).json({ message: "Not found" });

  if (req.user?.role === "operator" && device?.operator_id !== req.user?.id) {
    return res.status(404).json({ message: "Not found" });
    //return res.status(403).json({ message: "Forbidden" });
  }

  return res.json(device);
}

async function getDevice(req, res) {
  const uid = String(req.params.device_uid || "").trim();
  if (!uid) return res.status(400).json({ message: "Missing device_uid" });

  const device = await Device.findByExactUID(uid);
  if (!device) return res.status(404).json({ message: "Not found" });

  return res.json(device);
}

async function updateDevice(req, res) {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ message: "Invalid id" });

  const body = req.body || {};
  const fields = {
    device_name: body.device_name,
    warning_level: toIntOrNull(body.warning_level),
    critical_level: toIntOrNull(body.critical_level),
    region_id: toIntOrNull(body.region_id),
    lat: body.lat,
    //lat: body.lat ?? undefined,
    lng: body.lng,
    //lng: body.lng ?? undefined,
    operator_id: toIntOrNull(body.operator_id),
    registered: body.registered ?? undefined,
    label: body.label ?? undefined,
  };

  const result = await Device.updateDevice(id, fields);
  if (!result.affectedRows) return res.status(404).json({ message: "Device not found" });
  return res.json({ message: "Device updated" });
}

async function deleteDevice(req, res) {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ message: "Invalid id" });
  const result = await Device.deleteDevice(id);
  if (!result.affectedRows) return res.status(404).json({ message: "Device not found" });
  return res.json({ message: "Device deleted" });
}

module.exports = {
  initDevice,
  getAllDevices,
  getUnregisteredDevices,
  getRegisteredDevices,
  registerDevice,
  searchDevice,
  getDevice,
  updateDevice,
  deleteDevice,
};

