export type BookingSummaryDto = {
  id: string;
  bookingReference: string;
  status: string;
  paymentStatus: string;
  totalPrice: number;
  paidAmount?: number;
  refundAmount?: number;
  expiresAt?: string;
  createdAt?: string;
  trip?: {
    id: string;
    origin?: string;
    destination?: string;
    departureDateTime?: string;
  };
  seats: { seatNumber: string; passengerName: string; seatPrice: number }[];
};

export type BookingDetailDto = BookingSummaryDto & {
  customerId?: string;
  cancellationReason?: string;
  passengers: {
    seatId: string;
    seatNumber: string;
    passengerName: string;
    passengerPhone?: string;
    passengerDocument?: string;
    seatPrice: number;
    boardingStatus: string;
    boardedAt?: string;
  }[];
};
