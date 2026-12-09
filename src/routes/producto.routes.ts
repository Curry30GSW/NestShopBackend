
import { Router } from "express";
import ProductoController from "../controllers/producto.controller";
import VarianteRoutes from "./variante.routes";

const router = Router();

router.use("/:productoId/variantes", VarianteRoutes);

router.get("/", ProductoController.listar);
router.get("/slug/:slug", ProductoController.obtenerPorSlug);
router.get("/:id", ProductoController.obtenerPorId);

router.post("/", ProductoController.crear);
router.put("/:id", ProductoController.actualizar);
router.delete("/:id", ProductoController.eliminar);

export default router;
