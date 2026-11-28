import type { Types } from 'mongoose';

import { AppError } from '../../common/errors/app-error';
import { Driver } from '../../models/driver.model';
import { Trip } from '../../models/trip.model';

/**
 * واجهات التعارض الداخلية — ملك وحدة الرحلات (B1) ويستعملها جدول التكرار (B2).
 * كل الدوال تُعيد الرحلة المتعارضة أو null دون رمي، ما عدا validateCrewAssignment.
 */

export async function checkBusConflict(
  busId: Types.ObjectId | string,
  departureDateTime: Date,
  arrivalDateTime: Date,
  excludeTripId?: string,
) {
  const filter: Record<string, unknown> = {
    busId,
    status: 'SCHEDULED',
    departureDateTime: { $lt: arrivalDateTime },
    arrivalDateTime: { $gt: departureDateTime },
  };
  if (excludeTripId) filter._id = { $ne: excludeTripId };

  return Trip.findOne(filter).lean();
}

export async function checkCrewConflict(
  crewId: Types.ObjectId | string,
  departureDateTime: Date,
  arrivalDateTime: Date,
  excludeTripId?: string,
) {
  const filter: Record<string, unknown> = {
    $or: [{ driverId: crewId }, { assistantId: crewId }],
    status: 'SCHEDULED',
    departureDateTime: { $lt: arrivalDateTime },
    arrivalDateTime: { $gt: departureDateTime },
  };
  if (excludeTripId) filter._id = { $ne: excludeTripId };

  return Trip.findOne(filter).lean();
}

export async function assertCrewMember(
  crewId: Types.ObjectId,
  expectedType: 'DRIVER' | 'ASSISTANT',
  field: string,
): Promise<void> {
  const crew = await Driver.findById(crewId).lean();
  if (!crew) {
    throw AppError.validation('عضو الطاقم غير موجود', [{ field, message: 'معرّف غير موجود' }]);
  }
  if (!crew.isActive) {
    throw AppError.validation('عضو الطاقم معطّل ولا يمكن ربطه برحلة', [
      { field, message: 'معطّل' },
    ]);
  }
  if (crew.crewType !== expectedType) {
    throw AppError.validation(
      expectedType === 'DRIVER' ? 'السجل المحدد ليس سائقاً' : 'السجل المحدد ليس مساعداً',
      [{ field, message: `يجب أن يكون النوع ${expectedType}` }],
    );
  }
}

export async function validateCrewAssignment(
  driverId: Types.ObjectId | null | undefined,
  assistantId: Types.ObjectId | null | undefined,
  departureDateTime: Date,
  arrivalDateTime: Date,
  excludeTripId?: string,
): Promise<void> {
  if (driverId) {
    await assertCrewMember(driverId, 'DRIVER', 'driverId');
    const conflict = await checkCrewConflict(
      driverId,
      departureDateTime,
      arrivalDateTime,
      excludeTripId,
    );
    if (conflict) {
      throw new AppError('DRIVER_CONFLICT', 'السائق مشغول برحلة متداخلة', [
        { field: 'driverId', tripId: String(conflict._id) },
      ]);
    }
  }

  if (assistantId) {
    await assertCrewMember(assistantId, 'ASSISTANT', 'assistantId');
    const conflict = await checkCrewConflict(
      assistantId,
      departureDateTime,
      arrivalDateTime,
      excludeTripId,
    );
    if (conflict) {
      throw new AppError('DRIVER_CONFLICT', 'المساعد مشغول برحلة متداخلة', [
        { field: 'assistantId', tripId: String(conflict._id) },
      ]);
    }
  }
}
