import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Pencil, Plus, ToggleLeft, Trash2 } from 'lucide-react'
import type { CountryRegion } from '@/types/api'
import { extractApiErrorCode } from '@/lib/axios'
import { useConfirmTarget } from '@/lib/use-confirm-target'
import { localizedName } from '@/lib/localized-name'
import { PERMISSIONS, usePermission } from '@/lib/permissions'
import { DataTable, type RowActionItem } from '@/components/data-table/data-table'
import { TargetedConfirmDialog } from '@/components/shared/targeted-confirm-dialog'
import { FormDialog } from '@/components/shared/form-dialog'
import { FormSection } from '@/components/shared/form-section'
import { Can } from '@/components/permissions/can'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import type { RegionKind } from '@/features/countries/countries.api'
import { useCountryRegionColumns } from '@/features/countries/country-regions.columns'
import {
  REGION_IN_USE_CODES,
  useCreateRegionMutation,
  useDeleteRegionMutation,
  useRegionsQuery,
  useUpdateRegionMutation,
} from '@/features/countries/countries.queries'

const NAME_MAX = 100

const regionFormSchema = z.object({
  nameEn: z
    .string()
    .trim()
    .min(1, { message: 'countries:regions.errors.name_en_required' })
    .max(NAME_MAX, { message: 'countries:regions.errors.name_too_long' }),
  nameAr: z
    .string()
    .trim()
    .min(1, { message: 'countries:regions.errors.name_ar_required' })
    .max(NAME_MAX, { message: 'countries:regions.errors.name_too_long' }),
  isActive: z.boolean(),
  sortOrder: z
    .number({ message: 'countries:regions.errors.sort_order_invalid' })
    .int({ message: 'countries:regions.errors.sort_order_invalid' })
    .min(0, { message: 'countries:regions.errors.sort_order_invalid' }),
})

type RegionFormValues = z.infer<typeof regionFormSchema>

const EMPTY_REGION_FORM: RegionFormValues = {
  nameEn: '',
  nameAr: '',
  isActive: true,
  sortOrder: 0,
}

interface CountryRegionsPanelProps {
  countryId: string
  kind: RegionKind
}

