/**
 * Lee el calendario de la persona desde su dirección iCal. El navegador no puede pedirla directamente.
 * La dirección es secreta: llega en el cuerpo, no se guarda y no se escribe en los registros.
 */
const HOSTS = ['calendar.google.com', 'outlook.live.com', 'outlook.office365.com', 'outlook.office.com'];
const MAX_BYTES = 4 * 1024 * 1024;

export function getCalendarUrl(value) {
  let url;
  try {
    url = new URL(String(value).trim().replace(/^webcals?:/i, 'https:'));
  } catch {
    return null;
  }
  const known = HOSTS.includes(url.hostname) || url.hostname.endsWith('.icloud.com');
  return url.protocol === 'https:' && !url.port && !url.username && !url.password && known ? url : null;
}

async function download(start) {
  let url = start;
  for (let hop = 0; hop < 4; hop += 1) {
    const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(9000), headers: { accept: 'text/calendar' } });
    if (response.status >= 300 && response.status < 400) {
      // Cada salto se revisa: solo se visitan los servicios de calendario conocidos.
      const next = getCalendarUrl(new URL(response.headers.get('location') ?? '', url).href);
      if (!next) throw new Error('redirect');
      url = next;
      continue;
    }
    if (!response.ok || !response.body) throw new Error('status');
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > MAX_BYTES) throw new Error('size');
      chunks.push(chunk);
    }
    const text = Buffer.concat(chunks).toString('utf8');
    if (!text.trimStart().startsWith('BEGIN:VCALENDAR')) throw new Error('format');
    return text;
  }
  throw new Error('redirect');
}

export async function POST(request) {
  const headers = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
  const reply = (status, error) => Response.json({ error }, { status, headers });
  const body = await request.json().catch(() => null);
  const url = typeof body?.url === 'string' && body.url.length < 2000 ? getCalendarUrl(body.url) : null;
  if (!url) return reply(400, 'address');
  try {
    return new Response(await download(url), { headers: { ...headers, 'content-type': 'text/calendar; charset=utf-8' } });
  } catch {
    return reply(502, 'unavailable');
  }
}
