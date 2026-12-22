// api/agente.js - Serverless Function para Vercel
// Endpoint para el futuro Agente de Inteligencia Artificial de Louze

const ORIGENES_PERMITIDOS = [
  'https://louzesc.vercel.app',
  'https://louzesc27front.vercel.app',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
];

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  const permitido =
    ORIGENES_PERMITIDOS.includes(origin) ||
    /^https:\/\/louzesc[a-z0-9-]*\.vercel\.app$/i.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', permitido ? origin : 'https://louzesc.vercel.app');
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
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
    const { mensaje, contexto } = req.body || {};

    if (!mensaje) {
      return res.status(400).json({ error: 'El campo mensaje es obligatorio' });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.status(200).json({
        respuesta: "¡Hola! Soy la asistente virtual de Louze. En este momento el servicio de IA está en configuración.",
        estado: "configuracion_pendiente"
      });
    }

    // Aquí se conectará la llamada al modelo de IA (Gemini / OpenAI)
    return res.status(200).json({
      respuesta: `Recibí tu consulta: "${mensaje}". Próximamente responderé con recomendaciones personalizadas de joyería.`,
      estado: "ok"
    });
  } catch (error) {
    console.error('Error en /api/agente:', error);
    return res.status(500).json({ error: error.message || 'Error interno del servidor' });
  }
}
