/**
 * FILE: apps/web/src/components/EmptyState.tsx
 * PURPOSE: Friendly "nothing here yet" box with a compass icon, title, message and optional action button.
 * USED BY: Pages with lists that can be empty.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the icon -> the <Compass /> line.
 *  - Look is in CSS class `.empty` (styles/components.css).
 */
import { type ReactNode } from 'react';
import { Compass } from 'lucide-react';

/** Message box for empty lists, with an optional `action` button. */
export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <Compass size={36} />
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  );
}
