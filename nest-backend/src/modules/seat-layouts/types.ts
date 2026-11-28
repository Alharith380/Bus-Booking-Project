export type SeatLayoutDto = {
  id: string;
  name: string;
  busTypeId: string;
  pattern: string;
  rows: number;
  lastRowExtraSeats: number;
  totalSeats: number;
  seats?: {
    id: string;
    seatNumber: string;
    rowNumber: number;
    columnPosition: string;
    seatType: string;
    isActive: boolean;
  }[];
};
