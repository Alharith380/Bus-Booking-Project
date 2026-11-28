import mongoose, { Types } from 'mongoose';

import { AppError } from '../errors/app-error';

/** معرّف في المسار: غير الصالح يُعامَل كعنصر غير موجود */
export function parseId(id: string, label = 'العنصر'): Types.ObjectId {
  if (!mongoose.isValidObjectId(id)) {
    throw AppError.notFound(`${label} غير موجود`);
  }
  return new Types.ObjectId(id);
}

/** معرّف داخل body/query: غير الصالح خطأ تحقق */
export function parseRefId(id: string, field: string): Types.ObjectId {
  if (!mongoose.isValidObjectId(id)) {
    throw AppError.validation(`الحقل ${field} غير صحيح`, [{ field, message: 'معرّف غير صالح' }]);
  }
  return new Types.ObjectId(id);
}

export function objectIdString(value: unknown): string {
  return String(value);
}
