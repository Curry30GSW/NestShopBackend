# Cerafina Backend

## Configuración local

1. Completa el `.env` existente con las credenciales de MySQL; no reemplaces los valores que ya tienes.
2. Define `ADMIN_USERNAME`, `ADMIN_PASSWORD` y `ADMIN_SESSION_SECRET` usando valores privados. Reemplaza los ejemplos; no los uses como credenciales reales ni los subas al repositorio. El secreto de sesión debe tener al menos 32 caracteres (puedes generarlo con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
3. Inicia el servidor con `pnpm dev` (puerto `5024` por defecto).
4. En el frontend configura `CERAFINA_API_URL=http://localhost:5024` y `NEXT_PUBLIC_CERAFINA_API_URL=http://localhost:5024`.
5. Abre `http://localhost:3000/admin` e inicia sesión con el usuario y contraseña del backend.

El panel administra productos, categorías, variantes e imágenes. La API guarda las imágenes subidas en `uploads/productos` y las sirve bajo `/uploads`. Solo las lecturas son públicas; crear, editar y eliminar requiere una sesión de administrador.

Acepta imágenes JPG, PNG y WEBP de hasta 8 MB (máximo 10 archivos por solicitud).

## Despliegue en producción

En Hostinger, configura el subdominio `api-candles.macirosoft.com` para que apunte a la aplicación Node.js del backend y activa SSL para usar HTTPS. El proxy de Hostinger debe dirigir las solicitudes del subdominio al puerto en el que escucha la aplicación; conserva `PORT` como el puerto asignado por Hostinger.

Configura estas variables en el entorno de producción del backend (no subas el `.env` al repositorio):

```env
FRONTEND_URL=https://candles-cerafina.macirosoft.com
DB_HOST=<host MySQL de Hostinger>
DB_PORT=<puerto MySQL de Hostinger>
DB_USER=<usuario MySQL>
DB_PASSWORD=<contraseña MySQL>
DB_NAME=<base de datos>
ADMIN_USERNAME=<usuario administrador>
ADMIN_PASSWORD=<contraseña segura>
ADMIN_SESSION_SECRET=<secreto aleatorio de al menos 32 caracteres>
```

`FRONTEND_URL` debe ser el origen exacto del frontend, sin una ruta adicional ni `/` al final. Las credenciales y el host de MySQL deben ser los que Hostinger asigne a la base de datos. No cambies `PORT` a `443`: HTTPS debe terminar en el proxy de Hostinger.

En la configuración de producción del frontend establece `CERAFINA_API_URL` y `NEXT_PUBLIC_CERAFINA_API_URL` en `https://api-candles.macirosoft.com`. La segunda variable también se incorpora durante la compilación del frontend, por lo que debes volver a compilar y desplegarlo después de cambiarla. El certificado SSL debe estar activo para ambos subdominios.

Las imágenes se guardan en `uploads/productos` dentro del directorio de trabajo del backend y se sirven desde `/uploads`. El frontend les antepone el dominio del API, por ejemplo `https://api-candles.macirosoft.com/uploads/productos/...`. Asegúrate de que Hostinger conserve y permita escribir en la carpeta `uploads` entre reinicios y despliegues, y configura copias de seguridad: la base de datos solo guarda la ruta de cada imagen, no el archivo.
