import type { Types } from 'mongoose';

import { AppError } from '../../common/errors/app-error';
import {
  addMinutes,
  combineDateAndTime,
  formatDateOnly,
  parseDateOnly,
} from '../../common/utils/date';
import { parseId, parseRefId } from '../../common/utils/ids';
import { serializeSchedule } from '../../common/utils/serializers';
import { Bus } from '../../models/bus.model';
import { Route } from '../../models/route.model';
import { Trip } from '../../models/trip.model';
import { assertCrewMember, checkBusConflict, checkCrewConflict } from '../trips/conflicts';
import { generateOccurrences, type RecurrenceRule } from './recurrence';
import { schedulesRepository } from './repository';
import type {
  CreateScheduleInput,
  GenerateRangeInput,
  RecurrenceRuleInput,
  UpdateScheduleInput,
} from './schema';

function assertRule(rule: RecurrenceRuleInput): void {
  if (rule.type === 'WEEKLY' && (!rule.daysOfWeek || rule.daysOfWeek.length === 0)) {
    throw AppError.validation('التكرار الأسبوعي يحتاج أيام الأسبوع', [
      { field: 'recurrenceRule.daysOfWeek', message: 'مطلوب' },
    ]);
  }
  if (rule.type === 'MONTHLY' && (!rule.daysOfMonth || rule.daysOfMonth.length === 0)) {
    throw AppError.validation('التكرار الشهري يحتاج أيام الشهر', [
      { field: 'recurrenceRule.daysOfMonth', message: 'مطلوب' },
    ]);
  }
}

async function assertRefs(routeId: Types.ObjectId, busId: Types.ObjectId): Promise<void> {
  const [route, bus] = await Promise.all([
    Route.findById(routeId).lean(),
    Bus.findById(busId).lean(),
  ]);

  if (!route) {
    throw AppError.validation('المسار غير موجود', [{ field: 'routeId', message: 'معرّف غير موجود' }]);
  }
  if (!route.isActive) {
    throw AppError.validation('المسار معطّل', [{ field: 'routeId', message: 'معطّل' }]);
  }
  if (!bus) {
    throw AppError.validation('البولمان غير موجود', [{ field: 'busId', message: 'معرّف غير موجود' }]);
  }
  if (bus.status !== 'ACTIVE') {
    throw AppError.validation('البولمان غير متاح للتشغيل', [
      { field: 'busId', message: `الحالة ${bus.status}` },
    ]);
  }
}

async function validateCrewIds(
  driverId: Types.ObjectId | null | undefined,
  assistantId: Types.ObjectId | null | undefined,
): Promise<void> {
  if (driverId) await assertCrewMember(driverId, 'DRIVER', 'driverId');
  if (assistantId) await assertCrewMember(assistantId, 'ASSISTANT', 'assistantId');
}

export const schedulesService = {
  async list() {
    const schedules = await schedulesRepository.findMany();
    return schedules.map(serializeSchedule);
  },

  async get(id: string) {
    const schedule = await schedulesRepository.findById(parseId(id, 'الجدول').toString());
    if (!schedule) throw AppError.notFound('الجدول غير موجود');
    return serializeSchedule(schedule);
  },

  async create(input: CreateScheduleInput) {
    const routeId = parseRefId(input.routeId, 'routeId');
    const busId = parseRefId(input.busId, 'busId');
    const startDate = parseDateOnly(input.startDate);
    const endDate = parseDateOnly(input.endDate);

    if (endDate.getTime() < startDate.getTime()) {
      throw AppError.validation('تاريخ النهاية يجب أن يسبق تاريخ البداية', [
        { field: 'endDate', message: 'قبل تاريخ البداية' },
      ]);
    }

    assertRule(input.recurrenceRule);
    await assertRefs(routeId, busId);

    const driverId = input.driverId ? parseRefId(input.driverId, 'driverId') : null;
    const assistantId = input.assistantId ? parseRefId(input.assistantId, 'assistantId') : null;
    await validateCrewIds(driverId, assistantId);

    const schedule = await schedulesRepository.create({
      routeId,
      busId,
      departureTime: input.departureTime,
      durationMinutes: input.durationMinutes,
      recurrenceRule: input.recurrenceRule,
      startDate,
      endDate,
      price: input.price,
      driverId,
      assistantId,
      isActive: true,
    });

    return serializeSchedule(schedule);
  },

  async update(id: string, input: UpdateScheduleInput) {
    const schedule = await schedulesRepository.findById(parseId(id, 'الجدول').toString());
    if (!schedule) throw AppError.notFound('الجدول غير موجود');

    const routeId = input.routeId
      ? parseRefId(input.routeId, 'routeId')
      : (schedule.routeId as unknown as Types.ObjectId);
    const busId = input.busId
      ? parseRefId(input.busId, 'busId')
      : (schedule.busId as unknown as Types.ObjectId);

    const startDate = input.startDate ? parseDateOnly(input.startDate) : schedule.startDate;
    const endDate = input.endDate ? parseDateOnly(input.endDate) : schedule.endDate;
    if (endDate.getTime() < startDate.getTime()) {
      throw AppError.validation('تاريخ النهاية يجب أن يسبق تاريخ البداية', [
        { field: 'endDate', message: 'قبل تاريخ البداية' },
      ]);
    }

    const rule = (input.recurrenceRule ?? {
      type: schedule.recurrenceRule.type,
      daysOfWeek: schedule.recurrenceRule.daysOfWeek,
      daysOfMonth: schedule.recurrenceRule.daysOfMonth,
    }) as RecurrenceRuleInput;
    assertRule(rule);

    if (input.routeId || input.busId) await assertRefs(routeId, busId);

    const driverId =
      input.driverId === undefined
        ? (schedule.driverId as Types.ObjectId | null | undefined)
        : input.driverId
          ? parseRefId(input.driverId, 'driverId')
          : null;
    const assistantId =
      input.assistantId === undefined
        ? (schedule.assistantId as Types.ObjectId | null | undefined)
        : input.assistantId
          ? parseRefId(input.assistantId, 'assistantId')
          : null;
    if (input.driverId !== undefined || input.assistantId !== undefined) {
      await validateCrewIds(driverId, assistantId);
    }

    const updated = await schedulesRepository.updateById(id, {
      ...(input.routeId ? { routeId } : {}),
      ...(input.busId ? { busId } : {}),
      ...(input.departureTime ? { departureTime: input.departureTime } : {}),
      ...(input.durationMinutes !== undefined ? { durationMinutes: input.durationMinutes } : {}),
      ...(input.recurrenceRule ? { recurrenceRule: rule } : {}),
      ...(input.startDate ? { startDate } : {}),
      ...(input.endDate ? { endDate } : {}),
      ...(input.price !== undefined ? { price: input.price } : {}),
      ...(input.driverId !== undefined ? { driverId } : {}),
      ...(input.assistantId !== undefined ? { assistantId } : {}),
    });

    if (!updated) throw AppError.notFound('الجدول غير موجود');
    return serializeSchedule(updated);
  },

  async setStatus(id: string, isActive: boolean) {
    parseId(id, 'الجدول');
    const updated = await schedulesRepository.updateById(id, { isActive });
    if (!updated) throw AppError.notFound('الجدول غير موجود');
    return serializeSchedule(updated);
  },

  async preview(id: string, range: GenerateRangeInput) {
    return runGeneration(id, range, 'preview', undefined);
  },

  async generate(id: string, range: GenerateRangeInput, userId: string) {
    return runGeneration(id, range, 'generate', userId);
  },
};

