export type ReportSummaryDto = {
  totalBookings: number;
  confirmed: number;
  cancelled: number;
  expired: number;
  revenue: number;
  occupancyRate: number;
};

export type BookingsReportRowDto = {
  key: string;
  label: string;
  count: number;
  revenue: number;
};
