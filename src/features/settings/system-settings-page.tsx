import { useCallback, useEffect, type ComponentType, type ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import {
  AtSign,
  Camera,
  Clock,
  Ghost,
  Link,
  Loader2,
  Music2,
  Share2,
  TriangleAlert,
  Video,
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { PhoneNumberListField } from '@/components/shared/phone-number-list-field'
import { PageHeader } from '@/components/shared/page-header'
import { PERMISSIONS, usePermission } from '@/lib/permissions'
import { format } from '@/lib/format'
import { onFormEnterKeyDown } from '@/lib/form-enter-submit'
import { cn } from '@/lib/utils'
import { SettingsSectionNav } from '@/features/settings/settings-section-nav'
import { SETTINGS_SECTIONS, type SettingsSection } from '@/features/settings/settings-sections'
import {
  useSystemSettingsQuery,
  useUpdateSystemSettingsMutation,
} from '@/features/settings/settings.queries'
import type {
  PhoneEntry,
  SocialMediaLinks,
  SystemSettings,
} from '@/types/api'
import { sectionElementId, useSectionScroll } from '@/features/settings/use-section-scroll'
import type { UpdateSystemSettingsPatch } from '@/features/settings/settings.api'

const COUNTRY_CODE_REGEX = /^\+\d{1,4}$/
const DIGITS_REGEX = /^\d+$/

const phoneEntrySchema = z.object({
  country_code: z
    .string()
    .trim()
    .regex(COUNTRY_CODE_REGEX, { message: 'settings:validation.country_code_invalid' }),
  number: z
    .string()
    .trim()
    .min(1, { message: 'settings:validation.phone_digits_only' })
    .regex(DIGITS_REGEX, { message: 'settings:validation.phone_digits_only' }),
})

/** Mirrors class-validator `IsNumber({ maxDecimalPlaces })` on the PATCH DTO. */
function hasMaxDecimals(value: number, places: number): boolean {
  const [, fraction = ''] = String(value).split('.')
  return fraction.length <= places
}

function decimalNumber(min: number, places: number, minMessage: string) {
  return z
    .number({ message: minMessage })
    .min(min, { message: minMessage })
    .refine((v) => hasMaxDecimals(v, places), {
      message: `settings:validation.max_decimals_${places}`,
    })
}

function wholeNumber(min: number, message: string) {
  return z.number({ message }).int({ message }).min(min, { message })
}

const urlOrEmpty = z
  .string()
  .trim()
  .refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), {
    message: 'settings:validation.url_invalid',
  })

