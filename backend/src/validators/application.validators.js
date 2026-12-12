import { z } from 'zod'
import {
  APPLICATION_SORT_FIELDS,
  APPLICATION_STATUSES,
} from '../constants/applicationStatus.js'

const dateSchema = z.union([
  z.iso.date().transform((value) => new Date(`${value}T00:00:00.000Z`)),
  z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
])

const companyNameSchema = z
  .string()
  .trim()
  .min(1, 'Company name is required.')
  .max(120, 'Company name must be 120 characters or fewer.')

const jobRoleSchema = z
  .string()
  .trim()
  .min(1, 'Job role is required.')
  .max(120, 'Job role must be 120 characters or fewer.')

const notesSchema = z
  .string()
  .trim()
  .max(5000, 'Notes must be 5000 characters or fewer.')

const applicationFields = {
  companyName: companyNameSchema,
  jobRole: jobRoleSchema,
  status: z.enum(APPLICATION_STATUSES),
  applicationDate: dateSchema,
  interviewDate: dateSchema.nullable(),
  notes: notesSchema,
}

export const createApplicationSchema = z.object({
  ...applicationFields,
  status: applicationFields.status.default('Applied'),
  applicationDate: dateSchema.optional(),
  interviewDate: dateSchema.nullable().optional(),
  notes: notesSchema.optional(),
})

export const updateApplicationSchema = z
  .object(applicationFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one application field must be provided.',
  })

export const listApplicationsQuerySchema = z.object({
  search: z.string().trim().max(100, 'Search must be 100 characters or fewer.').optional(),
  status: z.enum(APPLICATION_STATUSES).optional(),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sortBy: z.enum(APPLICATION_SORT_FIELDS).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})
