export type TripDto = {
  id: string;
  status: string;
  origin?: { id: string; name: string };
  destination?: { id: string; name: string };
  departureDateTime?: string;
  arrivalDateTime?: string;
  price: number;
  bus: { busName?: string; busType?: string };
  availableSeats: number;
  totalSeats: number;
  routeId: string;
  busId: string;
  driver?: { id: string; fullName: string };
  assistant?: { id: string; fullName: string };
};

export type TripSeatDto = {
  seatId: string;
  seatNumber: string;
  rowNumber: number;
  columnPosition: string;
  seatType: string;
  state: 'AVAILABLE' | 'HELD' | 'BOOKED';
  heldByMe: boolean;
  isActive: boolean;
};
