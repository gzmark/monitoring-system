const express = require("express");
const Users = require("../controllers/user.controller");
const { verifyToken, authorizeRoles } = require("../middleware/auth.middleware");
const upload = require('../middleware/upload');
const { validateEmail } = require("../middleware/emailValidator");

const router = express.Router();

router.use(verifyToken);

router.get("/profile", Users.getProfile);
router.put("/profile", validateEmail, Users.updateProfile);
router.put("/profile-picture", upload.single("image"), Users.updateProfilePicture);
router.put("/profile/password", Users.changePassword);

router.get("/", authorizeRoles("admin", "operator"), Users.listUsers);
router.post("/", authorizeRoles("admin"), validateEmail, Users.createUser);
router.put("/:id", authorizeRoles("admin"), validateEmail, Users.updateUser);
router.post("/:id/reset-password", authorizeRoles("admin"), Users.resetPassword);
router.delete("/:id", authorizeRoles("admin"), Users.deleteUser);

module.exports = router;

