
import { Request, Response, NextFunction } from "express";
import CategoriaModel, {
    CategoriaInput
} from "../models/categoria.model";

class CategoriaController {

    // =====================================
    // LISTAR CATEGORÍAS
    // =====================================

    async listar(
        _req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const categorias = await CategoriaModel.listar();

            res.status(200).json({
                success: true,
                message: "Categorías consultadas correctamente",
                data: categorias
            });

        } catch (error) {
            next(error);
        }
    }

    // =====================================
    // CONSULTAR CATEGORÍA POR ID
    // =====================================

    async obtenerPorId(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                res.status(400).json({
                    success: false,
                    message: "El identificador de la categoría no es válido"
                });
                return;
            }

            const categoria = await CategoriaModel.obtenerPorId(id);

            if (!categoria) {
                res.status(404).json({
                    success: false,
                    message: "La categoría no existe"
                });
                return;
            }

            res.status(200).json({
                success: true,
                message: "Categoría consultada correctamente",
                data: categoria
            });

        } catch (error) {
            next(error);
        }
    }

    // =====================================
    // CREAR CATEGORÍA
    // =====================================

    async crear(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const {
                nombre,
                slug,
                descripcion,
                imagen,
                estado
            } = req.body;

            if (
                typeof nombre !== "string" ||
                !nombre.trim() ||
                typeof slug !== "string" ||
                !slug.trim()
            ) {
                res.status(400).json({
                    success: false,
                    message: "El nombre y el slug son obligatorios"
                });
                return;
            }

            if (
                estado !== undefined &&
                !["ACTIVA", "INACTIVA"].includes(estado)
            ) {
                res.status(400).json({
                    success: false,
                    message: "El estado debe ser ACTIVA o INACTIVA"
                });
                return;
            }

            const nombreLimpio = nombre.trim();
            const slugLimpio = slug.trim().toLowerCase();

            if (nombreLimpio.length > 150 || slugLimpio.length > 180) {
                res.status(400).json({
                    success: false,
                    message: "El nombre o slug supera la longitud permitida"
                });
                return;
            }

            const existeNombre = await CategoriaModel.existeNombre(
                nombreLimpio
            );

            if (existeNombre) {
                res.status(409).json({
                    success: false,
                    message: "Ya existe una categoría con ese nombre"
                });
                return;
            }

            const existeSlug = await CategoriaModel.existeSlug(
                slugLimpio
            );

            if (existeSlug) {
                res.status(409).json({
                    success: false,
                    message: "Ya existe una categoría con ese slug"
                });
                return;
            }

            const datos: CategoriaInput = {
                nombre: nombreLimpio,
                slug: slugLimpio,
                descripcion: descripcion ?? null,
                imagen: imagen ?? null,
                estado: estado ?? "ACTIVA"
            };

            const id = await CategoriaModel.crear(datos);

            const categoria = await CategoriaModel.obtenerPorId(id);

            res.status(201).json({
                success: true,
                message: "Categoría creada correctamente",
                data: categoria
            });

        } catch (error) {
            next(error);
        }
    }

    // =====================================
    // ACTUALIZAR CATEGORÍA
    // =====================================

    async actualizar(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                res.status(400).json({
                    success: false,
                    message: "El identificador no es válido"
                });
                return;
            }

            const categoriaExistente =
                await CategoriaModel.obtenerPorId(id);

            if (!categoriaExistente) {
                res.status(404).json({
                    success: false,
                    message: "La categoría no existe"
                });
                return;
            }

            const {
                nombre,
                slug,
                descripcion,
                imagen,
                estado
            } = req.body;

            if (
                typeof nombre !== "string" ||
                !nombre.trim() ||
                typeof slug !== "string" ||
                !slug.trim()
            ) {
                res.status(400).json({
                    success: false,
                    message: "El nombre y el slug son obligatorios"
                });
                return;
            }

            if (
                estado !== undefined &&
                !["ACTIVA", "INACTIVA"].includes(estado)
            ) {
                res.status(400).json({
                    success: false,
                    message: "El estado debe ser ACTIVA o INACTIVA"
                });
                return;
            }

            const nombreLimpio = nombre.trim();
            const slugLimpio = slug.trim().toLowerCase();

            if (nombreLimpio.length > 150 || slugLimpio.length > 180) {
                res.status(400).json({
                    success: false,
                    message: "El nombre o slug supera la longitud permitida"
                });
                return;
            }

            if (
                await CategoriaModel.existeNombre(nombreLimpio, id)
            ) {
                res.status(409).json({
                    success: false,
                    message: "Ya existe otra categoría con ese nombre"
                });
                return;
            }

            if (
                await CategoriaModel.existeSlug(slugLimpio, id)
            ) {
                res.status(409).json({
                    success: false,
                    message: "Ya existe otra categoría con ese slug"
                });
                return;
            }

            const datos: CategoriaInput = {
                nombre: nombreLimpio,
                slug: slugLimpio,
                descripcion: descripcion ?? null,
                imagen: imagen ?? null,
                estado: estado ?? categoriaExistente.estado
            };

            await CategoriaModel.actualizar(id, datos);

            const categoriaActualizada =
                await CategoriaModel.obtenerPorId(id);

            res.status(200).json({
                success: true,
                message: "Categoría actualizada correctamente",
                data: categoriaActualizada
            });

        } catch (error) {
            next(error);
        }
    }

    // =====================================
    // ELIMINAR CATEGORÍA
    // =====================================

    async eliminar(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                res.status(400).json({
                    success: false,
                    message: "El identificador no es válido"
                });
                return;
            }

            const categoria = await CategoriaModel.obtenerPorId(id);

            if (!categoria) {
                res.status(404).json({
                    success: false,
                    message: "La categoría no existe"
                });
                return;
            }

            await CategoriaModel.eliminar(id);

            res.status(200).json({
                success: true,
                message: "Categoría eliminada correctamente"
            });

        } catch (error) {
            next(error);
        }
    }
}

export default new CategoriaController();
