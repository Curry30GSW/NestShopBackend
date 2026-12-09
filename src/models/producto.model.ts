
import { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../config/database";

export interface Producto extends RowDataPacket {
    id: number;
    categoria_id: number | null;
    nombre: string;
    slug: string;
    descripcion: string | null;
    descripcion_corta: string | null;
    precio: number | string;
    precio_comparacion: number | string | null;
    estado: "BORRADOR" | "ACTIVO" | "ARCHIVADO";
    destacado: number;
    created_at: Date;
    updated_at: Date;
    categoria_nombre?: string | null;
}

export interface ProductoInput {
    categoria_id?: number | null;
    nombre: string;
    slug: string;
    descripcion?: string | null;
    descripcion_corta?: string | null;
    precio: number;
    precio_comparacion?: number | null;
    estado?: "BORRADOR" | "ACTIVO" | "ARCHIVADO";
    destacado?: boolean;
}

interface FiltrosProducto {
    busqueda?: string;
    categoria_id?: number;
    estado?: string;
    destacado?: boolean;
    pagina: number;
    limite: number;
}

class ProductoModel {

    async listar(filtros: FiltrosProducto) {
        const {
            busqueda,
            categoria_id,
            estado,
            destacado,
            pagina,
            limite
        } = filtros;

        const condiciones: string[] = [];
        const parametros: (string | number)[] = [];

        if (busqueda) {
            condiciones.push("(p.nombre LIKE ? OR p.descripcion LIKE ?)");
            parametros.push(`%${busqueda}%`, `%${busqueda}%`);
        }

        if (categoria_id) {
            condiciones.push("p.categoria_id = ?");
            parametros.push(categoria_id);
        }

        if (estado) {
            condiciones.push("p.estado = ?");
            parametros.push(estado);
        }

        if (destacado !== undefined) {
            condiciones.push("p.destacado = ?");
            parametros.push(destacado ? 1 : 0);
        }

        const where = condiciones.length
            ? `WHERE ${condiciones.join(" AND ")}`
            : "";

        const offset = (pagina - 1) * limite;

        const [rows] = await pool.query<RowDataPacket[]>(
            `
            SELECT
                p.*,
                c.nombre AS categoria_nombre,
                (
                    SELECT pi.url
                    FROM producto_imagenes pi
                    WHERE pi.producto_id = p.id
                    ORDER BY pi.es_principal DESC, pi.orden ASC
                    LIMIT 1
                ) AS imagen_principal,
                (
                    SELECT MIN(pv.precio)
                    FROM producto_variantes pv
                    WHERE pv.producto_id = p.id
                    AND pv.estado = 'ACTIVA'
                ) AS precio_desde,
                (
                    SELECT SUM(pv.cantidad)
                    FROM producto_variantes pv
                    WHERE pv.producto_id = p.id
                    AND pv.estado = 'ACTIVA'
                ) AS inventario_total
            FROM productos p
            LEFT JOIN categorias c ON c.id = p.categoria_id
            ${where}
            ORDER BY p.created_at DESC
            LIMIT ? OFFSET ?
            `,
            [...parametros, limite, offset]
        );

        const [count] = await pool.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS total FROM productos p ${where}`,
            parametros
        );

        return {
            productos: rows,
            total: Number(count[0].total),
            pagina,
            limite,
            totalPaginas: Math.ceil(Number(count[0].total) / limite)
        };
    }

    async obtenerPorId(id: number) {
        const [rows] = await pool.query<Producto[]>(
            `
            SELECT
                p.*,
                c.nombre AS categoria_nombre
            FROM productos p
            LEFT JOIN categorias c ON c.id = p.categoria_id
            WHERE p.id = ?
            LIMIT 1
            `,
            [id]
        );

        if (!rows.length) return null;

        const [variantes] = await pool.query<RowDataPacket[]>(
            `SELECT * FROM producto_variantes WHERE producto_id = ? ORDER BY id`,
            [id]
        );

        const [imagenes] = await pool.query<RowDataPacket[]>(
            `SELECT * FROM producto_imagenes WHERE producto_id = ? ORDER BY es_principal DESC, orden ASC`,
            [id]
        );

        return {
            ...rows[0],
            variantes,
            imagenes
        };
    }

    async obtenerPorSlug(slug: string) {
        const [rows] = await pool.query<RowDataPacket[]>(
            `SELECT id FROM productos WHERE slug = ? LIMIT 1`,
            [slug]
        );

        return rows.length ? Number(rows[0].id) : null;
    }

    async existeSlug(slug: string, excluirId?: number) {
        let sql = `SELECT id FROM productos WHERE slug = ?`;
        const params: (string | number)[] = [slug];

        if (excluirId !== undefined) {
            sql += ` AND id != ?`;
            params.push(excluirId);
        }

        sql += " LIMIT 1";

        const [rows] = await pool.query<RowDataPacket[]>(sql, params);
        return rows.length > 0;
    }

    async crear(datos: ProductoInput): Promise<number> {
        const [result] = await pool.execute<ResultSetHeader>(
            `
            INSERT INTO productos (
                categoria_id,
                nombre,
                slug,
                descripcion,
                descripcion_corta,
                precio,
                precio_comparacion,
                estado,
                destacado
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
            [
                datos.categoria_id ?? null,
                datos.nombre,
                datos.slug,
                datos.descripcion ?? null,
                datos.descripcion_corta ?? null,
                datos.precio,
                datos.precio_comparacion ?? null,
                datos.estado ?? "BORRADOR",
                datos.destacado ? 1 : 0
            ]
        );

        return result.insertId;
    }

    async actualizar(id: number, datos: ProductoInput): Promise<boolean> {
        const [result] = await pool.execute<ResultSetHeader>(
            `
            UPDATE productos SET
                categoria_id = ?,
                nombre = ?,
                slug = ?,
                descripcion = ?,
                descripcion_corta = ?,
                precio = ?,
                precio_comparacion = ?,
                estado = ?,
                destacado = ?
            WHERE id = ?
            `,
            [
                datos.categoria_id ?? null,
                datos.nombre,
                datos.slug,
                datos.descripcion ?? null,
                datos.descripcion_corta ?? null,
                datos.precio,
                datos.precio_comparacion ?? null,
                datos.estado ?? "BORRADOR",
                datos.destacado ? 1 : 0,
                id
            ]
        );

        return result.affectedRows > 0;
    }

    async eliminar(id: number): Promise<boolean> {
        const [result] = await pool.execute<ResultSetHeader>(
            `DELETE FROM productos WHERE id = ?`,
            [id]
        );

        return result.affectedRows > 0;
    }
}

export default new ProductoModel();
