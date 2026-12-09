import type { Request, Response } from "express";
import {
    clearAdminSession,
    isAdminConfigured,
    setAdminSession,
    verifyAdminCredentials,
    hasValidAdminSession,
} from "../services/adminSession";

class AdminAuthController {
    session = (req: Request, res: Response): void => {
        res.status(200).json({
            success: true,
            configured: isAdminConfigured(),
            authenticated: hasValidAdminSession(req),
        });
    };

    login = (req: Request, res: Response): void => {
        if (!isAdminConfigured()) {
            res.status(503).json({
                success: false,
                message:
                    "Configura ADMIN_USERNAME, ADMIN_PASSWORD y ADMIN_SESSION_SECRET en el backend.",
            });
            return;
        }

        if (!verifyAdminCredentials(req.body?.username, req.body?.password)) {
            res.status(401).json({
                success: false,
                message: "Usuario o contraseña incorrectos.",
            });
            return;
        }

        setAdminSession(res);
        res.status(200).json({
            success: true,
            message: "Sesión iniciada.",
        });
    };

    logout = (_req: Request, res: Response): void => {
        clearAdminSession(res);
        res.status(200).json({
            success: true,
            message: "Sesión cerrada.",
        });
    };
}

export default new AdminAuthController();
