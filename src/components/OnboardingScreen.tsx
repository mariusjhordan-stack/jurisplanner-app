import { useRef, useState } from 'react';
import { useApp, useAppActions } from '../context/AppContext';
import { THEMES, type ThemeId } from '../data/temas';
import { parseBackup } from '../store/storage';
import { getEmblem, isLawCareer } from '../utils/career';
import { parseCourseList } from '../utils/courses';
import { GRADING_PRESETS } from '../utils/grading';
import type { CloudController } from '../hooks/useCloudSync';
import GoogleButton from './GoogleButton';
import CampusScene from './CampusScene';
import ProfileFields, { type Profile } from './ProfileFields';

const TITLES = ['Hazlo tuyo', 'Tus cursos', 'Tu estilo'];

export default function OnboardingScreen({ cloud }: { cloud: CloudController }) {
  const { activeTheme } = useApp();
  const { updateSettings, setOnboardingDone, addTags, replaceAppData } = useAppActions();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<Profile>({ name: '', career: '', legalTools: false });
  const [courses, setCourses] = useState('');
  const [scale, setScale] = useState<(typeof GRADING_PRESETS)[number]>(GRADING_PRESETS[0]);
  const [error, setError] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const parsed = parseCourseList(courses, null);
  // Las ventanas se encienden a medida que se completa el perfil.
  const progress = (profile.name.trim() ? 0.25 : 0) + (profile.career.trim() ? 0.25 : 0) + (parsed.length ? 0.25 : 0) + (step === 2 ? 0.25 : 0);

  const change = (next: Profile) => setProfile(next.career === profile.career ? next : { ...next, legalTools: isLawCareer(next.career) });
  const goTo = (next: number) => {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  };

  const finish = () => {
    updateSettings({ ...profile, name: profile.name.trim(), career: profile.career.trim(), gradingScaleMax: scale.max, passingGrade: scale.passing });
    if (parsed.length) addTags(parsed);
    setOnboardingDone();
    // Pide al navegador que no borre estos datos cuando le falte espacio.
    void navigator.storage?.persist?.().catch(() => undefined);
  };

  const restore = async (selected?: File) => {
    if (!selected) return;
    try {
      await replaceAppData({ ...parseBackup(JSON.parse(await selected.text())), onboardingDone: true });
    } catch {
      setError('Ese archivo no es una copia de JurisPlanner.');
    }
  };

  const pickTheme = (theme: ThemeId) => updateSettings({ theme, autoSeason: false, dailyTheme: false });

  return (
    <main className="app-shell flex min-h-screen items-center justify-center p-4 sm:p-8">
      <div className="card grid w-full max-w-4xl overflow-hidden !p-0 md:grid-cols-2">
        <div className="home-hero !rounded-none content-between">
          <div className="p-6 sm:p-8">
            <h1 className="!text-4xl">{profile.name.trim() ? `Hola, ${profile.name.trim()}` : 'Este es tu espacio'}</h1>
            <p className="outlook-soft mt-3 text-base leading-relaxed">Tus clases, tareas, notas y música en un solo lugar.</p>
          </div>
          <CampusScene days={6} theme={activeTheme} emblem={getEmblem(profile.career)} progress={progress} />
        </div>
        <form className="flex flex-col justify-center gap-5 p-6 sm:p-8 md:min-h-[36rem]" onSubmit={(event) => {
          event.preventDefault();
          if (step < 2) goTo(step + 1);
          else finish();
        }}>
          <div>
            <p className="text-sm text-muted">Paso {step + 1} de 3</p>
            <h2 ref={heading} tabIndex={-1} className="mt-1 text-2xl text-ink outline-none">{TITLES[step]}</h2>
          </div>

          {step === 0 && cloud.status !== 'off' && (cloud.email
            ? <p role="status" className="text-sm text-ink">Entraste con {cloud.email}. Tus datos se guardarán en la nube.</p>
            : <GoogleButton onClick={() => { cloud.signInWithGoogle().catch(() => setError('No se pudo abrir Google. Revisa tu conexión.')); }} />)}
          {step === 0 && <ProfileFields value={profile} onChange={change} />}

          {step === 1 && (
            <>
              <label className="field-label !mb-0">Escribe un curso por línea
                <textarea className="input-field mt-2 min-h-36 !font-normal" value={courses} placeholder={'Estadística, 4\nRedacción académica, 3'} onChange={(event) => setCourses(event.target.value)} />
                <span className="mt-1 block text-sm font-normal text-muted">{parsed.length ? `Se crearán ${parsed.length === 1 ? '1 curso' : `${parsed.length} cursos`}.` : 'Si quieres, pon los créditos después de una coma.'}</span>
              </label>
              <fieldset>
                <legend className="field-label">¿Sobre cuánto te califican?</legend>
                <div className="flex flex-wrap gap-2">
                  {GRADING_PRESETS.map((preset) => <button key={preset.max} type="button" className="choice" aria-pressed={scale.max === preset.max} onClick={() => setScale(preset)}>Sobre {preset.max}</button>)}
                </div>
                <p className="mt-2 text-sm text-muted">Se aprueba con {scale.passing}. Puedes cambiarlo en Ajustes.</p>
              </fieldset>
            </>
          )}

          {step === 2 && (
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Tema">
              {THEMES.map((theme) => (
                <button key={theme.id} type="button" data-palette={theme.id} className="theme-pick" aria-pressed={activeTheme === theme.id} onClick={() => pickTheme(theme.id)}>
                  <i aria-hidden="true" /><span>{theme.name}</span>
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {step > 0 && <button type="button" className="btn-secondary" onClick={() => goTo(step - 1)}>Atrás</button>}
            {step < 2 && <button type="submit" className="btn-primary flex-1">Siguiente</button>}
            <button type={step === 2 ? 'submit' : 'button'} className={step === 2 ? 'btn-primary flex-1' : 'btn-secondary'} onClick={step === 2 ? undefined : finish}>Entrar a mi espacio</button>
          </div>
          <p className="text-sm leading-relaxed text-muted">
            Todo es opcional{cloud.email ? '' : ' y se guarda solo en este navegador'}.{' '}
            <button type="button" className="font-medium text-primary underline underline-offset-4" onClick={() => file.current?.click()}>Ya tengo una copia</button>
          </p>
          <input ref={file} type="file" accept="application/json,text/plain,.json,.txt" className="hidden" aria-label="Archivo de copia" onChange={(event) => void restore(event.currentTarget.files?.[0])} />
          {error && <p role="alert" className="text-sm text-ink">{error}</p>}
        </form>
      </div>
    </main>
  );
}
