
import { Router } from "express";
import VarianteController from "../controllers/variante.controller";

const router = Router({ mergeParams: true });

router.get("/", VarianteController.listarPorProducto);
router.post("/", VarianteController.crear);

router.get("/:id", VarianteController.obtenerPorId);
router.put("/:id", VarianteController.actualizar);
router.delete("/:id", VarianteController.eliminar);

export default router;
