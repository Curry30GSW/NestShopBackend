import { Request, Response, NextFunction } from "express";
import { RowDataPacket } from "mysql2";
import { pool } from "../config/database.js";

export const getHealth = async (
    _req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const [rows] = await pool.query<RowDataPacket[]>(`
            SELECT
                DATABASE() AS database_name,
                NOW() AS server_time
        `);

        res.status(200).json({
            success: true,
            message: "API Cerafina funcionando correctamente",
            api: "online",
            database: {
                status: "connected",
                name: rows[0].database_name,
                serverTime: rows[0].server_time,
            },
        });
    } catch (error) {
        next(error);
    }
};