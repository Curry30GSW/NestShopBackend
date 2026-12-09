import type { NextFunction, Request, Response } from "express";
import { hasValidAdminSession, isAdminConfigured } from "../services/adminSession";

const readOnlyMethods = new Set(["GET", "HEAD", "OPTIONS"]);

export const requireAdminForWrites = (
    req: Request,
    res: Response,
    next: NextFunction
): void => {
    if (readOnlyMethods.has(req.method)) {
        next();
        return;
    }

    if (!isAdminConfigured()) {
        res.status(503).json({
            success: false,
            message: "El acceso de administrador no está configurado en el backend.",
        });
        return;
    }

    if (!hasValidAdminSession(req)) {
        res.status(401).json({
            success: false,
            message: "Inicia sesión como administrador para continuar.",
        });
        return;
    }

    next();
};
