import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "path";
import { env } from "./config/env.js";
import { pool, testDatabaseConnection } from "./config/database.js";
import { requireAdminForWrites } from "./middlewares/adminAuth.middleware";

import healthRoutes from "./routes/health.routes.js";
import adminAuthRoutes from "./routes/adminAuth.routes";
import { errorHandler } from "./middlewares/error.middleware.js";
import { ensureUploadDirectory } from "./config/upload";
//RUTAS CERA
import categoriaRoutes from "./routes/categoria.routes";
import productoRoutes from "./routes/producto.routes";
import varianteRoutes from "./routes/variante.routes";
import ImagenProductoRoutes from "./routes/imagenProducto.routes";
const app = express();

// =====================================
// MIDDLEWARES
// =====================================

app.use(helmet());

app.use(
    cors({
        origin: env.frontendUrl,
        credentials: true,
    })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// =====================================
// RUTA PRINCIPAL
// =====================================

app.get("/", (_req, res) => {
    res.json({
        success: true,
        message: "Bienvenido a la API de Cerafina",
        version: "1.0.0",
    });
});

// =====================================
// RUTAS API
// =====================================
app.use("/api/health", healthRoutes);
app.use("/api/auth", adminAuthRoutes);
app.use("/api/categorias", requireAdminForWrites, categoriaRoutes);
app.use("/api/productos", requireAdminForWrites, productoRoutes);
app.use("/api/variantes", requireAdminForWrites, varianteRoutes);
app.use(
    "/api/productos/:productoId/imagenes",
    requireAdminForWrites,
    ImagenProductoRoutes
);
app.use(
    "/uploads",
    (_req, res, next) => {
        res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
        next();
    },
    express.static(path.resolve(process.cwd(), "uploads"))
);

// =====================================
// RUTAS NO ENCONTRADAS
// =====================================

app.use((_req, res) => {
    res.status(404).json({
        success: false,
        message: "La ruta no existe",
    });
});

// =====================================
// MANEJO GLOBAL DE ERRORES
// =====================================

app.use(errorHandler);

// =====================================
// INICIAR SERVIDOR
// =====================================

const startServer = async () => {
    try {
        ensureUploadDirectory();
        await testDatabaseConnection();

        app.listen(env.port, () => {
            console.log("=================================");
            console.log(" CERAFINA API INICIADA ");
            console.log(` Escuchando en puerto: ${env.port}`);
            console.log("=================================");
        });
    } catch (error) {
        console.error("No fue posible iniciar Cerafina API.");
        console.error("Error de conexión con MySQL:", error);

        await pool.end();
        process.exit(1);
    }
};

void startServer();