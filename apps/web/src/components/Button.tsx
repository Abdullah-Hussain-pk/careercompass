/**
 * FILE: apps/web/src/components/Button.tsx
 * PURPOSE: The standard button used everywhere; shows a spinner while `busy`.
 * USED BY: Almost every page.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change button look -> CSS class `.button` in styles/components.css.
 *  - To change the spinner -> the LoaderCircle line below.
 */
import React from 'react';
import { LoaderCircle } from 'lucide-react';

/** Standard button. Pass `busy` to show a spinner and disable it. */
export function Button({
  children,
  className = '',
  busy = false,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button {...props} disabled={props.disabled || busy} className={`button ${className}`}>
      {busy ? <LoaderCircle size={17} className="spin" /> : null}
      {children}
    </button>
  );
}
