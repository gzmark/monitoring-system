const express = require("express");
const Alerts = require("../controllers/alerts.controller");
const { verifyToken, authorizeRoles } = require("../middleware/auth.middleware");

const router = express.Router();

router.use(verifyToken);

router.get("/", authorizeRoles("admin", "operator"), Alerts.getAlerts);
router.post("/", authorizeRoles("admin", "operator"), Alerts.createAlert);

module.exports = router;

