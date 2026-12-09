
import multer from "multer";
import { MAX_FILE_SIZE } from "../config/upload";

const storage = multer.memoryStorage();

const fileFilter: multer.Options["fileFilter"] = (
    _req,
    file,
    callback
) => {
    const tiposPermitidos = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!tiposPermitidos.includes(file.mimetype)) {
        callback(new Error("Formato no permitido. Utiliza JPG, PNG o WEBP."));
        return;
    }

    callback(null, true);
};

export const uploadImagenes = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: MAX_FILE_SIZE,
        files: 10
    }
}).array("imagenes", 10);
