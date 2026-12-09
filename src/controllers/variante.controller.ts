
import { Request, Response, NextFunction } from "express";
import VarianteModel, { VarianteInput } from "../models/variante.model";

const estadosValidos = ["ACTIVA", "INACTIVA"];

const obtenerId = (valor: string | string[]): number => {
    return Number(Array.isArray(valor) ? valor[0] : valor);
};

const validarDatos = (body: any): string | null => {
    if (!body.sku || typeof body.sku !== "string" || !body.sku.trim()) {
        return "El SKU es obligatorio.";
    }

    if (body.precio === undefined || body.precio === null || body.precio === "") {
        return "El precio es obligatorio.";
    }

    const precio = Number(body.precio);

    if (!Number.isFinite(precio) || precio < 0) {
        return "El precio debe ser un número mayor o igual a cero.";
    }

    if (
        body.precio_comparacion !== undefined &&
        body.precio_comparacion !== null &&
        body.precio_comparacion !== ""
    ) {
        const precioComparacion = Number(body.precio_comparacion);

        if (!Number.isFinite(precioComparacion) || precioComparacion < 0) {
            return "El precio de comparación debe ser un número válido.";
        }
    }

    if (body.cantidad !== undefined) {
        const cantidad = Number(body.cantidad);

        if (!Number.isInteger(cantidad) || cantidad < 0) {
            return "La cantidad debe ser un entero mayor o igual a cero.";
        }
    }

    if (body.estado && !estadosValidos.includes(body.estado)) {
        return "El estado debe ser ACTIVA o INACTIVA.";
    }

    return null;
};

const construirDatos = (
    body: any,
    productoId: number
): VarianteInput => ({
    producto_id: productoId,
    sku: body.sku.trim(),
    nombre: body.nombre?.trim() || null,
    color: body.color?.trim() || null,
    talla: body.talla?.trim() || null,
    precio: Number(body.precio),
    precio_comparacion:
        body.precio_comparacion === "" ||
        body.precio_comparacion === undefined ||
        body.precio_comparacion === null
            ? null
            : Number(body.precio_comparacion),
    cantidad: body.cantidad === undefined ? 0 : Number(body.cantidad),
    estado: body.estado || "ACTIVA"
});

class VarianteController {
    listarPorProducto = async (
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

            const existe = await VarianteModel.existeProducto(productoId);

            if (!existe) {
                res.status(404).json({
                    success: false,
                    message: "El producto no existe."
                });
                return;
            }

            const variantes = await VarianteModel.listarPorProducto(productoId);

            res.status(200).json({
                success: true,
                total: variantes.length,
                variantes
            });
        } catch (error) {
            next(error);
        }
    };

    obtenerPorId = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const id = obtenerId(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                res.status(400).json({
                    success: false,
                    message: "El ID de la variante no es válido."
                });
                return;
            }

            const variante = await VarianteModel.obtenerPorId(id);

            if (!variante) {
                res.status(404).json({
                    success: false,
                    message: "La variante no existe."
                });
                return;
            }

            res.status(200).json({
                success: true,
                variante
            });
        } catch (error) {
            next(error);
        }
    };

    crear = async (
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

            const errorValidacion = validarDatos(req.body);

            if (errorValidacion) {
                res.status(400).json({
                    success: false,
                    message: errorValidacion
                });
                return;
            }

            const existeProducto = await VarianteModel.existeProducto(productoId);

            if (!existeProducto) {
                res.status(404).json({
                    success: false,
                    message: "El producto no existe."
                });
                return;
            }

            const datos = construirDatos(req.body, productoId);

            if (await VarianteModel.existeSku(datos.sku)) {
                res.status(409).json({
                    success: false,
                    message: "Ya existe una variante con ese SKU."
                });
                return;
            }

            const id = await VarianteModel.crear(datos);
            const variante = await VarianteModel.obtenerPorId(id);

            res.status(201).json({
                success: true,
                message: "Variante creada correctamente.",
                variante
            });
        } catch (error) {
            next(error);
        }
    };

    actualizar = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const id = obtenerId(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                res.status(400).json({
                    success: false,
                    message: "El ID de la variante no es válido."
                });
                return;
            }

            const varianteActual = await VarianteModel.obtenerPorId(id);

            if (!varianteActual) {
                res.status(404).json({
                    success: false,
                    message: "La variante no existe."
                });
                return;
            }

            const errorValidacion = validarDatos(req.body);

            if (errorValidacion) {
                res.status(400).json({
                    success: false,
                    message: errorValidacion
                });
                return;
            }

            const productoId = Number(req.body.producto_id ?? varianteActual.producto_id);

            if (!Number.isInteger(productoId) || productoId <= 0) {
                res.status(400).json({
                    success: false,
                    message: "El ID del producto no es válido."
                });
                return;
            }

            const existeProducto = await VarianteModel.existeProducto(productoId);

            if (!existeProducto) {
                res.status(404).json({
                    success: false,
                    message: "El producto indicado no existe."
                });
                return;
            }

            const datos = construirDatos(req.body, productoId);

            if (await VarianteModel.existeSku(datos.sku, id)) {
                res.status(409).json({
                    success: false,
                    message: "Ese SKU ya está asignado a otra variante."
                });
                return;
            }

            await VarianteModel.actualizar(id, datos);

            const variante = await VarianteModel.obtenerPorId(id);

            res.status(200).json({
                success: true,
                message: "Variante actualizada correctamente.",
                variante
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
                    message: "El ID de la variante no es válido."
                });
                return;
            }

            const existe = await VarianteModel.obtenerPorId(id);

            if (!existe) {
                res.status(404).json({
                    success: false,
                    message: "La variante no existe."
                });
                return;
            }

            await VarianteModel.eliminar(id);

            res.status(200).json({
                success: true,
                message: "Variante eliminada correctamente."
            });
        } catch (error) {
            next(error);
        }
    };
}

export default new VarianteController();
