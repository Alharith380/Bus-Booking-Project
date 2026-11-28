/**
 * سياسة الاسترداد المتفق عليها (العقد §1):
 * - 100% قبل 24 ساعة أو أكثر من الانطلاق.
 * - 50% قبل 6 ساعات أو أكثر.
 * - لا استرداد بعد ذلك.
 *
 * الدالة نقية وقابلة للاختبار؛ تعتمد على المبلغ المدفوع فعلياً لا على سعر الرحلة.
 */
export type RefundPolicyResult = {
  allowed: boolean;
  refundPercent: number;
  refundAmount: number;
};

export function computeRefund(
  departureDateTime: Date,
  paidAmount: number,
  now: Date = new Date(),
): RefundPolicyResult {
  const hoursUntilDeparture = (departureDateTime.getTime() - now.getTime()) / 3_600_000;

  if (hoursUntilDeparture < 0) {
    return { allowed: false, refundPercent: 0, refundAmount: 0 };
  }

  const refundPercent = hoursUntilDeparture >= 24 ? 100 : hoursUntilDeparture >= 6 ? 50 : 0;
  const refundAmount = Math.round((Math.max(0, paidAmount) * refundPercent) / 100);

  return { allowed: true, refundPercent, refundAmount };
}
