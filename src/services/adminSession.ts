import { createHash, createHmac, timingSafeEqual } from "crypto";
import type { Request, Response } from "express";
import { env } from "../config/env";

export const ADMIN_COOKIE_NAME = "cerafina_admin_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;

export const isAdminConfigured = (): boolean =>
    Boolean(
        env.admin.username &&
        env.admin.password &&
        env.admin.sessionSecret.length >= 32
    );

const safeEqual = (left: string, right: string): boolean => {
    const leftHash = createHash("sha256").update(left).digest();
    const rightHash = createHash("sha256").update(right).digest();
    return timingSafeEqual(leftHash, rightHash);
};

export const verifyAdminCredentials = (
    username: unknown,
    password: unknown
): boolean => {
    if (
        !isAdminConfigured() ||
        typeof username !== "string" ||
        typeof password !== "string" ||
        username.length > 200 ||
        password.length > 200
    ) {
        return false;
    }

    return (
        safeEqual(username, env.admin.username) &&
        safeEqual(password, env.admin.password)
    );
};

const signExpiration = (expiresAt: number): string =>
    createHmac("sha256", env.admin.sessionSecret)
        .update(String(expiresAt))
        .digest("hex");

export const setAdminSession = (res: Response): void => {
    const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
    const token = `${expiresAt}.${signExpiration(expiresAt)}`;

    res.cookie(ADMIN_COOKIE_NAME, token, {
        httpOnly: true,
        maxAge: SESSION_TTL_SECONDS * 1000,
        path: "/api",
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
    });
};

export const clearAdminSession = (res: Response): void => {
    res.clearCookie(ADMIN_COOKIE_NAME, {
        httpOnly: true,
        path: "/api",
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
    });
};

export const hasValidAdminSession = (req: Request): boolean => {
    if (!isAdminConfigured()) return false;

    const cookie = req.headers.cookie
        ?.split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${ADMIN_COOKIE_NAME}=`))
        ?.slice(ADMIN_COOKIE_NAME.length + 1);

    if (!cookie) return false;

    const [expiration, signature, extra] = cookie.split(".");
    if (
        extra !== undefined ||
        !/^\d+$/.test(expiration) ||
        !/^[a-f0-9]{64}$/.test(signature)
    ) {
        return false;
    }

    const expiresAt = Number(expiration);
    if (!Number.isSafeInteger(expiresAt) || expiresAt <= Math.floor(Date.now() / 1000)) {
        return false;
    }

    return safeEqual(signature, signExpiration(expiresAt));
};
