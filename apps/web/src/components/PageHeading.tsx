/**
 * FILE: apps/web/src/components/PageHeading.tsx
 * PURPOSE: Standard page title block: small uppercase eyebrow, big title, optional description and action button.
 * USED BY: Every page.
 *
 * HOW TO CHANGE (quick edits):
 *  - To restyle all page titles -> CSS `.page-heading` and `.eyebrow` (styles/components.css).
 *  - To change one page's title -> edit the `title=` / `eyebrow=` props where the page uses <PageHeading>.
 */
import { type ReactNode } from 'react';

/** Title area at the top of a page (eyebrow, title, description, action). */
export function PageHeading({
  eyebrow,
  title,
  children,
  action,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h1>{title}</h1>
        {children ? <p>{children}</p> : null}
      </div>
      {action}
    </div>
  );
}
