// api/visita.js - Serverless Function para Vercel
// Genera un identificador diario 100% anónimo enmascarando la IP con SHA-256 + salt diario rotativo.
// Nunca almacena, devuelve ni registra la dirección IP real del visitante (cumplimiento de privacidad).

import crypto from 'crypto';

const ORIGENES_PERMITIDOS = [
  'https://louzesc.vercel.app',
  'https://louzesc27front.vercel.app',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
];

function aplicarCors(req, res) {
  const origin = req.headers.origin || '';
  const permitido =
    ORIGENES_PERMITIDOS.includes(origin) ||
    /^https:\/\/louzesc[a-z0-9-]*\.vercel\.app$/i.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);

  res.setHeader('Access-Control-Allow-Origin', permitido ? origin : 'https://louzesc.vercel.app');
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function obtenerFechaVenezuela() {
  // Fecha local de Venezuela (UTC-4) en formato YYYY-MM-DD
  const ahora = new Date(Date.now() - 4 * 60 * 60 * 1000);
  return ahora.toISOString().slice(0, 10);
}

function extraerIpSoloParaHash(req) {
  const xff = req.headers['x-forwarded-for'];
  const cruda = Array.isArray(xff)
    ? xff[0]
    : typeof xff === 'string'
      ? xff.split(',')[0].trim()
      : req.socket?.remoteAddress || 'anon';

  // Enmascaramiento previo: trunca IPv4 a /24 (ej. 190.12.34.0) o IPv6 a /48 antes de hashear
  if (cruda.includes('.')) {
    const partes = cruda.replace(/^::ffff:/, '').split('.');
    if (partes.length === 4) return `${partes[0]}.${partes[1]}.${partes[2]}.0`;
  }
  if (cruda.includes(':')) {
    return cruda.split(':').slice(0, 3).join(':') + '::';
  }
  return 'anon';
}

export default function handler(req, res) {
  aplicarCors(req, res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const fecha = obtenerFechaVenezuela();
  const ipTruncada = extraerIpSoloParaHash(req);
  const ua = String(req.headers['user-agent'] || '').slice(0, 120);
  const secreto = process.env.VISIT_HASH_SALT || 'louze-privacidad-v1';

  // Hash irreversible de un solo sentido con salt diario rotativo (imposible recuperar la IP)
  const hashDiario = crypto
    .createHmac('sha256', `${secreto}:${fecha}`)
    .update(`${ipTruncada}|${ua}`)
    .digest('hex')
    .slice(0, 16);

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    ok: true,
    fecha,
    hashDiario,
    privacidad: 'ip-enmascarada-sha256-diario',
  });
}
