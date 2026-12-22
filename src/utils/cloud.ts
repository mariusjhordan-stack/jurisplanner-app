import type { SupabaseClient } from '@supabase/supabase-js';
import type { AppState } from '../types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
export const cloudEnabled = Boolean(url && key);

/** El código por correo necesita un servicio de envío propio en Supabase. */
export const emailLogin = import.meta.env.VITE_EMAIL_LOGIN === '1';

const META_KEY = 'jurisplanner-sync';
const TABLE = 'planner_data';

let client: Promise<SupabaseClient> | null = null;
/** La librería solo se descarga si la nube está configurada. */
export function getClient(): Promise<SupabaseClient> {
  if (!url || !key) return Promise.reject(new Error('La nube no está configurada.'));
  client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url, key));
  return client;
}

export interface SyncMeta {
  userId: string;
  /** updated_at de la versión de la nube que este dispositivo ya tiene. */
  base: string;
  /** Contenido local en ese momento; si cambió, hay algo por subir. */
  snapshot: string;
}

export function readMeta(): SyncMeta | null {
  try {
    const value = JSON.parse(localStorage.getItem(META_KEY) ?? 'null') as Partial<SyncMeta> | null;
    return value && typeof value.userId === 'string' && typeof value.base === 'string' && typeof value.snapshot === 'string'
      ? value as SyncMeta
      : null;
  } catch {
    return null;
  }
}

export function writeMeta(meta: SyncMeta | null) {
  if (meta) localStorage.setItem(META_KEY, JSON.stringify(meta));
  else localStorage.removeItem(META_KEY);
}

/** Huella corta para saber si el contenido local cambió. */
export function fingerprint(state: AppState): string {
  const text = JSON.stringify(state);
  let first = 0xdeadbeef;
  let second = 0x41c6ce57;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    first = Math.imul(first ^ code, 2654435761);
    second = Math.imul(second ^ code, 1597334677);
  }
  return `${text.length}-${(first >>> 0).toString(36)}-${(second >>> 0).toString(36)}`;
}

export type SyncStep = 'none' | 'push' | 'pull' | 'conflict';

export function decideSync({ meta, userId, remoteVersion, local, localIsEmpty }: {
  meta: SyncMeta | null;
  userId: string;
  remoteVersion: string | null;
  local: string;
  localIsEmpty: boolean;
}): SyncStep {
  if (!remoteVersion) return 'push';
  if (!meta || meta.userId !== userId) return localIsEmpty ? 'pull' : 'conflict';
  const localChanged = meta.snapshot !== local;
  const remoteChanged = meta.base !== remoteVersion;
  if (localChanged && remoteChanged) return 'conflict';
  if (remoteChanged) return 'pull';
  return localChanged ? 'push' : 'none';
}

export async function fetchRemoteVersion(userId: string): Promise<string | null> {
  const supabase = await getClient();
  const { data, error } = await supabase.from(TABLE).select('updated_at').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data ? String(data.updated_at) : null;
}

export async function fetchRemote(userId: string): Promise<{ payload: unknown; version: string } | null> {
  const supabase = await getClient();
  const { data, error } = await supabase.from(TABLE).select('payload, updated_at').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data ? { payload: data.payload, version: String(data.updated_at) } : null;
}

/** Guarda solo si la nube sigue en la versión esperada. Devuelve null si otro dispositivo se adelantó. */
export async function pushRemote(userId: string, payload: AppState, expected: string | null): Promise<string | null> {
  const supabase = await getClient();
  const table = supabase.from(TABLE);
  const { data, error } = expected
    ? await table.update({ payload }).eq('user_id', userId).eq('updated_at', expected).select('updated_at')
    : await table.insert({ user_id: userId, payload }).select('updated_at');
  if (error) {
    if (error.code === '23505') return null;
    throw error;
  }
  return data?.[0] ? String(data[0].updated_at) : null;
}
