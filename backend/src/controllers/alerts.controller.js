const Alerts = require("../models/alerts.model");

async function createAlert(req, res) {
  const { device_id, level, type } = req.body || {};
  if (device_id === undefined || level === undefined || !type) {
    return res.status(400).json({ message: "Missing fields" });
  }
  if (!["warning", "critical"].includes(type)) {
    return res.status(400).json({ message: "Invalid type" });
  }

  const id = await Alerts.insertAlert({ device_id, level, type });
  return res.status(201).json({ message: "Alert created", id });
}

async function getAlerts(req, res) {
  const { from, to, region_id, operator_id } = req.query || {};
  const rows = await Alerts.getAlertsHistory({
    from: from ? String(from) : null,
    to: to ? String(to) : null,
    region_id: region_id !== undefined ? region_id : null,
    operator_id: operator_id !== undefined ? operator_id : null,
    user: req.user,
  });
  return res.json(rows);
}

module.exports = { createAlert, getAlerts };

