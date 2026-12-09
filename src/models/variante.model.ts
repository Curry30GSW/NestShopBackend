
import { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../config/database";

export interface VarianteInput {
    producto_id: number;
    sku: string;
    nombre?: string | null;
    color?: string | null;
    talla?: string | null;
    precio: number;
    precio_comparacion?: number | null;
    cantidad?: number;
    estado?: "ACTIVA" | "INACTIVA";
}

interface VarianteRow extends RowDataPacket {}

class VarianteModel {
    async listarPorProducto(productoId: number) {
        const [rows] = await pool.query<VarianteRow[]>(
            `SELECT * FROM producto_variantes
             WHERE producto_id = ?
             ORDER BY id DESC`,
            [productoId]
        );

        return rows;
    }

    async obtenerPorId(id: number) {
        const [rows] = await pool.query<VarianteRow[]>(
            `SELECT pv.*, p.nombre AS producto_nombre
             FROM producto_variantes pv
             INNER JOIN productos p ON p.id = pv.producto_id
             WHERE pv.id = ?
             LIMIT 1`,
            [id]
        );

        return rows.length ? rows[0] : null;
    }

    async existeProducto(productoId: number): Promise<boolean> {
        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT id FROM productos WHERE id = ? LIMIT 1`,
            [productoId]
        );

        return rows.length > 0;
    }

    async existeSku(sku: string, excluirId?: number): Promise<boolean> {
        let sql = `SELECT id FROM producto_variantes WHERE sku = ?`;
        const parametros: (string | number)[] = [sku];

        if (excluirId !== undefined) {
            sql += ` AND id != ?`;
            parametros.push(excluirId);
        }

        sql += ` LIMIT 1`;

        const [rows] = await pool.query<RowDataPacket[]>(sql, parametros);
        return rows.length > 0;
    }

    async crear(datos: VarianteInput): Promise<number> {
        const [result] = await pool.execute<ResultSetHeader>(
            `INSERT INTO producto_variantes
            (producto_id, sku, nombre, color, talla, precio,
             precio_comparacion, cantidad, estado)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                datos.producto_id,
                datos.sku,
                datos.nombre ?? null,
                datos.color ?? null,
                datos.talla ?? null,
                datos.precio,
                datos.precio_comparacion ?? null,
                datos.cantidad ?? 0,
                datos.estado ?? "ACTIVA"
            ]
        );

        return result.insertId;
    }

    async actualizar(id: number, datos: VarianteInput): Promise<boolean> {
        const [result] = await pool.execute<ResultSetHeader>(
            `UPDATE producto_variantes
             SET producto_id = ?, sku = ?, nombre = ?, color = ?,
                 talla = ?, precio = ?, precio_comparacion = ?,
                 cantidad = ?, estado = ?
             WHERE id = ?`,
            [
                datos.producto_id,
                datos.sku,
                datos.nombre ?? null,
                datos.color ?? null,
                datos.talla ?? null,
                datos.precio,
                datos.precio_comparacion ?? null,
                datos.cantidad ?? 0,
                datos.estado ?? "ACTIVA",
                id
            ]
        );

        return result.affectedRows > 0;
    }

    async eliminar(id: number): Promise<boolean> {
        const [result] = await pool.execute<ResultSetHeader>(
            `DELETE FROM producto_variantes WHERE id = ?`,
            [id]
        );

        return result.affectedRows > 0;
    }
}

export default new VarianteModel();
