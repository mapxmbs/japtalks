import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

interface JaptalksPlaceholderPageProps {
  title: string;
  description: string;
}

export function JaptalksPlaceholderPage({ title, description }: JaptalksPlaceholderPageProps) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-card sm:p-10">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-japhub-gray-medium transition-colors hover:text-japhub-gray-dark"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={2} />
        Voltar ao início
      </Link>
      <h1 className="font-display text-xl font-bold text-japhub-gray-dark">{title}</h1>
      <p className="mt-2 max-w-lg text-sm leading-relaxed text-japhub-gray-medium">{description}</p>
      <p className="mt-6 text-xs font-medium uppercase tracking-widest text-japhub-gray-medium">
        Em desenvolvimento
      </p>
    </div>
  );
}
