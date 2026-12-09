
import { Router } from "express";
import ImagenProductoController from "../controllers/imagenProducto.controller";
import { uploadImagenes } from "../middlewares/upload.middleware";

const router = Router({ mergeParams: true });

router.get("/", ImagenProductoController.listar);
router.post("/", uploadImagenes, ImagenProductoController.subir);

router.patch("/:id/principal", ImagenProductoController.marcarPrincipal);
router.patch("/:id/orden", ImagenProductoController.actualizarOrden);
router.delete("/:id", ImagenProductoController.eliminar);

export default router;
