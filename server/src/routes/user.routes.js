import { Router } from "express";
import { noStore } from "../middleware/cacheControl.middleware.js";
import { requireAuthentication } from "../middleware/auth.middleware.js";
import {
  ensureAppUser,
  requireActiveUser,
} from "../middleware/user.middleware.js";
import { validateUpdatePreferences } from "../validators/user.validator.js";
import {
  getMyProfile,
  updateMyPreferences,
} from "../controllers/user.controller.js";

const router = Router();

// Applied before auth/validation so 200, 400, 401, 403, and 500 responses all
// carry Cache-Control: no-store without disabling Express ETags globally.
router.use(noStore);

// Middleware order:
// clerkMiddleware (mounted on /api/v1)
//   → noStore
//   → requireAuthentication
//   → ensureAppUser
//   → requireActiveUser
//   → (optional request validation)
//   → controller
router.get(
  "/me",
  requireAuthentication,
  ensureAppUser,
  requireActiveUser,
  getMyProfile
);

router.patch(
  "/me/preferences",
  requireAuthentication,
  ensureAppUser,
  requireActiveUser,
  validateUpdatePreferences,
  updateMyPreferences
);

export default router;
