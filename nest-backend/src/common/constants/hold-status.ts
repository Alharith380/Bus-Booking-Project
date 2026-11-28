export const HOLD_STATUSES = ['ACTIVE', 'RELEASED', 'EXPIRED', 'CONVERTED'] as const;
export type HoldStatus = (typeof HOLD_STATUSES)[number];
