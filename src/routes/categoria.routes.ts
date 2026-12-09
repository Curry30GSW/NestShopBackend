
import { Router } from "express";
import CategoriaController from "../controllers/categoria.controller";

const router = Router();

// GET: listar todas las categorías
router.get("/", CategoriaController.listar);

// GET: consultar una categoría por ID
router.get("/:id", CategoriaController.obtenerPorId);

// POST: crear una categoría
router.post("/", CategoriaController.crear);

// PUT: actualizar una categoría
router.put("/:id", CategoriaController.actualizar);

// DELETE: eliminar una categoría
router.delete("/:id", CategoriaController.eliminar);

export default router;