/** Cities and states tables share this component; `kind` picks endpoints and copy. */
export function CountryRegionsPanel({ countryId, kind }: CountryRegionsPanelProps) {
  const { t, i18n } = useTranslation()
  const prefix = `countries:regions.${kind}`
  const canUpdate = usePermission(PERMISSIONS.countries.update)
  const canDelete = usePermission(PERMISSIONS.countries.delete)

  const { data: regions = [], isLoading, isError, refetch } = useRegionsQuery(countryId, kind)
  const createMutation = useCreateRegionMutation(countryId, kind)
  const updateMutation = useUpdateRegionMutation(countryId, kind)
  const deleteMutation = useDeleteRegionMutation(countryId, kind)
  const columns = useCountryRegionColumns()

  const [formOpen, setFormOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<CountryRegion | null>(null)
  const deleteFlow = useConfirmTarget<CountryRegion>()

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RegionFormValues>({
    resolver: zodResolver(regionFormSchema),
    mode: 'onBlur',
    defaultValues: EMPTY_REGION_FORM,
  })

  function openCreate() {
    reset({ ...EMPTY_REGION_FORM, sortOrder: regions.length })
    setEditTarget(null)
    setFormOpen(true)
  }

  function openEdit(region: CountryRegion) {
    reset({
      nameEn: region.name_en,
      nameAr: region.name_ar,
      isActive: region.is_active,
      sortOrder: region.sort_order,
    })
    setEditTarget(region)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditTarget(null)
  }

  function setActive(region: CountryRegion, isActive: boolean) {
    updateMutation.mutate({ id: region.id, payload: { is_active: isActive } })
  }

  function onSubmit(values: RegionFormValues) {
    const payload = {
      name_en: values.nameEn,
      name_ar: values.nameAr,
      is_active: values.isActive,
      sort_order: values.sortOrder,
    }
    if (editTarget) {
      updateMutation.mutate({ id: editTarget.id, payload }, { onSuccess: closeForm })
    } else {
      createMutation.mutate(payload, { onSuccess: closeForm })
    }
  }

  function confirmDelete(region: CountryRegion) {
    deleteMutation.mutate(region.id, {
      onSettled: deleteFlow.close,
      onError: (error) => {
        const code = extractApiErrorCode(error)
        if (!code || !(REGION_IN_USE_CODES as readonly string[]).includes(code)) return
        const offerDeactivate = canUpdate && region.is_active
        toast.error(t(`${prefix}.in_use`, { name: localizedName(region, i18n) }), {
          id: `${prefix}.in_use`,
          duration: 10_000,
          description: offerDeactivate ? t(`${prefix}.in_use_hint`) : undefined,
          action: offerDeactivate
            ? { label: t(`${prefix}.deactivate`), onClick: () => setActive(region, false) }
            : undefined,
        })
      },
    })
  }

  function getRowActions(row: CountryRegion): RowActionItem<CountryRegion>[] {
    const items: RowActionItem<CountryRegion>[] = []
    if (canUpdate) {
      items.push(
        { label: t(`${prefix}.edit`), icon: Pencil, onClick: openEdit },
        {
          label: row.is_active ? t(`${prefix}.deactivate`) : t(`${prefix}.activate`),
          icon: ToggleLeft,
          onClick: (r) => setActive(r, !r.is_active),
          disabled: updateMutation.isPending,
        },
      )
    }
    if (canDelete) {
      if (items.length > 0) items.push({ type: 'separator' })
      items.push({
        label: t(`${prefix}.delete`),
        icon: Trash2,
        onClick: (r) => deleteFlow.ask(r),
        variant: 'destructive',
      })
    }
    return items
  }

  const firstErrorKey = (['nameEn', 'nameAr', 'sortOrder'] as const).find(
    (k) => errors[k]?.message,
  )
  const firstErrorMessage = firstErrorKey
    ? t(errors[firstErrorKey]?.message ?? '')
    : undefined

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <p className="max-w-2xl text-sm text-muted-foreground">{t(`${prefix}.description`)}</p>
        <Can permission={PERMISSIONS.countries.update}>
          <Button size="sm" onClick={openCreate} className="shrink-0">
            <Plus className="size-4" />
            {t(`${prefix}.create`)}
          </Button>
        </Can>
      </div>

      <DataTable
        columns={columns}
        data={regions}
        isLoading={isLoading}
        emptyKeyPrefix={`${prefix}.empty`}
        actions={canUpdate || canDelete ? getRowActions : undefined}
        rowLabel={(row) => localizedName(row, i18n)}
        getRowId={(row) => row.id}
        onRowClick={canUpdate ? openEdit : undefined}
        loadError={
          isError
            ? { message: t(`${prefix}.load_failed`), onRetry: () => void refetch() }
            : undefined
        }
      />

      <FormDialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!open) closeForm()
        }}
        title={editTarget ? t(`${prefix}.edit_title`) : t(`${prefix}.create_title`)}
        isEdit={!!editTarget}
        isLoading={createMutation.isPending || updateMutation.isPending}
        onSubmit={handleSubmit(onSubmit)}
        errorMessage={firstErrorMessage}
        size="md"
        suppressInitialFocus
      >
        <div className="space-y-0">
          <FormSection
            title={t('countries:regions.form.section_names')}
            description={kind === 'cities' ? t('countries:regions.form.aramex_hint') : undefined}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor={`${kind}-name-en`}>{t('countries:regions.form.name_en')}</Label>
                <Input
                  id={`${kind}-name-en`}
                  maxLength={NAME_MAX}
                  aria-invalid={errors.nameEn ? true : undefined}
                  {...register('nameEn')}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor={`${kind}-name-ar`}>{t('countries:regions.form.name_ar')}</Label>
                <Input
                  id={`${kind}-name-ar`}
                  dir="rtl"
                  maxLength={NAME_MAX}
                  aria-invalid={errors.nameAr ? true : undefined}
                  {...register('nameAr')}
                />
              </div>
            </div>
          </FormSection>

          <FormSection title={t('countries:regions.form.section_order')}>
            <div className="grid gap-4 sm:grid-cols-2 sm:items-start">
              <div className="grid gap-2">
                <Label htmlFor={`${kind}-sort`}>{t('countries:regions.form.sort_order')}</Label>
                <Input
                  id={`${kind}-sort`}
                  type="number"
                  min={0}
                  step={1}
                  className="font-mono tabular-nums"
                  aria-invalid={errors.sortOrder ? true : undefined}
                  {...register('sortOrder', { valueAsNumber: true })}
                />
                <p className="text-xs text-muted-foreground">
                  {t('countries:regions.form.sort_order_hint')}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/40 p-4">
                <div className="min-w-0 space-y-1">
                  <Label htmlFor={`${kind}-active`} className="text-foreground">
                    {t('countries:regions.form.is_active')}
                  </Label>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t(`${prefix}.active_hint`)}
                  </p>
                </div>
                <Controller
                  name="isActive"
                  control={control}
                  render={({ field }) => (
                    <Switch
                      id={`${kind}-active`}
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
              </div>
            </div>
          </FormSection>
        </div>
      </FormDialog>

      <TargetedConfirmDialog
        flow={deleteFlow}
        i18nPrefix={`${prefix}.delete_dialog`}
        getName={(r) => localizedName(r, i18n)}
        onConfirm={confirmDelete}
        isLoading={deleteMutation.isPending}
        variant="destructive"
      />
    </div>
  )
}
