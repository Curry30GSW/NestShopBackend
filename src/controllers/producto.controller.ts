
import { Request, Response, NextFunction } from "express";
import ProductoModel, { ProductoInput } from "../models/producto.model";

const generarSlug = (texto: string): string => {
    return texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
};

const obtenerId = (valor: string | string[]): number => {
    return Number(Array.isArray(valor) ? valor[0] : valor);
};

const estadosValidos = ["BORRADOR", "ACTIVO", "ARCHIVADO"];
const precioMaximo = 9999999999.99;

const convertirPrecio = (valor: unknown): number | null => {
    if (
        (typeof valor !== "number" && typeof valor !== "string") ||
        (typeof valor === "string" && !valor.trim())
    ) {
        return null;
    }

    const precio = Number(valor);
    return Number.isFinite(precio) && precio >= 0 && precio <= precioMaximo
        ? precio
        : null;
};

class ProductoController {

    async listar(req: Request, res: Response, next: NextFunction) {
        try {
            const pagina = Math.max(1, Number(req.query.pagina) || 1);
            const limite = Math.min(100, Math.max(1, Number(req.query.limite) || 20));

            const categoriaId = req.query.categoria_id
                ? Number(req.query.categoria_id)
                : undefined;

            if (
                categoriaId !== undefined &&
                (!Number.isInteger(categoriaId) || categoriaId <= 0)
            ) {
                res.status(400).json({
                    success: false,
                    message: "La categoría indicada no es válida"
                });
                return;
            }

            const estado = req.query.estado?.toString();

            if (estado && !estadosValidos.includes(estado)) {
                res.status(400).json({
                    success: false,
                    message: "Estado de producto no válido"
                });
                return;
            }

            let destacado: boolean | undefined;

            if (req.query.destacado !== undefined) {
                const valorDestacado = req.query.destacado.toString();

                if (!["true", "false"].includes(valorDestacado)) {
                    res.status(400).json({
                        success: false,
                        message: "El filtro destacado debe ser true o false"
                    });
                    return;
                }

                destacado = valorDestacado === "true";
            }

            const resultado = await ProductoModel.listar({
                busqueda: req.query.busqueda?.toString(),
                categoria_id: categoriaId,
                estado,
                destacado,
                pagina,
                limite
            });

            res.status(200).json({
                success: true,
                ...resultado
            });

        } catch (error) {
            next(error);
        }
    }

    async obtenerPorId(req: Request, res: Response, next: NextFunction) {
        try {
            const id = obtenerId(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                res.status(400).json({
                    success: false,
                    message: "Identificador no válido"
                });
                return;
            }

            const producto = await ProductoModel.obtenerPorId(id);

            if (!producto) {
                res.status(404).json({
                    success: false,
                    message: "Producto no encontrado"
                });
                return;
            }

            res.status(200).json({
                success: true,
                data: producto
            });

        } catch (error) {
            next(error);
        }
    }

    async obtenerPorSlug(req: Request, res: Response, next: NextFunction) {
        try {
            const slug = Array.isArray(req.params.slug)
                ? req.params.slug[0]
                : req.params.slug;

            const id = await ProductoModel.obtenerPorSlug(slug);

            if (!id) {
                res.status(404).json({
                    success: false,
                    message: "Producto no encontrado"
                });
                return;
            }

            const producto = await ProductoModel.obtenerPorId(id);

            res.status(200).json({
                success: true,
                data: producto
            });

        } catch (error) {
            next(error);
        }
    }

    async crear(req: Request, res: Response, next: NextFunction) {
        try {
            const {
                categoria_id,
                nombre,
                slug,
                descripcion,
                descripcion_corta,
                precio,
                precio_comparacion,
                estado,
                destacado
            } = req.body;

            if (typeof nombre !== "string" || !nombre.trim()) {
                res.status(400).json({
                    success: false,
                    message: "El nombre del producto es obligatorio"
                });
                return;
            }

            if (nombre.trim().length > 200) {
                res.status(400).json({
                    success: false,
                    message: "El nombre supera los 200 caracteres"
                });
                return;
            }

            const precioFinal = convertirPrecio(precio);
            if (precioFinal === null) {
                res.status(400).json({
                    success: false,
                    message: "El precio es obligatorio y debe ser un número entre 0 y 9999999999.99"
                });
                return;
            }

            const precioComparacionFinal =
                precio_comparacion === undefined ||
                precio_comparacion === null ||
                precio_comparacion === ""
                    ? null
                    : convertirPrecio(precio_comparacion);

            if (precioComparacionFinal === null && precio_comparacion !== undefined &&
                precio_comparacion !== null && precio_comparacion !== "") {
                res.status(400).json({
                    success: false,
                    message: "El precio de comparación debe ser un número entre 0 y 9999999999.99"
                });
                return;
            }

            const slugFinal = generarSlug(
                typeof slug === "string" && slug.trim()
                    ? slug
                    : nombre
            );

            if (!slugFinal || slugFinal.length > 220) {
                res.status(400).json({
                    success: false,
                    message: "El slug no es válido"
                });
                return;
            }

            if (await ProductoModel.existeSlug(slugFinal)) {
                res.status(409).json({
                    success: false,
                    message: "Ya existe un producto con ese slug"
                });
                return;
            }

            if (
                categoria_id !== undefined &&
                categoria_id !== null &&
                (!Number.isInteger(Number(categoria_id)) || Number(categoria_id) <= 0)
            ) {
                res.status(400).json({
                    success: false,
                    message: "La categoría no es válida"
                });
                return;
            }

            if (
                estado !== undefined &&
                !estadosValidos.includes(estado)
            ) {
                res.status(400).json({
                    success: false,
                    message: "Estado de producto no válido"
                });
                return;
            }

            if (
                destacado !== undefined &&
                typeof destacado !== "boolean"
            ) {
                res.status(400).json({
                    success: false,
                    message: "El campo destacado debe ser true o false"
                });
                return;
            }

            const datos: ProductoInput = {
                categoria_id: categoria_id === undefined || categoria_id === null
                    ? null
                    : Number(categoria_id),
                nombre: nombre.trim(),
                slug: slugFinal,
                descripcion: descripcion ?? null,
                descripcion_corta: descripcion_corta ?? null,
                precio: precioFinal,
                precio_comparacion: precioComparacionFinal,
                estado: estado ?? "BORRADOR",
                destacado: destacado ?? false
            };

            const id = await ProductoModel.crear(datos);
            const producto = await ProductoModel.obtenerPorId(id);

            res.status(201).json({
                success: true,
                message: "Producto creado correctamente",
                data: producto
            });

        } catch (error) {
            next(error);
        }
    }

