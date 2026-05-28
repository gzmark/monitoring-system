const express = require("express");
const Devices = require("../controllers/device.controller");
const { verifyToken, authorizeRoles } = require("../middleware/auth.middleware");

const router = express.Router();

// ESP32 init (no JWT)
router.post("/init", Devices.initDevice);
router.get("/all", Devices.getAllDevices);

//LEGACY
router.get("/check/:device_uid", Devices.getDevice);

router.use(verifyToken);

router.get("/unregistered", authorizeRoles("admin", "operator"), Devices.getUnregisteredDevices);
router.get("/registered", authorizeRoles("admin", "operator"), Devices.getRegisteredDevices);
router.put("/register/:device_uid", authorizeRoles("admin"), Devices.registerDevice);
router.get("/search/:device_uid", authorizeRoles("admin", "operator"), Devices.searchDevice);

router.put("/:id", authorizeRoles("admin"), Devices.updateDevice);
router.delete("/:id", authorizeRoles("admin"), Devices.deleteDevice);

module.exports = router;

