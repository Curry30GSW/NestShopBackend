
import path from "path";
import fs from "fs";

export const UPLOAD_DIR = path.resolve(
    process.cwd(),
    "uploads",
    "productos"
);

export const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8 MB

export const ensureUploadDirectory = (): void => {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
};
