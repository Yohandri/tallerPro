import { Link } from 'react-router-dom';

interface ComingSoonPageProps {
  title: string;
  description: string;
  icon: string;
}

export function ComingSoonPage({ title, description, icon }: ComingSoonPageProps) {
  return (
    <main className="flex-1 w-full max-w-3xl mx-auto px-page-margin py-gutter-xl flex flex-col justify-center">
      <section className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
        <div className="w-16 h-16 rounded-md bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center">
          <span className="material-symbols-outlined text-[32px] text-accent" aria-hidden="true">
            {icon}
          </span>
        </div>
        <h1 className="font-headline text-headline-lg text-dark-on-surface">{title}</h1>
        <p className="font-body text-body-lg text-dark-on-surface-variant max-w-md">
          {description}
        </p>
        <Link
          to="/dashboard"
          className="inline-flex items-center justify-center gap-gutter-sm min-h-12 px-gutter-lg rounded bg-dark-primary text-dark-on-primary font-label text-label-md hover:bg-accent/90 transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            dashboard
          </span>
          <span>Volver al Dashboard Operativo</span>
        </Link>
      </section>
    </main>
  );
}
