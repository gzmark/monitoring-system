const Region = require("../models/region.model");

async function createRegion(req, res) {
  const { name, description, lat, lng, radius } = req.body || {};
  if (!name || lat === undefined || lng === undefined || radius === undefined) {
    return res.status(400).json({ message: "Missing fields" });
  }
  const id = await Region.createRegion({
    name,
    description,
    lat: lat !== undefined ? Number(lat) : null,
    lng: lng !== undefined ? Number(lng) : null,
    radius: radius !== undefined ? Number(radius) : null,
  });
  return res.status(201).json({ message: "Region created", id });
}

async function listRegions(req, res) {
  const rows = await Region.getRegionsWithDeviceCount();
  return res.json(rows);
}

async function updateRegion(req, res) {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ message: "Invalid id" });

  const { name, description, lat, lng, radius } = req.body || {};
  const result = await Region.updateRegion(id, {
    name,
    description,
    lat: lat !== undefined ? Number(lat) : undefined,
    lng: lng !== undefined ? Number(lng) : undefined,
    radius: radius !== undefined ? Number(radius) : undefined,
  });
  if (!result.affectedRows) return res.status(404).json({ message: "Region not found" });
  return res.json({ message: "Region updated" });
}

async function deleteRegion(req, res) {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ message: "Invalid id" });
  const result = await Region.deleteRegion(id);
  if (!result.affectedRows) return res.status(404).json({ message: "Region not found" });
  return res.json({ message: "Region deleted" });
}

module.exports = { createRegion, listRegions, updateRegion, deleteRegion };

