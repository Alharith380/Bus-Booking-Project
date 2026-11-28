import bcrypt from 'bcryptjs';
import { Schema, model } from 'mongoose';

import { ROLES, type Role } from '../common/constants/roles';

export interface IUser {
  fullName: string;
  phone: string;
  email?: string;
  password?: string;
  role: Role;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true, unique: true, index: true },
    email: { type: String, trim: true, lowercase: true },
    // اختياري: زبون الاستقبال يُنشأ بلا كلمة سر ولا يستطيع الدخول
    password: { type: String, select: false },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.CUSTOMER, index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password') || !this.password) {
    next();
    return;
  }
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

export const User = model<IUser>('User', userSchema);
