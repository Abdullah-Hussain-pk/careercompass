/**
 * FILE: apps/web/src/lib/careerIcons.ts
 * PURPOSE: Chooses which icon represents a career, based on its category.
 * USED BY: components/CareerCard.tsx.
 *
 * HOW TO CHANGE (quick edits):
 *  - To use a different icon for a category -> change the icon in `careerIcon` (icons come from lucide-react).
 *  - To support a new category -> add another `c.category === '...'` branch.
 */
import { Code2, Palette, ChartNoAxesCombined, HeartHandshake, Building2 } from 'lucide-react';
import { type Career } from '../../../../packages/shared/index';

/** Returns the icon component for a career's category. */
export const careerIcon = (c: Career) =>
  c.category === 'Technology'
    ? Code2
    : c.category === 'Design and Media'
      ? Palette
      : c.category === 'People and Education'
        ? HeartHandshake
        : c.category === 'Business'
          ? Building2
          : ChartNoAxesCombined;
