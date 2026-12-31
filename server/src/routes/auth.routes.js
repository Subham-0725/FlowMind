import { Router } from "express";
import { noStore } from "../middleware/cacheControl.middleware.js";
import { requireAuthentication } from "../middleware/auth.middleware.js";
import { getMe } from "../controllers/auth.controller.js";

const router = Router();

router.use(noStore);
router.get("/me", requireAuthentication, getMe);

export default router;
