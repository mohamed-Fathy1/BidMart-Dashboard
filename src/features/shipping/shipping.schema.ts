import { z } from 'zod'
import type { ShipmentStatus } from '@/types/api'

/**
 * The API accepts any status, but `OPEN` / `CREATION_FAILED` are ignored,
 * `READY_TO_SHIP` is useless and `CANCELLED` strands the parcel and its orders.
 */
export const MAPPABLE_STATUSES = [
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'HELD_AT_CUSTOMS',
  'DELIVERY_FAILED',
  'DELIVERED',
  'RETURNED_TO_SELLER',
] as const satisfies readonly ShipmentStatus[]

export type MappableStatus = (typeof MAPPABLE_STATUSES)[number]

export function isMappableStatus(status: ShipmentStatus): status is MappableStatus {
  return (MAPPABLE_STATUSES as readonly ShipmentStatus[]).includes(status)
}

/** A non-negative decimal typed as text, with at most `decimals` fraction digits and a floor of `min`. */
function decimalText(decimals: number, min: number, minKey: string) {
  const pattern = new RegExp(`^\\d+(\\.\\d{1,${decimals}})?$`)
  return z
    .string()
    .trim()
    .min(1, { message: 'shipping:validation.required' })
    .regex(pattern, { message: `shipping:validation.decimals_${decimals}` })
    .refine((v) => Number(v) >= min, { message: minKey })
}

export const weightDiscrepancySchema = z.object({
  chargedWeightKg: decimalText(3, 0.001, 'shipping:validation.weight_min'),
  amount: decimalText(2, 0.01, 'shipping:validation.amount_min'),
  note: z
    .string()
    .trim()
    .min(1, { message: 'shipping:validation.required' })
    .max(500, { message: 'shipping:validation.max_500' }),
})

export type WeightDiscrepancyValues = z.infer<typeof weightDiscrepancySchema>

export function resolveCaseSchema(orderTotal: number) {
  return z
    .object({
      refundToBuyer: decimalText(2, 0, 'shipping:validation.required'),
      refundToSeller: decimalText(2, 0, 'shipping:validation.required'),
      note: z
        .string()
        .trim()
        .min(1, { message: 'shipping:validation.required' })
        .max(2000, { message: 'shipping:validation.max_2000' }),
    })
    .superRefine((v, ctx) => {
      // The API has no upper limit, so the total is the only guard against overpaying.
      const cents = Math.round(Number(v.refundToBuyer) * 100) + Math.round(Number(v.refundToSeller) * 100)
      if (cents > Math.round(orderTotal * 100)) {
        ctx.addIssue({
          code: 'custom',
          path: ['refundToSeller'],
          message: 'shipping:validation.exceeds_order_total',
        })
      }
    })
}

export type ResolveCaseValues = z.infer<ReturnType<typeof resolveCaseSchema>>

export const statusMappingSchema = z.object({
  updateCode: z
    .string()
    .trim()
    .min(1, { message: 'shipping:validation.required' })
    .max(20, { message: 'shipping:validation.max_20' }),
  status: z.enum(MAPPABLE_STATUSES, { message: 'shipping:validation.status_required' }),
  description: z
    .string()
    .trim()
    .min(1, { message: 'shipping:validation.required' })
    .max(200, { message: 'shipping:validation.max_200' }),
})

export type StatusMappingValues = z.infer<typeof statusMappingSchema>

export const CREDENTIAL_LIMITS = {
  username: 200,
  password: 200,
  accountNumber: 50,
  accountPin: 50,
  accountEntity: 10,
  accountCountryCode: 2,
} as const

export type CredentialField = keyof typeof CREDENTIAL_LIMITS

export const CREDENTIAL_FIELDS = Object.keys(CREDENTIAL_LIMITS) as CredentialField[]

export const aramexAccountSchema = z
  .object({
    environment: z.enum(['TEST', 'LIVE'], { message: 'shipping:validation.environment_required' }),
    username: z.string(),
    password: z.string(),
    accountNumber: z.string(),
    accountPin: z.string(),
    accountEntity: z.string(),
    accountCountryCode: z.string(),
  })
  .superRefine((v, ctx) => {
    // Credentials are all-or-nothing: an empty block switches the environment only.
    const anyFilled = CREDENTIAL_FIELDS.some((f) => v[f].trim() !== '')
    if (!anyFilled) return
    for (const field of CREDENTIAL_FIELDS) {
      const value = v[field].trim()
      if (value === '') {
        ctx.addIssue({ code: 'custom', path: [field], message: 'shipping:validation.credentials_all_required' })
      } else if (field !== 'accountCountryCode' && value.length > CREDENTIAL_LIMITS[field]) {
        ctx.addIssue({ code: 'custom', path: [field], message: `shipping:validation.max_${CREDENTIAL_LIMITS[field]}` })
      }
    }
    const country = v.accountCountryCode.trim()
    if (country !== '' && !/^[A-Za-z]{2}$/.test(country)) {
      ctx.addIssue({ code: 'custom', path: ['accountCountryCode'], message: 'shipping:validation.country_code' })
    }
  })

export type AramexAccountValues = z.infer<typeof aramexAccountSchema>
