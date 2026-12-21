/**
 * FILE: apps/web/src/components/StatCard.tsx
 * PURPOSE: Small statistic tile (label, big number, description, coloured icon).
 * USED BY: Overview pages for all roles.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change tile colours -> pass `color` ("mint" etc.) and edit `.stat-icon.*` in styles/components.css.
 */
import { type ReactNode } from 'react';

/** Statistic tile: label, big value, small description and an icon. */
export function StatCard({
  label,
  value,
  description,
  icon: Icon,
  color = 'mint',
}: {
  label: string;
  value: ReactNode;
  description: string;
  icon: any;
  color?: string;
}) {
  return (
    <div className="stat-card">
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{description}</small>
      </div>
      <span className={`stat-icon ${color}`}>
        <Icon size={21} />
      </span>
    </div>
  );
}
