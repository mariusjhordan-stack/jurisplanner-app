import type { ReactNode } from 'react';
import DueMoon from './DueMoon';

/** Estado vacío: un trozo de noche que invita a empezar. */
export default function EmptyScene({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="night-panel empty-scene">
      <DueMoon lit={0.3} size={88} />
      <div className="min-w-0">
        <h2 className="text-2xl sm:text-3xl">{title}</h2>
        <p className="outlook-soft mt-2 max-w-md text-[15px] leading-relaxed">{children}</p>
        {action && <div className="mt-5 flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  );
}
