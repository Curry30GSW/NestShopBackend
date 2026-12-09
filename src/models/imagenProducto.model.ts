
import { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../config/database";

export interface ImagenProductoInput {
    producto_id: number;
    variante_id?: number | null;
    url: string;
    texto_alternativo?: string | null;
    orden?: number;
    es_principal?: boolean;
}

class ImagenProductoModel {

    async listarPorProducto(productoId: number) {
        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT pi.*, pv.sku, pv.color, pv.talla
             FROM producto_imagenes pi
             LEFT JOIN producto_variantes pv ON pv.id = pi.variante_id
             WHERE pi.producto_id = ?
             ORDER BY pi.es_principal DESC, pi.orden ASC, pi.id ASC`,
            [productoId]
        );

        return rows;
    }

    async obtenerPorId(id: number) {
        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT * FROM producto_imagenes
             WHERE id = ? LIMIT 1`,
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

    async variantePerteneceProducto(
        varianteId: number,
        productoId: number
    ): Promise<boolean> {
        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT id FROM producto_variantes
             WHERE id = ? AND producto_id = ?
             LIMIT 1`,
            [varianteId, productoId]
        );

        return rows.length > 0;
    }

    async siguienteOrden(productoId: number): Promise<number> {
        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT COALESCE(MAX(orden), -1) + 1 AS siguiente
             FROM producto_imagenes
             WHERE producto_id = ?`,
            [productoId]
        );

        return Number(rows[0].siguiente);
    }

    async crear(datos: ImagenProductoInput): Promise<number> {
        const connection = await pool.getConnection();

        try {
            await connection.beginTransaction();

            if (datos.es_principal) {
                await connection.execute(
                    `UPDATE producto_imagenes
                     SET es_principal = 0
                     WHERE producto_id = ?`,
                    [datos.producto_id]
                );
            }

            const [result] = await connection.execute<ResultSetHeader>(
                `INSERT INTO producto_imagenes
                (producto_id, variante_id, url, texto_alternativo, orden, es_principal)
                VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    datos.producto_id,
                    datos.variante_id ?? null,
                    datos.url,
                    datos.texto_alternativo ?? null,
                    datos.orden ?? 0,
                    datos.es_principal ? 1 : 0
                ]
            );

            await connection.commit();

            return result.insertId;

        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    async marcarPrincipal(id: number): Promise<boolean> {
        const connection = await pool.getConnection();

        try {
            await connection.beginTransaction();

            const [rows] = await connection.query<RowDataPacket[]>(
                `SELECT producto_id FROM producto_imagenes
                 WHERE id = ? LIMIT 1`,
                [id]
            );

            if (!rows.length) {
                await connection.rollback();
                return false;
            }

            const productoId = rows[0].producto_id;

            await connection.execute(
                `UPDATE producto_imagenes
                 SET es_principal = 0
                 WHERE producto_id = ?`,
                [productoId]
            );

            await connection.execute(
                `UPDATE producto_imagenes
                 SET es_principal = 1
                 WHERE id = ?`,
                [id]
            );

            await connection.commit();
            return true;

        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    async actualizarOrden(id: number, orden: number): Promise<boolean> {
        const [result] = await pool.execute<ResultSetHeader>(
            `UPDATE producto_imagenes SET orden = ? WHERE id = ?`,
            [orden, id]
        );

        return result.affectedRows > 0;
    }

    async eliminar(id: number): Promise<boolean> {
        const [result] = await pool.execute<ResultSetHeader>(
            `DELETE FROM producto_imagenes WHERE id = ?`,
            [id]
        );

        return result.affectedRows > 0;
    }
}

export default new ImagenProductoModel();
