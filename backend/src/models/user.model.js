const { getPool } = require("../config/db");

async function createUser({ name, email, passwordHash, role, profile_picture }) {
  const pool = getPool();
  const [result] = await pool.execute(
    `INSERT INTO users (name, email, password, role, profile_picture)
     VALUES (?, ?, ?, ?, ?)`,
    [name, email, passwordHash, role, profile_picture || null],
  );
  return result.insertId;
}

async function getUserByName(n) {
  const pool = getPool();
  const [rows] = await pool.execute(`SELECT * FROM users WHERE name = ? LIMIT 1`, [n]);
  return rows[0] || null;
}

async function findByEmail(e) {
  const pool = getPool();
  const [rows] = await pool.execute(`SELECT * FROM users WHERE email = ? LIMIT 1`, [e]);
  return rows[0] || null;
}

async function getUserById(id) {
  const pool = getPool();
  const [rows] = await pool.execute(
    `SELECT id, name, email, role, profile_picture, created_at, last_login
     FROM users WHERE id = ? LIMIT 1`,
     [id],
    );
  return rows[0] || null;
}

async function getUserAuthById(id) {
  const pool = getPool();
  const [rows] = await pool.execute(
    `SELECT id, name, email, role, password, profile_picture, created_at, last_login
     FROM users WHERE id = ? LIMIT 1`,
    [id],
  );
  return rows[0] || null;
}

async function getAllUsersExcept(currentUserId) {
  const pool = getPool();
  const [rows] = await pool.execute(
    `SELECT
    u.id, u.name, u.email, u.role, u.profile_picture, u.created_at, last_login,
        COUNT(d.operator_id) AS devices
     FROM users u
     LEFT JOIN devices d ON d.operator_id = u.id
     WHERE u.id != ?
     GROUP BY u.id
     ORDER BY u.created_at DESC`,
    [currentUserId],
  );
  return rows;
}

async function updateLogin(id) {
  // UPDATE LAST LOGIN
  const pool = getPool();
  await pool.execute(
    `UPDATE users
    SET last_login = NOW()
   WHERE id = ?`,
    [id],
  );
}

async function updatePicture(id, path) {
  const pool = getPool();
  
  const [result] = await pool.execute(
    `UPDATE users
       SET profile_picture = ?
       WHERE id = ?`,
    [path, id],
  );
  
  return { image: result.affectedRows } || null;
}

async function updateUser(id, fields) {
  const pool = getPool();
  const sets = [];
  const vals = [];
  
  if (fields.passwordHash !== undefined) {
    sets.push("password = ?");
    vals.push(fields.passwordHash);
  }
  if (fields.role !== undefined) {
    sets.push("role = ?");
    vals.push(fields.role);
  }
  if (fields.name !== undefined) {
    sets.push("name = ?");
    vals.push(fields.name);
  }
  if (fields.email !== undefined) {
    sets.push("email = ?");
    vals.push(fields.email);
  }
  if (fields.profile_picture !== undefined) {
    sets.push("profile_picture = ?");
    vals.push(fields.profile_picture);
  }

  if (sets.length === 0) return { affectedRows: 0 };
  vals.push(id);
  
  const [result] = await pool.execute(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`, vals);
  return { affectedRows: result.affectedRows };
}

async function deleteUser(id) {
  const pool = getPool();
  const [result] = await pool.execute(`DELETE FROM users WHERE id = ?`, [id]);
  return { affectedRows: result.affectedRows };
}

module.exports = {
  createUser,
  getUserByName,
  findByEmail,
  getUserById,
  getUserAuthById,
  getAllUsersExcept,
  updateLogin,
  updatePicture,
  updateUser,
  deleteUser,
};

