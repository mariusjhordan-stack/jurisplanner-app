import { useState, type FormEvent } from 'react';
import { Cloud, CloudOff } from 'lucide-react';
import { emailLogin } from '../utils/cloud';
import GoogleButton from './GoogleButton';
import type { CloudController, CloudStatus } from '../hooks/useCloudSync';

const STATUS_TEXT: Record<CloudStatus, string> = {
  off: 'Por ahora todo se guarda solo en este dispositivo.',
  'signed-out': 'Entra para tener tu espacio en todos tus dispositivos.',
  syncing: 'Guardando en la nube.',
  synced: 'Todo está guardado en la nube.',
  offline: 'Sin conexión. Se guardará en la nube cuando vuelva.',
  conflict: 'Este dispositivo y la nube tienen cambios distintos. Elige cuál conservar.',
  error: 'No se pudo guardar en la nube. Tus datos siguen en este dispositivo.',
};

export default function CloudCard({ cloud, onExport }: { cloud: CloudController; onExport: () => void }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const attempt = async (action: () => Promise<void>, message: string) => {
    setPending(true);
    setError('');
    try {
      await action();
    } catch (cause) {
      console.error(message, cause);
      setError(message);
    } finally {
      setPending(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (codeSent) {
      void attempt(async () => {
        await cloud.verifyCode(email.trim(), code.trim());
        setCodeSent(false);
        setCode('');
      }, 'El código no es válido o ya venció. Pide uno nuevo.');
    } else {
      void attempt(async () => {
        await cloud.sendCode(email.trim());
        setCodeSent(true);
      }, 'No se pudo enviar el código. Espera un minuto y vuelve a intentarlo.');
    }
  };

  const Icon = cloud.status === 'off' || cloud.status === 'offline' ? CloudOff : Cloud;
  return (
    <div className="card mb-4">
      <h3 className="flex items-center gap-2 text-sm font-medium text-ink"><Icon size={17} aria-hidden="true" /> Guardado en la nube</h3>
      <p role="status" className="mt-2 text-sm leading-relaxed text-muted">{STATUS_TEXT[cloud.status]}</p>

      {cloud.status !== 'off' && !cloud.email && (
        <div className="mt-4"><GoogleButton disabled={pending} onClick={() => void attempt(cloud.signInWithGoogle, 'No se pudo abrir Google. Revisa tu conexión.')} /></div>
      )}
      {cloud.status !== 'off' && !cloud.email && emailLogin && (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="block text-sm font-medium text-ink">
            Correo
            <input type="email" required autoComplete="email" value={email} disabled={codeSent} onChange={(event) => setEmail(event.target.value)} className="input-field mt-1.5" />
          </label>
          {codeSent && (
            <label className="block text-sm font-medium text-ink">
              Código que te llegó al correo
              <input inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(event) => setCode(event.target.value)} className="input-field mt-1.5" />
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={pending} className="btn-primary text-sm">{codeSent ? 'Entrar' : 'Enviarme un código'}</button>
            {codeSent && <button type="button" className="btn-secondary text-sm" onClick={() => setCodeSent(false)}>Cambiar correo</button>}
          </div>
        </form>
      )}

      {cloud.status === 'conflict' && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn-primary text-sm" onClick={() => cloud.resolve('cloud')}>Usar lo de la nube</button>
          <button type="button" className="btn-secondary text-sm" onClick={() => cloud.resolve('local')}>Usar lo de este dispositivo</button>
          <button type="button" className="btn-secondary text-sm" onClick={onExport}>Antes, exportar una copia</button>
        </div>
      )}

      {cloud.email && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="min-w-0 flex-1 truncate text-sm text-ink">{cloud.email}</span>
          {cloud.status !== 'conflict' && <button type="button" className="btn-secondary text-sm" onClick={cloud.sync}>Guardar ahora</button>}
          <button type="button" className="btn-secondary text-sm" disabled={pending} onClick={() => void attempt(cloud.signOut, 'No se pudo cerrar la sesión.')}>Cerrar sesión</button>
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-late">{error}</p>}
    </div>
  );
}
