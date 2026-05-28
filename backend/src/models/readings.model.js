const { getPool } = require("../config/db");

async function insertReading({ device_id, level, raw }) {
  const pool = getPool();
  const [result] = await pool.execute(
    `INSERT INTO readings (device_id, level, raw)
     VALUES (?, ?, ?)`,
    [device_id, level, raw ?? null],
  );
  return result.insertId;
}

async function getReadingsByDeviceAndDateRange({ device_id, from, to, user }) {
  const pool = getPool();

  const params = [];
  const where = [`r.device_id = ?`];
  params.push(device_id);

  if (from) {
    where.push(`r.created_at >= ?`);
    params.push(from);
  }
  if (to) {
    where.push(`r.created_at <= ?`);
    params.push(to);
  }

  if (user?.role === "operator") {
    where.push(`d.operator_id = ?`);
    params.push(user.id);
  }

  const [rows] = await pool.execute(
    `SELECT r.level, r.created_at
     FROM readings r
     JOIN devices d ON d.id = r.device_id
     WHERE ${where.join(" AND ")}
     ORDER BY r.created_at ASC`,
    params,
  );
  return rows;
}

async function getStats({ device_id, from, to, user }) {
  const pool = getPool();

  const params = [];
  const where = [`r.device_id = ?`];
  params.push(device_id);

  if (from) {
    where.push(`r.created_at >= ?`);
    params.push(from);
  }
  if (to) {
    where.push(`r.created_at <= ?`);
    params.push(to);
  }

  if (user?.role === "operator") {
    where.push(`d.operator_id = ?`);
    params.push(user.id);
  }

  const latestParams = [device_id];
  if (from) latestParams.push(from);
  if (to) latestParams.push(to);
  if (user?.role === "operator") latestParams.push(user.id);

  const [rows] = await pool.execute(
    `SELECT
        (SELECT r2.level
         FROM readings r2
         JOIN devices d2 ON d2.id = r2.device_id
         WHERE r2.device_id = ?
           ${from ? "AND r2.created_at >= ?" : ""}
           ${to ? "AND r2.created_at <= ?" : ""}
           ${user?.role === "operator" ? "AND d2.operator_id = ?" : ""}
         ORDER BY r2.created_at DESC
         LIMIT 1) AS latest,
        AVG(r.level) AS average,
        MAX(r.level) AS maximum,
        MIN(r.level) AS minimum
     FROM readings r
     JOIN devices d ON d.id = r.device_id
     WHERE ${where.join(" AND ")}`,
    [...latestParams, ...params],
  );
  return rows[0] || { latest: null, average: null, maximum: null, minimum: null };
}

module.exports = { insertReading, getReadingsByDeviceAndDateRange, getStats };