const schema = z.object({
  dollar_to_riyal_rate: z
    .number({ message: 'settings:validation.rate_min' })
    .min(1, { message: 'settings:validation.rate_min' }),
  order_commission_percentage: z
    .number({ message: 'settings:validation.commission_range' })
    .min(0, { message: 'settings:validation.commission_range' })
    .max(100, { message: 'settings:validation.commission_range' }),
  referral_amount_sar: z
    .number({ message: 'settings:validation.min_positive' })
    .min(1, { message: 'settings:validation.min_positive' }),
  min_liquidation_amount_sar: z
    .number({ message: 'settings:validation.min_positive' })
    .min(1, { message: 'settings:validation.min_positive' }),
  email: z
    .string()
    .trim()
    .refine((v) => v === '' || z.string().email().safeParse(v).success, {
      message: 'settings:validation.email_invalid',
    }),
  tax_percentage: z
    .number({ message: 'settings:validation.percentage_range' })
    .min(0, { message: 'settings:validation.percentage_range' })
    .max(100, { message: 'settings:validation.percentage_range' }),
  vat_registration_number: z
    .string()
    .trim()
    .max(50, { message: 'settings:validation.vat_max' }),
  flat_shipping_cost: z
    .number({ message: 'settings:validation.min_zero' })
    .min(0, { message: 'settings:validation.min_zero' }),
  standard_weight_band_kg: decimalNumber(0.001, 3, 'settings:validation.weight_min'),
  max_shipment_weight_kg: decimalNumber(0.001, 3, 'settings:validation.weight_min'),
  max_product_weight_kg: decimalNumber(0.001, 3, 'settings:validation.weight_min'),
  max_product_dimension_cm: decimalNumber(0.01, 2, 'settings:validation.dimension_min'),
  handling_deadline_hours: wholeNumber(1, 'settings:validation.whole_min_one'),
  offer_payment_window_hours: wholeNumber(1, 'settings:validation.whole_min_one'),
  order_payment_window_minutes: z
    .number({ message: 'settings:validation.min_positive' })
    .min(1, { message: 'settings:validation.min_positive' }),
  auction_payment_window_minutes: z
    .number({ message: 'settings:validation.min_positive' })
    .min(1, { message: 'settings:validation.min_positive' }),
  auction_payment_grace_minutes: wholeNumber(0, 'settings:validation.whole_min_zero'),
  buyer_unpaid_same_show_limit: wholeNumber(0, 'settings:validation.whole_min_zero'),
  buyer_unpaid_multi_show_limit: wholeNumber(0, 'settings:validation.whole_min_zero'),
  seller_cancel_same_show_limit: wholeNumber(0, 'settings:validation.whole_min_zero'),
  seller_cancel_multi_show_limit: wholeNumber(0, 'settings:validation.whole_min_zero'),
  giveaway_claim_deadline_hours: z
    .number({ message: 'settings:validation.min_positive' })
    .min(1, { message: 'settings:validation.min_positive' }),
  phone_numbers: z.array(phoneEntrySchema).min(1, { message: 'settings:validation.phone_required' }),
  whatsapp_numbers: z.array(phoneEntrySchema).min(1, { message: 'settings:validation.phone_required' }),
  social_media: z.object({
    twitter: urlOrEmpty,
    tiktok: urlOrEmpty,
    snapchat: urlOrEmpty,
    youtube: urlOrEmpty,
    instagram: urlOrEmpty,
    facebook: urlOrEmpty,
  }),
})

type SettingsForm = z.infer<typeof schema>

const DEACTIVATION_LIMIT_FIELDS = [
  'buyer_unpaid_same_show_limit',
  'buyer_unpaid_multi_show_limit',
  'seller_cancel_same_show_limit',
  'seller_cancel_multi_show_limit',
] as const satisfies ReadonlyArray<keyof SettingsForm>

/** Numeric fields whose dirty value is sent as-is. */
const NUMERIC_FIELDS = [
  'dollar_to_riyal_rate',
  'order_commission_percentage',
  'referral_amount_sar',
  'min_liquidation_amount_sar',
  'tax_percentage',
  'flat_shipping_cost',
  'standard_weight_band_kg',
  'max_shipment_weight_kg',
  'max_product_weight_kg',
  'max_product_dimension_cm',
  'handling_deadline_hours',
  'offer_payment_window_hours',
  'order_payment_window_minutes',
  'auction_payment_window_minutes',
  'auction_payment_grace_minutes',
  ...DEACTIVATION_LIMIT_FIELDS,
  'giveaway_claim_deadline_hours',
] as const satisfies ReadonlyArray<keyof SettingsForm & keyof SystemSettings>

/** Which section shows each field, so the section list can mark errors and unsaved changes. */
const FIELD_SECTION: Record<keyof SettingsForm, SettingsSection> = {
  dollar_to_riyal_rate: 'financial',
  order_commission_percentage: 'financial',
  referral_amount_sar: 'financial',
  min_liquidation_amount_sar: 'financial',
  tax_percentage: 'financial',
  vat_registration_number: 'financial',
  flat_shipping_cost: 'shipping',
  standard_weight_band_kg: 'shipping',
  max_shipment_weight_kg: 'shipping',
  max_product_weight_kg: 'shipping',
  max_product_dimension_cm: 'shipping',
  handling_deadline_hours: 'shipping',
  order_payment_window_minutes: 'payment_windows',
  auction_payment_window_minutes: 'payment_windows',
  auction_payment_grace_minutes: 'payment_windows',
  offer_payment_window_hours: 'payment_windows',
  giveaway_claim_deadline_hours: 'payment_windows',
  buyer_unpaid_same_show_limit: 'auto_deactivation',
  buyer_unpaid_multi_show_limit: 'auto_deactivation',
  seller_cancel_same_show_limit: 'auto_deactivation',
  seller_cancel_multi_show_limit: 'auto_deactivation',
  email: 'contact',
  phone_numbers: 'contact',
  whatsapp_numbers: 'contact',
  social_media: 'social',
}

