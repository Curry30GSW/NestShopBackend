
import { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../config/database";

export interface Categoria {
    id: number;
    nombre: string;
    slug: string;
    descripcion: string | null;
    imagen: string | null;
    estado: "ACTIVA" | "INACTIVA";
    created_at: Date;
    updated_at: Date;
}

export interface CategoriaInput {
    nombre: string;
    slug: string;
    descripcion?: string | null;
    imagen?: string | null;
    estado?: "ACTIVA" | "INACTIVA";
}

interface CategoriaRow extends Categoria, RowDataPacket {}

class CategoriaModel {

    // =====================================
    // LISTAR CATEGORÍAS
    // =====================================

    async listar(): Promise<Categoria[]> {
        const [rows] = await pool.query<CategoriaRow[]>(`
            SELECT *
            FROM categorias
            ORDER BY nombre ASC
        `);

        return rows;
    }

    // =====================================
    // CONSULTAR POR ID
    // =====================================

    async obtenerPorId(id: number): Promise<Categoria | null> {
        const [rows] = await pool.query<CategoriaRow[]>(
            `SELECT * FROM categorias WHERE id = ? LIMIT 1`,
            [id]
        );

        return rows.length > 0 ? rows[0] : null;
    }

    // =====================================
    // CONSULTAR POR SLUG
    // =====================================

    async obtenerPorSlug(slug: string): Promise<Categoria | null> {
        const [rows] = await pool.query<CategoriaRow[]>(
            `SELECT * FROM categorias WHERE slug = ? LIMIT 1`,
            [slug]
        );

        return rows.length > 0 ? rows[0] : null;
    }

    // =====================================
    // CREAR CATEGORÍA
    // =====================================

    async crear(datos: CategoriaInput): Promise<number> {
        const [result] = await pool.execute<ResultSetHeader>(
            `
            INSERT INTO categorias (
                nombre,
                slug,
                descripcion,
                imagen,
                estado
            )
            VALUES (?, ?, ?, ?, ?)
            `,
            [
                datos.nombre,
                datos.slug,
                datos.descripcion ?? null,
                datos.imagen ?? null,
                datos.estado ?? "ACTIVA"
            ]
        );

        return result.insertId;
    }

    // =====================================
    // ACTUALIZAR CATEGORÍA
    // =====================================

    async actualizar(
        id: number,
        datos: CategoriaInput
    ): Promise<boolean> {
        const [result] = await pool.execute<ResultSetHeader>(
            `
            UPDATE categorias
            SET
                nombre = ?,
                slug = ?,
                descripcion = ?,
                imagen = ?,
                estado = ?
            WHERE id = ?
            `,
            [
                datos.nombre,
                datos.slug,
                datos.descripcion ?? null,
                datos.imagen ?? null,
                datos.estado ?? "ACTIVA",
                id
            ]
        );

        return result.affectedRows > 0;
    }

    // =====================================
    // ELIMINAR CATEGORÍA
    // =====================================

    async eliminar(id: number): Promise<boolean> {
        const [result] = await pool.execute<ResultSetHeader>(
            `DELETE FROM categorias WHERE id = ?`,
            [id]
        );

        return result.affectedRows > 0;
    }

    // =====================================
    // VERIFICAR DUPLICADOS
    // =====================================

    async existeSlug(
        slug: string,
        excluirId?: number
    ): Promise<boolean> {

        let sql = `SELECT id FROM categorias WHERE slug = ?`;
        const parametros: (string | number)[] = [slug];

        if (excluirId !== undefined) {
            sql += ` AND id != ?`;
            parametros.push(excluirId);
        }

        sql += ` LIMIT 1`;

        const [rows] = await pool.query<RowDataPacket[]>(
            sql,
            parametros
        );

        return rows.length > 0;
    }

    async existeNombre(
        nombre: string,
        excluirId?: number
    ): Promise<boolean> {

        let sql = `
            SELECT id
            FROM categorias
            WHERE LOWER(nombre) = LOWER(?)
        `;

        const parametros: (string | number)[] = [nombre];

        if (excluirId !== undefined) {
            sql += ` AND id != ?`;
            parametros.push(excluirId);
        }

        sql += ` LIMIT 1`;

        const [rows] = await pool.query<RowDataPacket[]>(
            sql,
            parametros
        );

        return rows.length > 0;
    }
}

export default new CategoriaModel();
