const bcrypt = require("bcryptjs");
const User = require("../models/user.model");

async function createUser(req, res) {
  const { name, email, password, role, profile_picture } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ message: "Missing fields" });

  try {
    const existingName = await User.getUserByName(name);
    if (existingName) {
      return res.status(409).json({ message: "Username already exists" });
    }
    const existingEmail = await User.findByEmail(email);
    if (existingEmail) {
      return res.status(409).json({ message: "Email already exists" });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user_id = await User.createUser({
      name,
      email,
      passwordHash,
      role: role || "operator",
      profile_picture: profile_picture || null,
    });
    return res.status(201).json({ message: "User created", user_id });
  } catch (e) {
    // if (String(e?.code) === "ER_DUP_ENTRY") {
    //   const errorMessage = e.message || "";
      
    //   if (errorMessage.includes("name")) {
    //     return res.status(409).json({ message: "Username already exists" });
    //   }
    //   if (errorMessage.includes("email")) {
    //     return res.status(409).json({ message: "Email already exists" });
    //   }
      
      console.error(e);
      return res.status(500).json({ message: "Server error" });
      //return res.status(409).json({ message: "Duplicate entry detected" });
    // }
    // throw e;
  }
}

async function listUsers(req, res) {
  const rows = await User.getAllUsersExcept(req.user.id);
  return res.json(rows);
}

async function updateUser(req, res) {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ message: "Invalid id" });

  const { password, role, profile_picture, name, email } = req.body || {};
  const fields = {};
  if (password) fields.passwordHash = await bcrypt.hash(password, 10);
  if (role) fields.role = role;
  if (name !== undefined) fields.name = name;
  if (email !== undefined) fields.email = email;
  if (profile_picture !== undefined) fields.profile_picture = profile_picture;

  try {
    const result = await User.updateUser(id, fields);
    if (!result.affectedRows) return res.status(404).json({ message: "User not found" });
    return res.json({ message: "User updated" });
  } catch (e) {
    if (String(e?.code) === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Email already exists" });
    }
    throw e;
  }
}

async function deleteUser(req, res) {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ message: "Invalid id" });
  const result = await User.deleteUser(id);
  if (!result.affectedRows) return res.status(404).json({ message: "User not found" });
  return res.json({ message: "User deleted" });
}

async function getProfile(req, res) {
  const user = await User.getUserById(req.user.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  return res.json(user);
}

async function updateProfile(req, res) {
  const { name, email } = req.body || {};
  if (name === undefined && email === undefined) {
    return res.status(400).json({ message: "No fields to update" });
  }

  try {
    const result = await User.updateUser(req.user.id, { name, email });
    if (!result.affectedRows) return res.status(404).json({ message: "User not found" });
    const user = await User.getUserById(req.user.id);
    return res.json({ message: "Profile updated", user });
  } catch (e) {
    if (String(e?.code) === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Email already exists" });
    }
    throw e;
  }
}

async function updateProfilePicture(req, res) {
  if (!req.file) {
    return res.status(400).json({
      message: "No image uploaded",
    });
  }

  //const imagePath = `/uploads/${req.file.filename}`;
  const imagePath = req.file.path;

  console.log(imagePath);

  await User.updatePicture(req.user.id, imagePath);

  return res.json({
    success: true,
    profile_picture: imagePath,
  });
}

async function changePassword(req, res) {
  const { oldPassword, newPassword } = req.body || {};
  if (!oldPassword || !newPassword) {
    return res.status(400).json({ message: "Missing fields" });
  }
  if (String(newPassword).length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters" });
  }

  const user = await User.getUserAuthById(req.user.id);
  if (!user) return res.status(404).json({ message: "User not found" });

  const ok = await bcrypt.compare(oldPassword, user.password);
  if (!ok) return res.status(401).json({ message: "Current password is incorrect" });

  const passwordHash = await bcrypt.hash(newPassword, 10);
  const result = await User.updateUser(req.user.id, { passwordHash });
  if (!result.affectedRows) return res.status(404).json({ message: "User not found" });
  return res.json({ message: "Password updated" });
}

function generatePassword(length = 10) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  let out = "";
  for (let i = 0; i < length; i += 1) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}

async function resetPassword(req, res) {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ message: "Invalid id" });

  const temporaryPassword = generatePassword(10);
  const passwordHash = await bcrypt.hash(temporaryPassword, 10);
  const result = await User.updateUser(id, { passwordHash });
  if (!result.affectedRows) return res.status(404).json({ message: "User not found" });

  return res.json({
    message: "Password reset",
    temporaryPassword,
  });
}

module.exports = {
  createUser,
  listUsers,
  updateUser,
  deleteUser,
  getProfile,
  updateProfile,
  updateProfilePicture,
  changePassword,
  resetPassword,
};

