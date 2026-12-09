
import { ErrorRequestHandler } from "express";
import multer from "multer";

export const errorHandler: ErrorRequestHandler = (
    error,
    _req,
    res,
    _next
) => {
    console.error("Error en Cerafina API:", error);

    if (error instanceof multer.MulterError) {
        const mensaje =
            error.code === "LIMIT_FILE_SIZE"
                ? "La imagen supera el límite permitido de 8 MB."
                : error.code === "LIMIT_FILE_COUNT"
                    ? "No puedes subir más de 10 imágenes por solicitud."
                    : "Error al recibir las imágenes.";

        res.status(400).json({
            success: false,
            message: mensaje
        });
        return;
    }

    if (
        error instanceof Error &&
        error.message.startsWith("Formato no permitido")
    ) {
        res.status(400).json({
            success: false,
            message: error.message
        });
        return;
    }

    res.status(500).json({
        success: false,
        message: "Error interno del servidor"
    });
};
