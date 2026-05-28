const express = require("express");
const Regions = require("../controllers/region.controller");
const { verifyToken, authorizeRoles } = require("../middleware/auth.middleware");

const router = express.Router();

router.use(verifyToken);

router.get("/", authorizeRoles("admin", "operator"), Regions.listRegions);
router.post("/", authorizeRoles("admin"), Regions.createRegion);
router.put("/:id", authorizeRoles("admin"), Regions.updateRegion);
router.delete("/:id", authorizeRoles("admin"), Regions.deleteRegion);

module.exports = router;

