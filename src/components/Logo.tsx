import { Orbit } from 'lucide-react';

type LogoProps = {
  compact?: boolean;
};

export function Logo({ compact = false }: LogoProps) {
  return (
    <div className={`brand ${compact ? 'brand-compact' : ''}`} aria-label="Axiom">
      <span className="brand-mark"><Orbit strokeWidth={1.8} /></span>
      {!compact && (
        <span className="brand-type">
          <strong>axiom</strong>
          <small>SCIENCE, UNCOVERED</small>
        </span>
      )}
    </div>
  );
}
