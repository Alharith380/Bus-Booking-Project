export type CompanyInfoDto = {
  name: string;
  currency: string;
  holdMinutes: number;
  paymentDeadlineMinutes: number;
  refundPolicy: {
    fullRefundHours: number;
    halfRefundHours: number;
  };
};