    async actualizar(req: Request, res: Response, next: NextFunction) {
        try {
            const id = obtenerId(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                res.status(400).json({
                    success: false,
                    message: "Identificador no válido"
                });
                return;
            }

            const existente = await ProductoModel.obtenerPorId(id);

            if (!existente) {
                res.status(404).json({
                    success: false,
                    message: "Producto no encontrado"
                });
                return;
            }

            const {
                categoria_id,
                nombre,
                slug,
                descripcion,
                descripcion_corta,
                precio,
                precio_comparacion,
                estado,
                destacado
            } = req.body;

            if (typeof nombre !== "string" || !nombre.trim()) {
                res.status(400).json({
                    success: false,
                    message: "El nombre del producto es obligatorio"
                });
                return;
            }

            if (nombre.trim().length > 200) {
                res.status(400).json({
                    success: false,
                    message: "El nombre supera los 200 caracteres"
                });
                return;
            }

            const precioFinal =
                precio === undefined ? convertirPrecio(existente.precio) : convertirPrecio(precio);
            if (precioFinal === null) {
                res.status(400).json({
                    success: false,
                    message: "El precio es obligatorio y debe ser un número entre 0 y 9999999999.99"
                });
                return;
            }

            let precioComparacionFinal: number | null;
            if (precio_comparacion === undefined) {
                precioComparacionFinal = convertirPrecio(existente.precio_comparacion);
            } else if (precio_comparacion === null || precio_comparacion === "") {
                precioComparacionFinal = null;
            } else {
                precioComparacionFinal = convertirPrecio(precio_comparacion);
                if (precioComparacionFinal === null) {
                    res.status(400).json({
                        success: false,
                        message: "El precio de comparación debe ser un número entre 0 y 9999999999.99"
                    });
                    return;
                }
            }

            const slugFinal = generarSlug(
                typeof slug === "string" && slug.trim()
                    ? slug
                    : nombre
            );

            if (!slugFinal || slugFinal.length > 220) {
                res.status(400).json({
                    success: false,
                    message: "El slug no es válido"
                });
                return;
            }

            if (await ProductoModel.existeSlug(slugFinal, id)) {
                res.status(409).json({
                    success: false,
                    message: "Ya existe otro producto con ese slug"
                });
                return;
            }

            if (
                categoria_id !== undefined &&
                categoria_id !== null &&
                (!Number.isInteger(Number(categoria_id)) || Number(categoria_id) <= 0)
            ) {
                res.status(400).json({
                    success: false,
                    message: "La categoría no es válida"
                });
                return;
            }

            if (
                estado !== undefined &&
                !estadosValidos.includes(estado)
            ) {
                res.status(400).json({
                    success: false,
                    message: "Estado de producto no válido"
                });
                return;
            }

            if (
                destacado !== undefined &&
                typeof destacado !== "boolean"
            ) {
                res.status(400).json({
                    success: false,
                    message: "El campo destacado debe ser true o false"
                });
                return;
            }

            const datos: ProductoInput = {
                categoria_id: categoria_id === undefined
                    ? existente.categoria_id
                    : categoria_id === null
                        ? null
                        : Number(categoria_id),

                nombre: nombre.trim(),
                slug: slugFinal,
                descripcion: descripcion === undefined
                    ? existente.descripcion
                    : descripcion,
                descripcion_corta: descripcion_corta === undefined
                    ? existente.descripcion_corta
                    : descripcion_corta,
                precio: precioFinal,
                precio_comparacion: precioComparacionFinal,
                estado: estado ?? existente.estado,
                destacado: destacado === undefined
                    ? Boolean(existente.destacado)
                    : destacado
            };

            await ProductoModel.actualizar(id, datos);

            res.status(200).json({
                success: true,
                message: "Producto actualizado correctamente",
                data: await ProductoModel.obtenerPorId(id)
            });

        } catch (error) {
            next(error);
        }
    }

    async eliminar(req: Request, res: Response, next: NextFunction) {
        try {
            const id = obtenerId(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                res.status(400).json({
                    success: false,
                    message: "Identificador no válido"
                });
                return;
            }

            const producto = await ProductoModel.obtenerPorId(id);

            if (!producto) {
                res.status(404).json({
                    success: false,
                    message: "Producto no encontrado"
                });
                return;
            }

            await ProductoModel.eliminar(id);

            res.status(200).json({
                success: true,
                message: "Producto eliminado correctamente"
            });

        } catch (error) {
            next(error);
        }
    }
}

export default new ProductoController();
