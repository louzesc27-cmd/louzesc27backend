// api/upload.js - Serverless Function para Vercel
// Sube imágenes a ImageKit de forma 100% segura usando variables de entorno

export default async function handler(req, res) {
  // CORS
  const origin = req.headers.origin || '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', '*');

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

    const rawKey = process.env.IMAGEKIT_PRIVATE_KEY || '';
    const privateKey = rawKey.trim().replace(/^["']|["']$/g, '');
    if (!privateKey) {
      return res.status(500).json({
        error: 'Falta configurar la variable de entorno IMAGEKIT_PRIVATE_KEY en Vercel'
      });
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('fileName', fileName);
    formData.append('folder', folder);
    formData.append('useUniqueFileName', 'true');

    const authHeader = 'Basic ' + Buffer.from(privateKey + ':').toString('base64');

    const response = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
      method: 'POST',
      headers: {
        'Authorization': authHeader
      },
      body: formData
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
