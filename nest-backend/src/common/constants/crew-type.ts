export const CREW_TYPES = ['DRIVER', 'ASSISTANT'] as const;
export type CrewType = (typeof CREW_TYPES)[number];
