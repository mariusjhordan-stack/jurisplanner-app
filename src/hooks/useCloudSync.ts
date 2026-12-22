import { useCallback, useEffect, useRef, useState } from 'react';
import { parseSavedData } from '../api';
import { useApp, useAppActions } from '../context/AppContext';
import { getDefaultState } from '../store/storage';
import type { AppState } from '../types';
import {
  cloudEnabled, decideSync, fetchRemote, fetchRemoteVersion, fingerprint, getClient, pushRemote, readMeta, writeMeta,
} from '../utils/cloud';

export type CloudStatus = 'off' | 'signed-out' | 'syncing' | 'synced' | 'offline' | 'conflict' | 'error';

function isEmptySpace(state: AppState): boolean {
  const empty = getDefaultState();
  return (Object.keys(empty) as (keyof AppState)[])
    .filter((key) => Array.isArray(empty[key]) && key !== 'frases')
    .every((key) => (state[key] as unknown[]).length === 0) && Object.keys(state.dayNotes).length === 0;
}

export default function useCloudSync() {
  const { state, appReady, loadError } = useApp();
  const { replaceAppData } = useAppActions();
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [status, setStatus] = useState<CloudStatus>(cloudEnabled ? 'signed-out' : 'off');
  const stateRef = useRef(state);
  const busy = useRef(false);
  const again = useRef(false);
  const userId = user?.id ?? null;
  const ready = appReady && !loadError;

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (!cloudEnabled) return undefined;
    let active = true;
    let unsubscribe = () => {};
    void getClient().then((supabase) => {
      if (!active) return;
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        const next = session?.user;
        setUser((current) => (next?.id === current?.id ? current : next ? { id: next.id, email: next.email ?? '' } : null));
        if (!next) setStatus('signed-out');
      });
      unsubscribe = () => data.subscription.unsubscribe();
    }).catch((error: unknown) => {
      console.error('No se pudo iniciar la nube.', error);
      if (active) setStatus('error');
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const push = useCallback(async (id: string, expected: string | null) => {
    const sent = stateRef.current;
    const version = await pushRemote(id, sent, expected);
    if (!version) {
      again.current = true;
      return;
    }
    writeMeta({ userId: id, base: version, snapshot: fingerprint(sent) });
  }, []);

  const pull = useCallback(async (id: string) => {
    const before = stateRef.current;
    const remote = await fetchRemote(id);
    if (!remote) return;
    const next = parseSavedData(JSON.stringify(remote.payload), []);
    // Si se editó algo mientras llegaban los datos, se decide de nuevo en vez de pisarlo.
    if (stateRef.current !== before) {
      again.current = true;
      return;
    }
    await replaceAppData(next);
    stateRef.current = next;
    writeMeta({ userId: id, base: remote.version, snapshot: fingerprint(next) });
  }, [replaceAppData]);

  const run = useCallback(async (choice?: 'local' | 'cloud') => {
    if (!userId || !ready) return;
    if (busy.current) {
      again.current = true;
      return;
    }
    busy.current = true;
    try {
      let attempts = 0;
      do {
        again.current = false;
        attempts += 1;
        const remoteVersion = await fetchRemoteVersion(userId);
        const step = choice === 'cloud' ? 'pull' : choice === 'local' ? 'push' : decideSync({
          meta: readMeta(),
          userId,
          remoteVersion,
          local: fingerprint(stateRef.current),
          localIsEmpty: isEmptySpace(stateRef.current),
        });
        if (step === 'conflict') {
          setStatus('conflict');
          return;
        }
        if (step !== 'none') setStatus('syncing');
        if (step === 'push') await push(userId, remoteVersion);
        if (step === 'pull') await pull(userId);
        choice = undefined;
      } while (again.current && attempts < 4);
      setStatus(again.current ? 'syncing' : 'synced');
    } catch (error) {
      console.error('No se pudo sincronizar.', error);
      setStatus(navigator.onLine ? 'error' : 'offline');
    } finally {
      busy.current = false;
    }
  }, [pull, push, ready, userId]);

  // Tras cada cambio local, espera un momento y sube.
  useEffect(() => {
    if (!userId || !ready) return undefined;
    const timer = window.setTimeout(() => void run(), 1500);
    return () => window.clearTimeout(timer);
  }, [ready, run, state, userId]);

  useEffect(() => {
    if (!userId) return undefined;
    const sync = () => {
      if (document.visibilityState === 'visible') void run();
    };
    window.addEventListener('online', sync);
    document.addEventListener('visibilitychange', sync);
    const timer = window.setInterval(sync, 60_000);
    return () => {
      window.removeEventListener('online', sync);
      document.removeEventListener('visibilitychange', sync);
      window.clearInterval(timer);
    };
  }, [run, userId]);

  const signInWithGoogle = useCallback(async () => {
    const supabase = await getClient();
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
    if (error) throw error;
  }, []);

  const sendCode = useCallback(async (email: string) => {
    const supabase = await getClient();
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
    if (error) throw error;
  }, []);

  const verifyCode = useCallback(async (email: string, token: string) => {
    const supabase = await getClient();
    const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    const supabase = await getClient();
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
  }, []);

  return {
    status,
    email: user?.email ?? '',
    sync: () => void run(),
    resolve: (choice: 'local' | 'cloud') => void run(choice),
    signInWithGoogle,
    sendCode,
    verifyCode,
    signOut,
  };
}

export type CloudController = ReturnType<typeof useCloudSync>;
