import { handleSchedule } from '@vercel/schedules';

/** Consulta la base varias veces al día: el plan gratis de Supabase se pausa si pasa una semana casi sin uso. */
export async function keepAlive(env = process.env) {
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return 'sin configurar';
  const response = await fetch(new URL('/rest/v1/rpc/keep_alive', url), {
    method: 'POST',
    headers: { apikey: key, 'content-type': 'application/json' },
    body: '{}',
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`Supabase respondió ${response.status}`);
  return 'activa';
}

export const POST = handleSchedule(async () => {
  console.log(`Base de datos: ${await keepAlive()}`);
});
