import mongoose from 'mongoose';
import { hashPassword } from '../utils/password.js';

const notificationPreferencesSchema = new mongoose.Schema({
  newExchangeRequests: { type: Boolean, default: true },
  requestResponses: { type: Boolean, default: true },
  newMemberSuggestions: { type: Boolean, default: false },
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 80,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
  },
  password: {
    type: String,
    required: true,
    select: false,
  },
  passwordResetTokenHash: {
    type: String,
    select: false,
  },
  passwordResetExpiresAt: {
    type: Date,
    select: false,
  },
  tokenVersion: {
    type: Number,
    default: 0,
    select: false,
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  bio: {
    type: String,
    trim: true,
    maxlength: 300,
    default: '',
  },
  location: {
    type: String,
    trim: true,
    maxlength: 100,
    default: '',
  },
  avatarColor: {
    type: String,
    enum: ['bg-indigo-600', 'bg-emerald-600', 'bg-amber-600', 'bg-rose-600', 'bg-sky-600', 'bg-orange-600'],
    default: 'bg-indigo-600',
  },
  notificationPreferences: {
    type: notificationPreferencesSchema,
    default: () => ({}),
  },
}, {
  timestamps: { createdAt: 'joinedAt', updatedAt: true },
  toJSON: {
    transform(_doc, ret) {
      ret.id = ret._id.toString();
      delete ret._id;
      delete ret.__v;
      delete ret.password;
      delete ret.tokenVersion;
      delete ret.passwordResetTokenHash;
      delete ret.passwordResetExpiresAt;
      delete ret.updatedAt;
      return ret;
    },
  },
});

userSchema.index({ name: 'text' });
userSchema.index({ joinedAt: -1, _id: -1 });
userSchema.index({ isActive: 1, joinedAt: -1, _id: -1 });
userSchema.index({ passwordResetTokenHash: 1 }, { sparse: true });

userSchema.pre('save', async function hashPasswordBeforeSave() {
  if (!this.isModified('password')) return;
  this.password = await hashPassword(this.password);
});

export default mongoose.model('User', userSchema);
