import { useState } from 'react';
import { useApp, useAppActions } from '../context/AppContext';
import { getEmblem, isLawCareer } from '../utils/career';
import CampusScene from './CampusScene';
import ProfileFields, { type Profile } from './ProfileFields';

export default function OnboardingScreen() {
  const { activeTheme } = useApp();
  const { updateSettings, setOnboardingDone } = useAppActions();
  const [profile, setProfile] = useState<Profile>({ name: '', career: '', legalTools: false });
  // Las ventanas se encienden a medida que se completa el perfil.
  const progress = (profile.name.trim() ? 0.5 : 0) + (profile.career.trim() ? 0.5 : 0);

  const change = (next: Profile) => setProfile(next.career === profile.career ? next : { ...next, legalTools: isLawCareer(next.career) });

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
        <form className="flex flex-col justify-center gap-5 p-6 sm:p-8" onSubmit={(event) => {
          event.preventDefault();
          updateSettings({ ...profile, name: profile.name.trim(), career: profile.career.trim() });
          setOnboardingDone();
        }}>
          <h2 className="text-2xl text-ink">Hazlo tuyo</h2>
          <ProfileFields value={profile} onChange={change} />
          <button type="submit" className="btn-primary">Entrar a mi espacio</button>
          <p className="text-sm text-muted">Puedes dejarlo en blanco y cambiarlo cuando quieras en Ajustes.</p>
        </form>
      </div>
    </main>
  );
}
