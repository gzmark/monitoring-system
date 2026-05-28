const express = require("express");
const Readings = require("../controllers/readings.controller");
const { verifyToken, authorizeRoles } = require("../middleware/auth.middleware");

const router = express.Router();

router.use(verifyToken);

router.get("/", authorizeRoles("admin", "operator"), Readings.getReadings);
router.get("/stats", authorizeRoles("admin", "operator"), Readings.getStats);

// Optional: allow storing readings manually (admin/operator)
router.post("/", authorizeRoles("admin", "operator"), Readings.createReading);

module.exports = router;

