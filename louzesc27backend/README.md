# Louze Backend (Vercel Serverless)

Backend serverless para Louze Accesorios. Proporciona:
- `/api/upload`: Subida segura a ImageKit usando credenciales privadas de entorno.
- `/api/agente`: Endpoint para el asistente de IA.

## Despliegue en Vercel

1. Crea un nuevo repositorio en GitHub llamado `louzesc27backend` y sube esta carpeta.
2. Ve a [vercel.com](https://vercel.com) e importa el repositorio `louzesc27backend`.
3. En la configuración del proyecto en Vercel (**Settings > Environment Variables**), agrega:
   - `IMAGEKIT_PUBLIC_KEY` = `public_VkFyhwNWpWMifBuva1kQvGtPwno=`
   - `IMAGEKIT_PRIVATE_KEY` = `private_UBnsAckbjSS3chd/KiJbtwd337A=`
   - `IMAGEKIT_URL_ENDPOINT` = `https://ik.imagekit.io/louze27`
   - `GEMINI_API_KEY` = *(tu clave de IA cuando la generes)*
4. Haz clic en **Deploy**.
