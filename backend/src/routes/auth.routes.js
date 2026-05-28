const express = require("express");
const Auth = require("../controllers/auth.controller");

const router = express.Router();

router.post("/login", Auth.login);

module.exports = router;