/** Sections that own at least one of the given fields, in display order. */
function sectionsOf(fields: object): Set<SettingsSection> {
  const owners = new Set(
    Object.entries(fields)
      .filter(([, value]) => Boolean(value))
      .map(([key]) => FIELD_SECTION[key as keyof SettingsForm]),
  )
  return new Set(SETTINGS_SECTIONS.filter((section) => owners.has(section)))
}

const NUMBER_REGISTER = { valueAsNumber: true }

const SOCIAL_FIELDS: Array<keyof SocialMediaLinks> = [
  'twitter',
  'tiktok',
  'snapchat',
  'youtube',
  'instagram',
  'facebook',
]

const SOCIAL_ICONS: Record<keyof SocialMediaLinks, ComponentType<{ className?: string }>> = {
  twitter: AtSign,
  tiktok: Music2,
  snapchat: Ghost,
  youtube: Video,
  instagram: Camera,
  facebook: Share2,
}

function toDefaults(settings: SystemSettings): SettingsForm {
  return {
    dollar_to_riyal_rate: settings.dollar_to_riyal_rate,
    order_commission_percentage: settings.order_commission_percentage,
    referral_amount_sar: settings.referral_amount_sar,
    min_liquidation_amount_sar: settings.min_liquidation_amount_sar,
    email: settings.email ?? '',
    tax_percentage: settings.tax_percentage,
    vat_registration_number: settings.vat_registration_number ?? '',
    flat_shipping_cost: settings.flat_shipping_cost,
    standard_weight_band_kg: settings.standard_weight_band_kg,
    max_shipment_weight_kg: settings.max_shipment_weight_kg,
    max_product_weight_kg: settings.max_product_weight_kg,
    max_product_dimension_cm: settings.max_product_dimension_cm,
    handling_deadline_hours: settings.handling_deadline_hours,
    offer_payment_window_hours: settings.offer_payment_window_hours,
    order_payment_window_minutes: settings.order_payment_window_minutes,
    auction_payment_window_minutes: settings.auction_payment_window_minutes,
    auction_payment_grace_minutes: settings.auction_payment_grace_minutes,
    buyer_unpaid_same_show_limit: settings.buyer_unpaid_same_show_limit,
    buyer_unpaid_multi_show_limit: settings.buyer_unpaid_multi_show_limit,
    seller_cancel_same_show_limit: settings.seller_cancel_same_show_limit,
    seller_cancel_multi_show_limit: settings.seller_cancel_multi_show_limit,
    giveaway_claim_deadline_hours: settings.giveaway_claim_deadline_hours,
    phone_numbers: settings.phone_numbers.map((p) => ({ ...p })),
    whatsapp_numbers: settings.whatsapp_numbers.map((p) => ({ ...p })),
    social_media: {
      twitter: settings.social_media?.twitter ?? '',
      tiktok: settings.social_media?.tiktok ?? '',
      snapchat: settings.social_media?.snapchat ?? '',
      youtube: settings.social_media?.youtube ?? '',
      instagram: settings.social_media?.instagram ?? '',
      facebook: settings.social_media?.facebook ?? '',
    },
  }
}

function buildPatch(
  values: SettingsForm,
  dirty: Record<string, unknown>,
): UpdateSystemSettingsPatch {
  const patch: UpdateSystemSettingsPatch = {}
  for (const key of NUMERIC_FIELDS) {
    if (dirty[key]) patch[key] = values[key]
  }
  // Both columns are nullable; an emptied field clears the stored value.
  if (dirty.email) patch.email = values.email.trim() || null
  if (dirty.vat_registration_number)
    patch.vat_registration_number = values.vat_registration_number.trim() || null
  if (dirty.phone_numbers) patch.phone_numbers = values.phone_numbers
  if (dirty.whatsapp_numbers) patch.whatsapp_numbers = values.whatsapp_numbers
  if (dirty.social_media) {
    const cleaned: SocialMediaLinks = {}
    for (const key of SOCIAL_FIELDS) {
      const v = values.social_media[key]
      if (v && v.length > 0) cleaned[key] = v
    }
    patch.social_media = cleaned
  }
  return patch
}

function SystemSettingsSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
        <Skeleton className="h-9 w-full lg:h-56 lg:w-56 lg:shrink-0" />
        <Card className="flex-1">
          <CardHeader>
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-full max-w-md" />
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function SystemSettingsError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="mx-auto w-full max-w-5xl">
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-sm text-muted-foreground">{t('settings:errors.load_failed')}</p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            {t('settings:system.actions.retry')}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

interface SystemSettingsPageProps {
  section: SettingsSection
  onSectionChange: (section: SettingsSection) => void
}

export function SystemSettingsPage({ section, onSectionChange }: SystemSettingsPageProps) {
  const { t, i18n } = useTranslation()
  const canUpdate = usePermission(PERMISSIONS.settings.update)
  const { data: settings, isLoading, isError, refetch } = useSystemSettingsQuery()
  const updateMutation = useUpdateSystemSettingsMutation()

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    trigger,
    formState: { errors, isDirty, dirtyFields, isValid },
  } = useForm<SettingsForm>({
    resolver: zodResolver(schema),
    mode: 'onBlur',
    defaultValues: {
      dollar_to_riyal_rate: 1,
      order_commission_percentage: 0,
      referral_amount_sar: 1,
      min_liquidation_amount_sar: 1,
      email: '',
      tax_percentage: 0,
      vat_registration_number: '',
      flat_shipping_cost: 0,
      standard_weight_band_kg: 1,
      max_shipment_weight_kg: 1,
      max_product_weight_kg: 1,
      max_product_dimension_cm: 1,
      handling_deadline_hours: 1,
      offer_payment_window_hours: 1,
      order_payment_window_minutes: 1,
      auction_payment_window_minutes: 1,
      auction_payment_grace_minutes: 0,
      buyer_unpaid_same_show_limit: 0,
      buyer_unpaid_multi_show_limit: 0,
      seller_cancel_same_show_limit: 0,
      seller_cancel_multi_show_limit: 0,
      giveaway_claim_deadline_hours: 1,
      phone_numbers: [],
      whatsapp_numbers: [],
      social_media: {
        twitter: '',
        tiktok: '',
        snapchat: '',
        youtube: '',
        instagram: '',
        facebook: '',
      },
    },
  })

  // A stored value the schema rejects disables Save, so its section must show the error at once.
  const loadValues = useCallback(
    (next: SystemSettings) => {
      reset(toDefaults(next))
      void trigger()
    },
    [reset, trigger],
  )

  useEffect(() => {
    if (settings) loadValues(settings)
  }, [settings, loadValues])

  const selectSection = useSectionScroll(section, onSectionChange, Boolean(settings))

  const phoneNumbers = watch('phone_numbers')
  const whatsappNumbers = watch('whatsapp_numbers')
  const deactivationLimits = watch(DEACTIVATION_LIMIT_FIELDS)
  const shipmentWeight = watch('max_shipment_weight_kg')
  const weightBand = watch('standard_weight_band_kg')
  const shipmentExceedsBand =
    Number.isFinite(shipmentWeight) &&
    Number.isFinite(weightBand) &&
    shipmentWeight > weightBand

  if (isLoading) {
    return <SystemSettingsSkeleton />
  }

  if (isError || !settings) {
    return <SystemSettingsError onRetry={() => void refetch()} />
  }

  function onSubmit(values: SettingsForm) {
    if (!canUpdate) return
    const patch = buildPatch(values, dirtyFields as Record<string, unknown>)
    if (Object.keys(patch).length === 0) return
    updateMutation.mutate(patch, {
      onSuccess: loadValues,
    })
  }

  const dirtySections = sectionsOf(dirtyFields)
  const errorSections = sectionsOf(errors)

  const isSaving = updateMutation.isPending
  const fieldsDisabled = !canUpdate || isSaving

  const updatedAtDescription = settings.updated_at ? (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <Clock className="size-3.5 shrink-0" aria-hidden />
      {t('settings:system.last_updated', { date: format.dateTime(settings.updated_at) })}
    </span>
  ) : (
    t('settings:system.description')
  )

  return (
    <form
      className="mx-auto w-full max-w-5xl space-y-6"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      onKeyDown={onFormEnterKeyDown}
    >
      <PageHeader
        title={t('settings:system.title')}
        description={updatedAtDescription}
      />

      <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
        <SettingsSectionNav
          active={section}
          dirtySections={dirtySections}
          errorSections={errorSections}
          onSelect={selectSection}
        />
        <div className="min-w-0 flex-1 space-y-6">
          <SettingsPanel section="financial">
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField
                  id="dollar_to_riyal_rate"
                  label={t('settings:system.fields.dollar_to_riyal_rate')}
                  hint={t('settings:system.fields.dollar_to_riyal_rate_hint')}
                  error={errors.dollar_to_riyal_rate?.message}
                  suffix={t('settings:system.units.sar')}
                  step="0.01"
                  disabled={fieldsDisabled}
                  {...register('dollar_to_riyal_rate', NUMBER_REGISTER)}
                />
                <NumberField
                  id="order_commission_percentage"
                  label={t('settings:system.fields.order_commission_percentage')}
                  hint={t('settings:system.fields.order_commission_percentage_hint')}
                  error={errors.order_commission_percentage?.message}
                  suffix="%"
                  step="0.1"
                  disabled={fieldsDisabled}
                  {...register('order_commission_percentage', NUMBER_REGISTER)}
                />
                <NumberField
                  id="referral_amount_sar"
                  label={t('settings:system.fields.referral_amount_sar')}
                  hint={t('settings:system.fields.referral_amount_sar_hint', {
                    example: format.currency(1),
                  })}
                  error={errors.referral_amount_sar?.message}
                  suffix={t('settings:system.units.sar')}
                  step="1"
                  disabled={fieldsDisabled}
                  {...register('referral_amount_sar', NUMBER_REGISTER)}
                />
                <NumberField
                  id="min_liquidation_amount_sar"
                  label={t('settings:system.fields.min_liquidation_amount_sar')}
                  hint={t('settings:system.fields.min_liquidation_amount_sar_hint', {
                    example: format.currency(1),
                  })}
                  error={errors.min_liquidation_amount_sar?.message}
                  suffix={t('settings:system.units.sar')}
                  step="1"
                  disabled={fieldsDisabled}
                  {...register('min_liquidation_amount_sar', NUMBER_REGISTER)}
                />
                <NumberField
                  id="tax_percentage"
                  label={t('settings:system.fields.tax_percentage')}
                  hint={t('settings:system.fields.tax_percentage_hint')}
                  error={errors.tax_percentage?.message}
                  suffix="%"
                  step="0.01"
                  disabled={fieldsDisabled}
                  {...register('tax_percentage', NUMBER_REGISTER)}
                />
                <div className="space-y-1.5">
                  <Label htmlFor="vat_registration_number">
                    {t('settings:system.fields.vat_registration_number')}
                  </Label>
                  <Input
                    id="vat_registration_number"
                    maxLength={50}
                    aria-invalid={!!errors.vat_registration_number || undefined}
                    className="font-mono tabular-nums"
                    disabled={fieldsDisabled}
                    {...register('vat_registration_number')}
                  />
                  {errors.vat_registration_number?.message ? (
                    <p className="text-xs text-destructive">
                      {t(errors.vat_registration_number.message)}
                    </p>
                  ) : (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {t('settings:system.fields.vat_registration_number_hint')}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </SettingsPanel>

          <SettingsPanel section="shipping">
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField
                  id="flat_shipping_cost"
                  label={t('settings:system.fields.flat_shipping_cost')}
                  hint={t('settings:system.fields.flat_shipping_cost_hint')}
                  error={errors.flat_shipping_cost?.message}
                  suffix={t('settings:system.units.sar')}
                  step="0.01"
                  disabled={fieldsDisabled}
                  {...register('flat_shipping_cost', NUMBER_REGISTER)}
                />
                <NumberField
                  id="standard_weight_band_kg"
                  label={t('settings:system.fields.standard_weight_band_kg')}
                  hint={t('settings:system.fields.standard_weight_band_kg_hint')}
                  error={errors.standard_weight_band_kg?.message}
                  suffix={t('settings:system.units.kg')}
                  step="0.001"
                  disabled={fieldsDisabled}
                  {...register('standard_weight_band_kg', NUMBER_REGISTER)}
                />
                <NumberField
                  id="max_shipment_weight_kg"
                  label={t('settings:system.fields.max_shipment_weight_kg')}
                  hint={t('settings:system.fields.max_shipment_weight_kg_hint')}
                  error={errors.max_shipment_weight_kg?.message}
                  suffix={t('settings:system.units.kg')}
                  step="0.001"
                  disabled={fieldsDisabled}
                  {...register('max_shipment_weight_kg', NUMBER_REGISTER)}
                />
                <NumberField
                  id="handling_deadline_hours"
                  label={t('settings:system.fields.handling_deadline_hours')}
                  hint={t('settings:system.fields.handling_deadline_hours_hint')}
                  error={errors.handling_deadline_hours?.message}
                  suffix={t('settings:system.units.hours')}
                  step="1"
                  inputMode="numeric"
                  disabled={fieldsDisabled}
                  {...register('handling_deadline_hours', NUMBER_REGISTER)}
                />
                <NumberField
                  id="max_product_weight_kg"
                  label={t('settings:system.fields.max_product_weight_kg')}
                  hint={t('settings:system.fields.max_product_weight_kg_hint')}
                  error={errors.max_product_weight_kg?.message}
                  suffix={t('settings:system.units.kg')}
                  step="0.001"
                  disabled={fieldsDisabled}
                  {...register('max_product_weight_kg', NUMBER_REGISTER)}
                />
                <NumberField
                  id="max_product_dimension_cm"
                  label={t('settings:system.fields.max_product_dimension_cm')}
                  hint={t('settings:system.fields.max_product_dimension_cm_hint')}
                  error={errors.max_product_dimension_cm?.message}
                  suffix={t('settings:system.units.cm')}
                  step="0.01"
                  disabled={fieldsDisabled}
                  {...register('max_product_dimension_cm', NUMBER_REGISTER)}
                />
              </div>
              {shipmentExceedsBand && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-lg border border-amber-200/70 bg-amber-50 px-3 py-2.5 text-sm text-amber-800"
                >
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <p className="leading-relaxed">
                    {t('settings:system.warnings.shipment_exceeds_band', {
                      shipment: format.number(shipmentWeight),
                      band: format.number(weightBand),
                    })}
                  </p>
                </div>
              )}
            </CardContent>
          </SettingsPanel>

          <SettingsPanel section="payment_windows">
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField
                  id="order_payment_window_minutes"
                  label={t('settings:system.fields.order_payment_window_minutes')}
                  hint={t('settings:system.fields.order_payment_window_minutes_hint')}
                  error={errors.order_payment_window_minutes?.message}
                  suffix={t('settings:system.units.minutes')}
                  step="1"
                  disabled={fieldsDisabled}
                  {...register('order_payment_window_minutes', NUMBER_REGISTER)}
                />
                <NumberField
                  id="auction_payment_window_minutes"
                  label={t('settings:system.fields.auction_payment_window_minutes')}
                  hint={t('settings:system.fields.auction_payment_window_minutes_hint')}
                  error={errors.auction_payment_window_minutes?.message}
                  suffix={t('settings:system.units.minutes')}
                  step="1"
                  disabled={fieldsDisabled}
                  {...register('auction_payment_window_minutes', NUMBER_REGISTER)}
                />
                <NumberField
                  id="auction_payment_grace_minutes"
                  label={t('settings:system.fields.auction_payment_grace_minutes')}
                  hint={t('settings:system.fields.auction_payment_grace_minutes_hint')}
                  error={errors.auction_payment_grace_minutes?.message}
                  suffix={t('settings:system.units.minutes')}
                  step="1"
                  inputMode="numeric"
                  disabled={fieldsDisabled}
                  {...register('auction_payment_grace_minutes', NUMBER_REGISTER)}
                />
                <NumberField
                  id="offer_payment_window_hours"
                  label={t('settings:system.fields.offer_payment_window_hours')}
                  hint={t('settings:system.fields.offer_payment_window_hours_hint')}
                  error={errors.offer_payment_window_hours?.message}
                  suffix={t('settings:system.units.hours')}
                  step="1"
                  inputMode="numeric"
                  disabled={fieldsDisabled}
                  {...register('offer_payment_window_hours', NUMBER_REGISTER)}
                />
                <NumberField
                  id="giveaway_claim_deadline_hours"
                  label={t('settings:system.fields.giveaway_claim_deadline_hours')}
                  hint={t('settings:system.fields.giveaway_claim_deadline_hours_hint')}
                  error={errors.giveaway_claim_deadline_hours?.message}
                  suffix={t('settings:system.units.hours')}
                  step="1"
                  disabled={fieldsDisabled}
                  {...register('giveaway_claim_deadline_hours', NUMBER_REGISTER)}
                />
              </div>
            </CardContent>
          </SettingsPanel>

          <SettingsPanel section="auto_deactivation">
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                {DEACTIVATION_LIMIT_FIELDS.map((key, index) => (
                  <NumberField
                    key={key}
                    id={key}
                    label={t(`settings:system.fields.${key}`)}
                    hint={t(`settings:system.fields.${key}_hint`)}
                    error={errors[key]?.message}
                    suffix={deactivationLimits[index] === 0 ? t('settings:system.rule_off') : undefined}
                    step="1"
                    inputMode="numeric"
                    disabled={fieldsDisabled}
                    {...register(key, NUMBER_REGISTER)}
                  />
                ))}
              </div>
            </CardContent>
          </SettingsPanel>

          <SettingsPanel section="contact">
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">{t('settings:system.fields.email')}</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  aria-invalid={!!errors.email || undefined}
                  className="font-mono tabular-nums sm:max-w-md"
                  disabled={fieldsDisabled}
                  {...register('email')}
                />
                {errors.email?.message && (
                  <p className="text-xs text-destructive">{t(errors.email.message)}</p>
                )}
              </div>

              <Controller
                control={control}
                name="phone_numbers"
                render={({ field, fieldState }) => (
                  <div className="space-y-1.5">
                    <Label>{t('settings:system.fields.phone_numbers')}</Label>
                    <PhoneNumberListField
                      value={phoneNumbers}
                      onChange={(next: PhoneEntry[]) => {
                        field.onChange(next)
                        setValue('phone_numbers', next, { shouldDirty: true })
                      }}
                      formError={
                        fieldState.error?.message ? t(fieldState.error.message) : undefined
                      }
                      errors={mapArrayErrors(errors.phone_numbers, t)}
                      disabled={fieldsDisabled}
                    />
                  </div>
                )}
              />

              <Controller
                control={control}
                name="whatsapp_numbers"
                render={({ field, fieldState }) => (
                  <div className="space-y-1.5">
                    <Label>{t('settings:system.fields.whatsapp_numbers')}</Label>
                    <PhoneNumberListField
                      value={whatsappNumbers}
                      onChange={(next: PhoneEntry[]) => {
                        field.onChange(next)
                        setValue('whatsapp_numbers', next, { shouldDirty: true })
                      }}
                      formError={
                        fieldState.error?.message ? t(fieldState.error.message) : undefined
                      }
                      errors={mapArrayErrors(errors.whatsapp_numbers, t)}
                      disabled={fieldsDisabled}
                    />
                  </div>
                )}
              />
            </CardContent>
          </SettingsPanel>

          <SettingsPanel section="social">
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                {SOCIAL_FIELDS.map((key) => {
                  const error = errors.social_media?.[key]?.message
                  const Icon = SOCIAL_ICONS[key] ?? Link
                  return (
                    <div key={key} className="space-y-1.5">
                      <Label htmlFor={`social_${key}`}>
                        {t(`settings:system.fields.${key}`)}
                      </Label>
                      <div className="relative">
                        <Icon
                          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                          aria-hidden
                        />
                        <Input
                          id={`social_${key}`}
                          type="url"
                          inputMode="url"
                          placeholder="https://…"
                          aria-invalid={!!error || undefined}
                          className="ps-9"
                          disabled={fieldsDisabled}
                          {...register(`social_media.${key}` as const)}
                        />
                      </div>
                      {error && (
                        <p className="text-xs text-destructive">{t(error)}</p>
                      )}
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </SettingsPanel>

          <div
            className="sticky bottom-0 z-(--z-sticky) flex flex-wrap items-center justify-end gap-2 rounded-xl border border-border bg-card px-4 py-3 shadow-rest"
            role="region"
            aria-label={t('settings:system.actions.aria')}
          >
            {!canUpdate ? (
              <p className="me-auto text-xs text-muted-foreground">
                {t('settings:system.read_only_hint')}
              </p>
            ) : (
              <>
                {(isDirty || errorSections.size > 0) && (
                  <p
                    className={cn(
                      'me-auto text-xs',
                      errorSections.size > 0 ? 'text-destructive' : 'text-muted-foreground',
                    )}
                    aria-live="polite"
                  >
                    {errorSections.size > 0
                      ? t('settings:system.fix_sections', {
                          sections: new Intl.ListFormat(i18n.language).format(
                            [...errorSections].map((key) =>
                              t(`settings:system.sections.${key}.title`),
                            ),
                          ),
                        })
                      : t('settings:system.actions.unsaved')}
                  </p>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!isDirty || isSaving}
                  onClick={() => loadValues(settings)}
                >
                  {t('settings:system.actions.reset')}
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={!isDirty || !isValid || isSaving}
                >
                  {isSaving && (
                    <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
                  )}
                  {isSaving
                    ? t('settings:system.actions.saving')
                    : t('settings:system.actions.save')}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

interface SettingsPanelProps {
  section: SettingsSection
  children: ReactNode
}

function SettingsPanel({ section, children }: SettingsPanelProps) {
  const { t } = useTranslation()
  return (
    <section
      id={sectionElementId(section)}
      aria-label={t(`settings:system.sections.${section}.title`)}
      className="scroll-mt-20 lg:scroll-mt-6"
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {t(`settings:system.sections.${section}.title`)}
          </CardTitle>
          <CardDescription>
            {t(`settings:system.sections.${section}.description`)}
          </CardDescription>
        </CardHeader>
        {children}
      </Card>
    </section>
  )
}

interface NumberFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  hint?: string
  error?: string
  suffix?: string
}

function NumberField({ id, label, hint, error, suffix, ...inputProps }: NumberFieldProps) {
  const { t } = useTranslation()
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          aria-invalid={!!error || undefined}
          className={cn('font-mono tabular-nums', suffix && 'pe-12')}
          {...inputProps}
        />
        {suffix && (
          <span
            className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground"
            aria-hidden
          >
            {suffix}
          </span>
        )}
      </div>
      {hint && !error && <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs text-destructive">{t(error)}</p>}
    </div>
  )
}

function hasMessage(v: unknown): v is { message: string } {
  return typeof v === 'object' && v !== null && typeof (v as Record<string, unknown>).message === 'string'
}

function mapArrayErrors(
  errs: unknown,
  t: (k: string) => string,
): Array<{ country_code?: string; number?: string } | undefined> | undefined {
  if (!Array.isArray(errs)) return undefined
  return errs.map((row) => {
    if (typeof row !== 'object' || row === null) return undefined
    const r = row as Record<string, unknown>
    const ccMsg = hasMessage(r.country_code) ? r.country_code.message : undefined
    const numMsg = hasMessage(r.number) ? r.number.message : undefined
    return {
      country_code: ccMsg ? t(ccMsg) : undefined,
      number: numMsg ? t(numMsg) : undefined,
    }
  })
}
