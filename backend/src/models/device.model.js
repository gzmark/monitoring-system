const { getPool } = require("../config/db");

async function insertIfNotExists(device_uid, label, lat, lng) {
  const pool = getPool();
  await pool.execute(
    `INSERT INTO devices (device_uid, label, lat, lng, registered, last_seen)
     VALUES (?, ?, ?, ?, false, NOW())
     ON DUPLICATE KEY UPDATE
     lat = COALESCE(VALUES(lat), lat),
     lng = COALESCE(VALUES(lng), lng),
     device_uid = device_uid`,
    [device_uid, label, lat, lng],
  );
}

async function getUnregistered() {
  const pool = getPool();
  const [rows] = await pool.execute(
    `SELECT device_uid, label, warning_level, critical_level
     FROM devices
     WHERE registered = false
     ORDER BY created_at DESC`,
  );
  return rows;
}

async function getRegisteredWithRelations({ user }) {
  const pool = getPool();
  const where = [`d.registered = true`];
  const params = [];

  if (user?.role === "operator") {
    where.push(`d.operator_id = ?`);
    params.push(user.id);
  }

  const [rows] = await pool.execute(
    `SELECT
        d.id,
        d.device_uid,
        COALESCE(d.device_name, d.label) AS name,
        d.warning_level,
        d.critical_level,
        d.region_id,
        r.name AS region,
        d.operator_id,
        u.name AS operator,
        d.lat,
        d.lng,
        d.last_seen,
        d.created_at
     FROM devices d
     LEFT JOIN regions r ON r.id = d.region_id
     LEFT JOIN users u ON u.id = d.operator_id
     WHERE ${where.join(" AND ")}
     ORDER BY d.created_at DESC`,
    params,
  );
  return rows;
}

async function getAllDevices() {
  const pool = getPool();
  const [rows] = await pool.execute(`SELECT * FROM devices`);
  return rows;
}

async function findByUID(device_uid) {
  const pool = getPool();
  const [rows] = await pool.execute(`SELECT * FROM devices WHERE device_uid = ? LIMIT 1`, [
    device_uid,
  ]);
  return rows[0] || null;
}

async function findByExactUID(device_uid) {
  const pool = getPool();
  const [rows] = await pool.execute(`SELECT * FROM devices WHERE BINARY device_uid = ? LIMIT 1;`, [
    device_uid,
  ]);
  return rows[0] || null;
}

async function registerByUID(device_uid) {
  const pool = getPool();
  const [result] = await pool.execute(
    `UPDATE devices
     SET registered = true
     WHERE device_uid = ? AND registered = false`,
    [device_uid],
  );
  return { affectedRows: result.affectedRows };
}

async function updateDevice(id, fields) {
  const pool = getPool();
  const sets = [];
  const vals = [];

  const map = [
    ["device_name", "device_name"],
    ["warning_level", "warning_level"],
    ["critical_level", "critical_level"],
    ["region_id", "region_id"],
    ["lat", "lat"],
    ["lng", "lng"],
    ["operator_id", "operator_id"],
    ["registered", "registered"],
    ["label", "label"],
  ];

  for (const [k, col] of map) {
    if (fields[k] !== undefined) {
      sets.push(`${col} = ?`);
      vals.push(fields[k]);
    }
  }

  if (sets.length === 0) return { affectedRows: 0 };
  vals.push(id);

  const [result] = await pool.execute(`UPDATE devices SET ${sets.join(", ")} WHERE id = ?`, vals);
  return { affectedRows: result.affectedRows };
}

async function deleteDevice(id) {
  const pool = getPool();
  const [result] = await pool.execute(`DELETE FROM devices WHERE id = ?`, [id]);
  return { affectedRows: result.affectedRows };
}

async function setLastSeenByUID(device_uid, lastSeenDate = null) {
  const pool = getPool();
  if (lastSeenDate) {
    await pool.execute(`UPDATE devices SET last_seen = ? WHERE device_uid = ?`, [
      lastSeenDate,
      device_uid,
    ]);
    return;
  }
  await pool.execute(`UPDATE devices SET last_seen = NOW() WHERE device_uid = ?`, [device_uid]);
}

module.exports = {
  insertIfNotExists,
  getAllDevices,
  getUnregistered,
  getRegisteredWithRelations,
  findByUID,
  findByExactUID,
  registerByUID,
  updateDevice,
  deleteDevice,
  setLastSeenByUID,
};

