import dotenv from "dotenv";

dotenv.config();

export const env = {
    port: Number(process.env.PORT || 5024),

    frontendUrl:
        process.env.FRONTEND_URL || "http://localhost:3000",

    database: {
        host: process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER || "root",
        password: process.env.DB_PASSWORD || "",
        database: process.env.DB_NAME || "cerafina_db",
    },

    admin: {
        username: process.env.ADMIN_USERNAME || "",
        password: process.env.ADMIN_PASSWORD || "",
        sessionSecret: process.env.ADMIN_SESSION_SECRET || "",
    },
};