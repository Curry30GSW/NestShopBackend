
import { Request, Response, NextFunction } from "express";
import sharp from "sharp";
import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

import ImagenProductoModel from "../models/imagenProducto.model";
import { UPLOAD_DIR } from "../config/upload";

const obtenerId = (valor: string | string[]): number =>
    Number(Array.isArray(valor) ? valor[0] : valor);

const obtenerArchivos = (req: Request): Express.Multer.File[] => {
    return Array.isArray(req.files) ? req.files as Express.Multer.File[] : [];
};

class ImagenProductoController {

    listar = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const productoId = obtenerId(req.params.productoId);

            if (!Number.isInteger(productoId) || productoId <= 0) {
                res.status(400).json({
                    success: false,
                    message: "El ID del producto no es válido."
                });
                return;
            }

            const existe = await ImagenProductoModel.existeProducto(productoId);

            if (!existe) {
                res.status(404).json({
                    success: false,
                    message: "El producto no existe."
                });
                return;
            }

            const imagenes = await ImagenProductoModel.listarPorProducto(productoId);

            res.status(200).json({
                success: true,
                total: imagenes.length,
                imagenes
            });

        } catch (error) {
            next(error);
        }
    };

    subir = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        const archivos = obtenerArchivos(req);
        const archivosGuardados: string[] = [];

        try {
            const productoId = obtenerId(req.params.productoId);

            if (!Number.isInteger(productoId) || productoId <= 0) {
                res.status(400).json({
                    success: false,
                    message: "El ID del producto no es válido."
                });
                return;
            }

            if (!archivos.length) {
                res.status(400).json({
                    success: false,
                    message: "Debes seleccionar al menos una imagen."
                });
                return;
            }

            const existe = await ImagenProductoModel.existeProducto(productoId);

            if (!existe) {
                res.status(404).json({
                    success: false,
                    message: "El producto no existe."
                });
                return;
            }

            const varianteId = req.body.variante_id
                ? Number(req.body.variante_id)
                : null;

            if (
                varianteId !== null &&
                (!Number.isInteger(varianteId) ||
                    varianteId <= 0 ||
                    !(await ImagenProductoModel.variantePerteneceProducto(
                        varianteId,
                        productoId
                    )))
            ) {
                res.status(400).json({
                    success: false,
                    message: "La variante no existe o no pertenece al producto."
                });
                return;
            }

            const imagenesExistentes =
                await ImagenProductoModel.listarPorProducto(productoId);

            let orden = await ImagenProductoModel.siguienteOrden(productoId);

            const establecerPrincipal =
                req.body.es_principal === "true" ||
                imagenesExistentes.length === 0;

            const directorio = path.join(UPLOAD_DIR, String(productoId));

            await fs.mkdir(directorio, { recursive: true });

            const imagenesCreadas = [];

            for (let i = 0; i < archivos.length; i++) {
                const archivo = archivos[i];
                const nombreArchivo = `${randomUUID()}.webp`;
                const rutaArchivo = path.join(directorio, nombreArchivo);

                await sharp(archivo.buffer)
                    .rotate()
                    .resize({
                        width: 1600,
                        height: 1600,
                        fit: "inside",
                        withoutEnlargement: true
                    })
                    .webp({ quality: 82 })
                    .toFile(rutaArchivo);

                archivosGuardados.push(rutaArchivo);

                const url = `/uploads/productos/${productoId}/${nombreArchivo}`;

                const esPrincipal = establecerPrincipal && i === 0;

                const id = await ImagenProductoModel.crear({
                    producto_id: productoId,
                    variante_id: varianteId,
                    url,
                    texto_alternativo:
                        req.body.texto_alternativo || null,
                    orden: orden++,
                    es_principal: esPrincipal
                });

                imagenesCreadas.push(
                    await ImagenProductoModel.obtenerPorId(id)
                );
            }

            res.status(201).json({
                success: true,
                message: "Imágenes subidas correctamente.",
                total: imagenesCreadas.length,
                imagenes: imagenesCreadas
            });

        } catch (error) {
            await Promise.all(
                archivosGuardados.map(ruta =>
                    fs.unlink(ruta).catch(() => undefined)
                )
            );

            next(error);
        }
    };

    marcarPrincipal = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const id = obtenerId(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                res.status(400).json({
                    success: false,
                    message: "El ID de la imagen no es válido."
                });
                return;
            }

            const existe = await ImagenProductoModel.marcarPrincipal(id);

            if (!existe) {
                res.status(404).json({
                    success: false,
                    message: "La imagen no existe."
                });
                return;
            }

            res.status(200).json({
                success: true,
                message: "Imagen principal actualizada correctamente."
            });

        } catch (error) {
            next(error);
        }
    };

    actualizarOrden = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const id = obtenerId(req.params.id);
            const orden = Number(req.body.orden);

            if (
                !Number.isInteger(id) ||
                id <= 0 ||
                !Number.isInteger(orden) ||
                orden < 0
            ) {
                res.status(400).json({
                    success: false,
                    message: "El ID o el orden indicado no son válidos."
                });
                return;
            }

            const existe = await ImagenProductoModel.obtenerPorId(id);

            if (!existe) {
                res.status(404).json({
                    success: false,
                    message: "La imagen no existe."
                });
                return;
            }

            await ImagenProductoModel.actualizarOrden(id, orden);

            res.status(200).json({
                success: true,
                message: "Orden de imagen actualizado correctamente."
            });

        } catch (error) {
            next(error);
        }
    };

    eliminar = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const id = obtenerId(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                res.status(400).json({
                    success: false,
                    message: "El ID de la imagen no es válido."
                });
                return;
            }

            const imagen = await ImagenProductoModel.obtenerPorId(id);

            if (!imagen) {
                res.status(404).json({
                    success: false,
                    message: "La imagen no existe."
                });
                return;
            }

            await ImagenProductoModel.eliminar(id);

            if (typeof imagen.url === "string" &&
                imagen.url.startsWith("/uploads/productos/")) {
                const rutaArchivo = path.resolve(
                    process.cwd(),
                    `.${imagen.url}`
                );

                const rutaBase = path.resolve(UPLOAD_DIR) + path.sep;

                if (rutaArchivo.startsWith(rutaBase)) {
                    await fs.unlink(rutaArchivo).catch(() => undefined);
                }
            }

            res.status(200).json({
                success: true,
                message: "Imagen eliminada correctamente."
            });

        } catch (error) {
            next(error);
        }
    };
}

export default new ImagenProductoController();
