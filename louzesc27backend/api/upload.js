// api/upload.js - Serverless Function para Vercel
// Sube imágenes a ImageKit de forma 100% segura usando variables de entorno

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { file, fileName, folder = '/productos' } = req.body || {};

    if (!file || !fileName) {
      return res.status(400).json({ error: 'Faltan parámetros requeridos: file o fileName' });
    }

    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    if (!privateKey) {
      return res.status(500).json({
        error: 'Falta configurar la variable de entorno IMAGEKIT_PRIVATE_KEY en Vercel'
      });
    }

    const postParams = new URLSearchParams({
      file: file,
      fileName: fileName,
      folder: folder,
      useUniqueFileName: 'true'
    }).toString();

    const authHeader = 'Basic ' + Buffer.from(privateKey + ':').toString('base64');

    const response = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
      method: 'POST',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: postParams
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: 'Error al subir a ImageKit',
        detalles: data
      });
    }

    return res.status(200).json({
      url: data.url,
      fileId: data.fileId,
      name: data.name
    });
  } catch (error) {
    console.error('Error en /api/upload:', error);
    return res.status(500).json({
      error: 'Error interno del servidor',
      message: error.message
    });
  }
}
