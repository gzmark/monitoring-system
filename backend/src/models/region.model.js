const { getPool } = require("../config/db");

async function createRegion({ name, description, lat, lng, radius }) {
  const pool = getPool();
  const [result] = await pool.execute(
    `INSERT INTO regions (name, description, lat, lng, radius)
     VALUES (?, ?, ?, ?, ?)`,
    [name, description || null, lat, lng, radius],
  );
  return result.insertId;
}

async function getRegionsWithDeviceCount() {
  const pool = getPool();
  const [rows] = await pool.execute(
    `SELECT
        r.id, r.name, r.description, r.lat, r.lng, r.radius, r.created_at,
        COUNT(d.region_id) AS devices
     FROM regions r
     LEFT JOIN devices d ON d.region_id = r.id
     GROUP BY r.id
     ORDER BY r.created_at DESC`,
  );
  return rows;
}

async function updateRegion(id, fields) {
  const pool = getPool();
  const sets = [];
  const vals = [];

  if (fields.name !== undefined) {
    sets.push("name = ?");
    vals.push(fields.name);
  }
  if (fields.description !== undefined) {
    sets.push("description = ?");
    vals.push(fields.description);
  }
  if (fields.lat !== undefined) {
    sets.push("lat = ?");
    vals.push(fields.lat);
  }
  if (fields.lng !== undefined) {
    sets.push("lng = ?");
    vals.push(fields.lng);
  }
  if (fields.radius !== undefined) {
    sets.push("radius = ?");
    vals.push(fields.radius);
  }

  if (sets.length === 0) return { affectedRows: 0 };
  vals.push(id);

  const [result] = await pool.execute(`UPDATE regions SET ${sets.join(", ")} WHERE id = ?`, vals);
  return { affectedRows: result.affectedRows };
}

async function deleteRegion(id) {
  const pool = getPool();
  const [result] = await pool.execute(`DELETE FROM regions WHERE id = ?`, [id]);
  return { affectedRows: result.affectedRows };
}

module.exports = { createRegion, getRegionsWithDeviceCount, updateRegion, deleteRegion };

