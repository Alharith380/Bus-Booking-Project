import { Schedule } from '../models/schedule.model';
import { runGeneration } from '../modules/schedules/service';

export type GenerateTripsResult = {
  scheduleId: string;
  created?: string[];
  willCreate?: string[];
  skippedDuplicates: string[];
  conflicts: { date: string; reason: string }[];
};

/**
 * يولّد رحلات فعلية من كل الجداول الفعّالة داخل نطاق تاريخي.
 * لا يكتب شيئاً للرحلات المكررة أو المتعارضة، ويعيد تقريراً بذلك.
 */
export async function generateTripsForRange(
  from: string,
  to: string,
): Promise<GenerateTripsResult[]> {
  const schedules = await Schedule.find({ isActive: true }).select('_id').lean();

  const results: GenerateTripsResult[] = [];
  for (const schedule of schedules) {
    const result = await runGeneration(String(schedule._id), { from, to }, 'generate');
    results.push({ scheduleId: String(schedule._id), ...result });
  }

  return results;
}
