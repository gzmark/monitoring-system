const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

async function login(req, res) {
  const { name, password } = req.body || {};
  if (!name || !password) return res.status(400).json({ message: "Missing email/password" });

  const user = await User.getUserByName(name);
  if (!user) return res.status(401).json({ message: "Invalid username" });

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(401).json({ message: "Invalid password" });

  await User.updateLogin(user.id)

  const token = signToken(user);
  return res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, profile_picture: user.profile_picture },
  });
}

module.exports = { login };

