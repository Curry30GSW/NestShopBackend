import { Router } from "express";
import AdminAuthController from "../controllers/adminAuth.controller";

const router = Router();

router.get("/session", AdminAuthController.session);
router.post("/login", AdminAuthController.login);
router.post("/logout", AdminAuthController.logout);

export default router;