export async function runGeneration(
  id: string,
  range: GenerateRangeInput,
  mode: 'preview' | 'generate',
  userId?: string,
) {
  const schedule = await schedulesRepository.findById(parseId(id, 'الجدول').toString());
  if (!schedule) throw AppError.notFound('الجدول غير موجود');

  const rule = schedule.recurrenceRule as RecurrenceRule;
  const occurrences = generateOccurrences(
    rule,
    schedule.startDate,
    schedule.endDate,
    parseDateOnly(range.from),
    parseDateOnly(range.to),
  );

  const willCreate: string[] = [];
  const created: string[] = [];
  const skippedDuplicates: string[] = [];
  const conflicts: { date: string; reason: string }[] = [];

  for (const occurrence of occurrences) {
    const dateStr = formatDateOnly(occurrence);
    const departureDateTime = combineDateAndTime(dateStr, schedule.departureTime);
    const arrivalDateTime = addMinutes(departureDateTime, schedule.durationMinutes);

    const duplicate = await Trip.exists({
      routeId: schedule.routeId,
      busId: schedule.busId,
      departureDateTime,
      status: { $ne: 'CANCELLED' },
    });
    if (duplicate) {
      skippedDuplicates.push(dateStr);
      continue;
    }

    const busConflict = await checkBusConflict(schedule.busId, departureDateTime, arrivalDateTime);
    if (busConflict) {
      conflicts.push({ date: dateStr, reason: 'BUS_CONFLICT' });
      continue;
    }

    if (schedule.driverId) {
      const crewConflict = await checkCrewConflict(
        schedule.driverId,
        departureDateTime,
        arrivalDateTime,
      );
      if (crewConflict) {
        conflicts.push({ date: dateStr, reason: 'DRIVER_CONFLICT' });
        continue;
      }
    }
    if (schedule.assistantId) {
      const crewConflict = await checkCrewConflict(
        schedule.assistantId,
        departureDateTime,
        arrivalDateTime,
      );
      if (crewConflict) {
        conflicts.push({ date: dateStr, reason: 'DRIVER_CONFLICT' });
        continue;
      }
    }

    if (mode === 'preview') {
      willCreate.push(dateStr);
      continue;
    }

    try {
      await Trip.create({
        routeId: schedule.routeId,
        busId: schedule.busId,
        departureDateTime,
        arrivalDateTime,
        price: schedule.price,
        driverId: schedule.driverId ?? null,
        assistantId: schedule.assistantId ?? null,
        scheduleId: schedule._id,
        createdBy: userId ?? null,
      });
      created.push(dateStr);
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        skippedDuplicates.push(dateStr);
      } else {
        throw error;
      }
    }
  }

  return mode === 'preview'
    ? { willCreate, skippedDuplicates, conflicts }
    : { created, skippedDuplicates, conflicts };
}
