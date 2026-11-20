// api/agente.js - Serverless Function para Vercel
// Endpoint para el futuro Agente de Inteligencia Artificial de Louze

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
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
