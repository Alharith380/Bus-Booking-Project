export type BoardingTripDto = {
  tripId: string;
  origin?: string;
  destination?: string;
  departureDateTime: string | null;
  bus: { busName?: string; plateNumber?: string };
  totalPassengers: number;
  boarded: number;
};

export type BoardingManifestDto = {
  tripId: string;
  totalPassengers: number;
  boarded: number;
  passengers: {
    bookingId: string;
    bookingReference: string;
    bookingStatus: string;
    seatId: string;
    seatNumber: string;
    passengerName: string;
    boardingStatus: string;
    boardedAt: string | null;
  }[];
};
