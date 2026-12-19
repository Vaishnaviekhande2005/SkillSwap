import { z } from 'zod';
import { CATEGORIES, LEVELS } from '../utils/skillOptions.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Must be a valid ID');

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().trim().transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.email().trim().transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.email().trim().transform((value) => value.toLowerCase()),
});

export const resetPasswordSchema = z.object({
  token: z.string().regex(/^[a-f\d]{64}$/i, 'Invalid or expired reset link'),
  newPassword: z.string().min(8).max(128),
});

export const adminLoginSchema = loginSchema;

const adminPaginationSchema = {
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).default(''),
};

export const adminUsersQuerySchema = z.object({
  ...adminPaginationSchema,
  status: z.enum(['all', 'active', 'inactive']).default('all'),
});

export const adminSkillsQuerySchema = z.object({
  ...adminPaginationSchema,
  status: z.enum(['all', 'listed', 'archived']).default('all'),
});

export const adminRequestsQuerySchema = z.object({
  page: adminPaginationSchema.page,
  limit: adminPaginationSchema.limit,
  status: z.enum(['all', 'pending', 'accepted', 'rejected']).default('all'),
});

export const adminAccountStatusSchema = z.object({
  isActive: z.boolean(),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(300).optional(),
  location: z.string().trim().max(100).optional(),
  avatarColor: z.enum(['bg-indigo-600', 'bg-emerald-600', 'bg-amber-600', 'bg-rose-600', 'bg-sky-600', 'bg-orange-600']).optional(),
}).refine((value) => Object.keys(value).length > 0, 'At least one profile field is required');

export const notificationPreferencesSchema = z.object({
  newExchangeRequests: z.boolean().optional(),
  requestResponses: z.boolean().optional(),
  newMemberSuggestions: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, 'At least one notification preference is required');

export const skillSchema = z.object({
  title: z.string().trim().min(3).max(100),
  category: z.enum(CATEGORIES),
  level: z.enum(LEVELS),
  description: z.string().trim().min(20).max(2000),
});

export const requestSchema = z.object({
  skillId: objectId,
  message: z.string().trim().min(10).max(1000),
});

export const requestStatusSchema = z.object({
  status: z.enum(['accepted', 'rejected']),
});
