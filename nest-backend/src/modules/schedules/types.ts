export type ScheduleDto = {
  id: string;
  routeId: string;
  busId: string;
  departureTime: string;
  durationMinutes: number;
  recurrenceRule: {
    type: string;
    daysOfWeek?: number[];
    daysOfMonth?: number[];
  };
  startDate?: string;
  endDate?: string;
  price: number;
  isActive: boolean;
  driverId?: string;
  assistantId?: string;
};

export type ScheduleGenerationDto = {
  willCreate?: string[];
  created?: string[];
  skippedDuplicates: string[];
  conflicts: { date: string; reason: string }[];
};
