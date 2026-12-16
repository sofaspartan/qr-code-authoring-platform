import { z } from 'zod'

export const registerSchema = z
  .object({
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    email: z.string().trim().email().max(254),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128)
      .regex(/[A-Za-z]/, 'Password must include a letter')
      .regex(/[0-9]/, 'Password must include a number'),
    confirmPassword: z.string(),
    acceptTerms: z.boolean(),
  })
  .refine((data) => data.acceptTerms === true, {
    message: 'You must accept the terms and privacy policy',
    path: ['acceptTerms'],
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
  remember: z.boolean().optional(),
})

export const recoverSchema = z
  .object({
    email: z.string().trim().email(),
    recoveryCode: z.string().trim().min(8).max(20),
    newPassword: z
      .string()
      .min(8)
      .max(128)
      .regex(/[A-Za-z]/)
      .regex(/[0-9]/),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

const stickerSchema = z.object({
  enabled: z.boolean(),
  text: z.string().max(40),
  style: z
    .union([z.enum(['tag', 'caption']), z.literal('pill')])
    .transform((value): 'tag' | 'caption' => (value === 'pill' ? 'tag' : value)),
  position: z.enum(['above', 'below', 'badge', 'circle', 'border', 'branded']),
  backgroundColor: z.string().max(40),
  textColor: z.string().max(40),
  fontScale: z.number().min(0.6).max(3).optional(),
  tagScale: z.number().min(0.6).max(2).optional(),
  gap: z.number().min(0).max(64).optional(),
  icon: z.string().max(40).optional(),
  iconPlacement: z.enum(['before', 'after']).optional(),
})

export const qrDesignSchema = z.object({
  foregroundColor: z.string().max(40),
  backgroundColor: z.string().max(40),
  eyeColor: z.string().max(40),
  transparentBackground: z.boolean().optional(),
  backgroundShape: z.enum(['square', 'rounded']).optional(),
  dotStyle: z.enum([
    'square',
    'rounded',
    'dots',
    'rounded-dots',
    'classy',
    'classy-rounded',
  ]),
  eyeStyle: z.enum(['square', 'extra-rounded', 'dot']),
  gradient: z
    .object({
      enabled: z.boolean(),
      startColor: z.string().max(40),
      endColor: z.string().max(40),
      direction: z.enum(['horizontal', 'vertical', 'diagonal']),
    })
    .optional(),
  logoEnabled: z.boolean().optional(),
  logoMode: z.enum(['upload', 'icon']).optional(),
  logoDataUrl: z
    .string()
    .max(750_000)
    .optional()
    .refine((v) => !v || v.startsWith('data:image/'), 'Logo must be an image data URL'),
  logoIcon: z.string().max(40).optional(),
  logoIconColor: z.string().max(40).optional(),
  logoAssetId: z.string().optional(),
  logoSize: z.number().min(0.1).max(0.35),
  logoBackground: z.string().max(40).optional(),
  sticker: stickerSchema.optional(),
  exportPadding: z.number().min(0).max(80),
})

export const createQrSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
  destinationUrl: z.string().trim().min(1).max(2048),
  design: qrDesignSchema.optional(),
  tags: z.array(z.string().max(40)).max(20).optional(),
  folderId: z.string().optional(),
})

export const updateQrSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  destinationUrl: z.string().trim().min(1).max(2048).optional(),
  design: qrDesignSchema.optional(),
  tags: z.array(z.string().max(40)).max(20).optional(),
  folderId: z.string().nullable().optional(),
  status: z.enum(['active', 'paused', 'archived']).optional(),
})

export const createStyleTemplateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  design: qrDesignSchema,
})

export const updateStyleTemplateSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  design: qrDesignSchema.optional(),
})

export const preferencesSchema = z.object({
  timezone: z.string().trim().min(1).max(80),
  dateFormat: z.string().trim().min(1).max(40),
  defaultExportFormat: z.enum(['png', 'svg', 'pdf', 'jpg']),
  analyticsRetentionDays: z.number().int().min(30).max(3650),
})

export const updateProfileSchema = z.object({
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  preferences: preferencesSchema.optional(),
})

const newPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[A-Za-z]/, 'Password must include a letter')
  .regex(/[0-9]/, 'Password must include a number')

export const accountActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('password'),
    currentPassword: z.string().min(1),
    newPassword: newPasswordSchema,
    confirmPassword: z.string(),
  }),
  z.object({
    action: z.literal('regenerate-recovery'),
    password: z.string().min(1),
  }),
  z.object({
    action: z.literal('acknowledge-recovery'),
  }),
])

export const folderWriteSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(240).optional(),
  color: z.string().trim().max(20).optional(),
})

export const assetCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  dataUrl: z
    .string()
    .max(750_000)
    .refine((value) => value.startsWith('data:image/'), 'Asset must be an image'),
})

export const exportCreateSchema = z.object({
  qrCodeId: z.string().min(1),
  format: z.enum(['png', 'svg', 'jpg', 'pdf']),
  fileName: z.string().trim().min(1).max(180),
})

export function parseBody<T>(
  raw: string | null,
  schema: z.ZodType<T>,
): { data: T } | { error: string; details: unknown } {
  if (!raw) return { error: 'Request body is required', details: null }
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return { error: 'Invalid JSON body', details: null }
  }
  const result = schema.safeParse(json)
  if (!result.success) {
    return {
      error: 'Validation failed',
      details: result.error.flatten(),
    }
  }
  return { data: result.data }
}
