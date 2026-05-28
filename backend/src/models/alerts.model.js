const { getPool } = require("../config/db");

async function insertAlert({ device_id, level, type }) {
  const pool = getPool();
  const [result] = await pool.execute(
    `INSERT INTO alerts (device_id, level, type)
     VALUES (?, ?, ?)`,
    [device_id, level, type],
  );
  return result.insertId;
}

async function getAlertsHistory({ from, to, region_id, operator_id, user }) {
  const pool = getPool();

  const where = [];
  const params = [];

  if (from) {
    where.push(`a.created_at >= ?`);
    params.push(from);
  }
  if (to) {
    where.push(`a.created_at <= ?`);
    params.push(to);
  }
  if (region_id !== undefined && region_id !== null && region_id !== "") {
    if (String(region_id) === "no_region") {
      where.push(`d.region_id IS NULL`);
    } else {
      where.push(`d.region_id = ?`);
      params.push(region_id);
    }
  }

  const canFilterOperator = user?.role === "admin";
  if (canFilterOperator && operator_id !== undefined && operator_id !== null && operator_id !== "") {
    if (String(operator_id) === "no_user") {
      where.push(`d.operator_id IS NULL`);
    } else {
      where.push(`d.operator_id = ?`);
      params.push(operator_id);
    }
  }

  if (user?.role === "operator") {
    where.push(`d.operator_id = ?`);
    params.push(user.id);
  }

  const sqlWhere = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [rows] = await pool.execute(
    `SELECT
        a.id,
        a.device_id,
        d.device_uid,
        COALESCE(d.device_name, d.label) AS device,
        a.level,
        a.type,
        r.name AS region,
        u.name AS operator,
        a.created_at
     FROM alerts a
     JOIN devices d ON d.id = a.device_id
     LEFT JOIN regions r ON r.id = d.region_id
     LEFT JOIN users u ON u.id = d.operator_id
     ${sqlWhere}
     ORDER BY a.created_at DESC`,
    params,
  );

  return rows;
}

module.exports = { insertAlert, getAlertsHistory };

