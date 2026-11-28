export type PaymentDto = {
  id: string;
  bookingId: string;
  amount: number;
  method: string;
  type: string;
  parentPaymentId: string;
  createdBy: { id: string; fullName: string };
  reason: string;
  createdAt: string;
};
