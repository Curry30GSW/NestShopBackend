import mysql from "mysql2/promise";
import { env } from "./env.js";

// Pool de conexiones a MySQL
export const pool = mysql.createPool({
    host: env.database.host,
    port: env.database.port,
    user: env.database.user,
    password: env.database.password,
    database: env.database.database,

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,

    charset: "utf8mb4",
});

// Función para comprobar la conexión
export const testDatabaseConnection = async (): Promise<void> => {
    const connection = await pool.getConnection();

    try {
        await connection.ping();

        console.log("=================================");
        console.log(" MYSQL CONECTADO CORRECTAMENTE ");
        console.log(` Base de datos: ${env.database.database}`);
        console.log("=================================");
    } finally {
        connection.release();
    }
};