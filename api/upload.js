// api/upload.js - Serverless Function para Vercel
// 1. POST: Sube imágenes (o archivos pequeños) a ImageKit
// 2. GET: Genera firma criptográfica (token, expire, signature) para subir PDFs pesados directo del navegador a ImageKit (sin límite de 4.5 MB de Vercel)

import crypto from 'crypto';

const ORIGENES_PERMITIDOS = [
  'https://louzesc.vercel.app',
  'https://louzesc27front.vercel.app',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
];

export default async function handler(req, res) {
  // CORS restringido a los dominios de Louze y entornos locales de prueba
  const origin = req.headers.origin || '';
  const permitido =
    ORIGENES_PERMITIDOS.includes(origin) ||
    /^https:\/\/louzesc[a-z0-9-]*\.vercel\.app$/i.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);
  res.setHeader('Access-Control-Allow-Origin', permitido ? origin : 'https://louzesc.vercel.app');
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const rawKey = process.env.IMAGEKIT_PRIVATE_KEY || '';
  const privateKey = rawKey.trim().replace(/^["']|["']$/g, '');
  const rawPub = process.env.IMAGEKIT_PUBLIC_KEY || 'public_VkFyhwNWpWMifBuva1kQvGtPwno=';
  let publicKey = rawPub.trim().replace(/^["']|["']$/g, '');
  if (publicKey && !publicKey.endsWith('=')) publicKey += '=';

  if (!privateKey) {
    return res.status(500).json({
      error: 'Falta configurar la variable de entorno IMAGEKIT_PRIVATE_KEY en Vercel'
    });
  }

  // GET /api/upload -> Devuelve parámetros firmados para subida directa a ImageKit (soporta PDFs de hasta 50 MB)
  if (req.method === 'GET') {
    const token = crypto.randomUUID();
    const expire = Math.floor(Date.now() / 1000) + 2400; // 40 minutos
    const signature = crypto
      .createHmac('sha1', privateKey)
      .update(token + expire)
      .digest('hex');

    return res.status(200).json({
      token,
      expire,
      signature,
      publicKey
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { file, fileName, folder = '/productos' } = req.body || {};

    if (!file || !fileName) {
      return res.status(400).json({ error: 'Faltan parámetros requeridos: file o fileName' });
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
