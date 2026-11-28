export type BusDto = {
  id: string;
  busTypeId: string;
  seatLayoutId: string;
  plateNumber: string;
  busName: string;
  status: string;
  busType?: { id: string; name: string; description?: string; isActive: boolean };
  seatLayout?: { id: string; name: string; totalSeats: number };
};
