import type { ReactNode } from 'react';
import SectionScene, { type SceneId } from './SectionScene';

interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  centered?: boolean;
  scene?: SceneId;
  /** Lo más importante de la sección, dentro de la portada. */
  children?: ReactNode;
}

export default function PageHeader({ title, subtitle, action, centered = false, scene, children }: PageHeaderProps) {
  if (!scene && !children) {
    return (
      <header className={`mb-7 flex flex-col gap-4 lg:justify-between ${centered ? 'items-center text-center lg:items-center' : 'lg:flex-row lg:items-end'}`}>
        <div className={`min-w-0 ${centered ? 'w-full' : ''}`}>
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{subtitle}</p>}
        </div>
        {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
      </header>
    );
  }
  return (
    <header className="page-banner night-panel mb-6">
      <div className={`page-banner-top ${scene ? 'has-scene' : ''}`}>
        <h1>{title}</h1>
        <div className="page-banner-text">
          {subtitle && <p className="outlook-soft max-w-md text-[15px] leading-relaxed">{subtitle}</p>}
          {action && <div className="mt-5 flex flex-wrap items-center gap-2">{action}</div>}
        </div>
        {scene && <SectionScene scene={scene} />}
      </div>
      {children && <div className="page-banner-extra">{children}</div>}
    </header>
  );
}
