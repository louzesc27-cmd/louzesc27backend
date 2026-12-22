// api/visita.js - Serverless Function para Vercel
// Genera un identificador diario 100% anónimo enmascarando la IP con SHA-256 + salt diario rotativo.
// Nunca almacena, devuelve ni registra la dirección IP real del visitante (cumplimiento de privacidad).

import crypto from 'crypto';

const ORIGENES_PERMITIDOS = new Set([
  'https://louzesc.vercel.app',
  'https://louzesc27front.vercel.app',
  ...(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean),
]);

function aplicarCors(req, res) {
  const origin = req.headers.origin || '';
  const permitido =
    ORIGENES_PERMITIDOS.has(origin) ||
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

function expandirIpv6(ip) {
  const limpia = ip.split('%')[0].toLowerCase();
  const partes = limpia.split('::');
  if (partes.length > 2) return null;
  const izq = partes[0] ? partes[0].split(':') : [];
  const der = partes.length === 2 && partes[1] ? partes[1].split(':') : [];
  const faltantes = 8 - (izq.length + der.length);
  if (partes.length === 1 && izq.length !== 8) return null;
  if (partes.length === 2 && faltantes < 0) return null;
  const completos = partes.length === 2
    ? [...izq, ...Array(faltantes).fill('0'), ...der]
    : izq;
  if (completos.length !== 8 || completos.some(g => !/^[0-9a-f]{1,4}$/.test(g))) return null;
  return completos.map(g => g.padStart(4, '0'));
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
    const partes = cruda.replace(/^::ffff:/i, '').split('.');
    if (partes.length === 4) return `${partes[0]}.${partes[1]}.${partes[2]}.0`;
  }
  if (cruda.includes(':')) {
    const grupos = expandirIpv6(cruda);
    if (grupos) return `${grupos.slice(0, 3).join(':')}::/48`;
  }
  return 'anon';
}

function obtenerSecretoVisitas() {
  const salt = (process.env.VISIT_HASH_SALT || '').trim();
  if (salt) return salt;
  const ikKey = (process.env.IMAGEKIT_PRIVATE_KEY || '').trim();
  if (ikKey) {
    return crypto.createHmac('sha256', ikKey).update('louze:visit-hash-salt:v1').digest('hex');
  }
  return '';
}

export default function handler(req, res) {
  aplicarCors(req, res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const secreto = obtenerSecretoVisitas();
  if (!secreto) {
    return res.status(503).json({ error: 'Falta configurar VISIT_HASH_SALT en el servidor' });
  }

  const fecha = obtenerFechaVenezuela();
  const ipTruncada = extraerIpSoloParaHash(req);
  const ua = String(req.headers['user-agent'] || '').slice(0, 120);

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
