import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { AlertCircle, Info, LoaderIcon } from 'lucide-react'
import type { ApiRejection } from '@/lib/axios'
import type { AramexCredentialsStatus } from '@/types/api'
import { PageHeader } from '@/components/shared/page-header'
import { DetailCard } from '@/components/shared/detail-card'
import { DetailField } from '@/components/shared/detail-field'
import { PasswordInput } from '@/components/shared/password-input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Skeleton } from '@/components/ui/skeleton'
import {
  CREDENTIAL_FIELDS,
  CREDENTIAL_LIMITS,
  aramexAccountSchema,
  type AramexAccountValues,
  type CredentialField,
} from '@/features/shipping/shipping.schema'
import {
  useAramexCredentialsQuery,
  useSaveAramexCredentialsMutation,
} from '@/features/shipping/shipping.queries'

const SECRET_FIELDS: ReadonlySet<CredentialField> = new Set(['password', 'accountPin'])

function emptyValues(environment: AramexAccountValues['environment'] | undefined): AramexAccountValues {
  return {
    // Cast: an unset environment must fail validation until the operator picks one.
    environment: environment ?? ('' as AramexAccountValues['environment']),
    username: '',
    password: '',
    accountNumber: '',
    accountPin: '',
    accountEntity: '',
    accountCountryCode: '',
  }
}

export function AramexAccountPage() {
  const { t } = useTranslation()
  const { data: status, isLoading, error } = useAramexCredentialsQuery()
  const mutation = useSaveAramexCredentialsMutation()
  const form = useForm<AramexAccountValues>({
    resolver: zodResolver(aramexAccountSchema),
    defaultValues: emptyValues(undefined),
  })
  const { errors } = form.formState

  useEffect(() => {
    if (status && !form.formState.isDirty) form.reset(emptyValues(status.environment))
  }, [status, form])

  const rejection = error as ApiRejection | null
  const unreadable = rejection?.status === 500

  const submit = form.handleSubmit((v) => {
    const hasCredentials = CREDENTIAL_FIELDS.some((f) => v[f].trim() !== '')
    mutation.mutate(
      {
        environment: v.environment,
        ...(hasCredentials && {
          credentials: {
            username: v.username.trim(),
            password: v.password,
            accountNumber: v.accountNumber.trim(),
            accountPin: v.accountPin,
            accountEntity: v.accountEntity.trim(),
            accountCountryCode: v.accountCountryCode.trim().toUpperCase(),
          },
        }),
      },
      { onSuccess: (saved) => form.reset(emptyValues(saved.environment)) },
    )
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('shipping:aramex.page_title')}
        description={t('shipping:aramex.page_description')}
      />

      {isLoading ? (
        <Card>
          <CardContent className="grid gap-4 py-6 sm:grid-cols-3">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </CardContent>
        </Card>
      ) : status ? (
        <StatusCard status={status} />
      ) : (
        <div
          role="alert"
          className="flex gap-3 rounded-xl bg-red-50 px-4 py-3 text-red-900 ring-1 ring-red-200/70"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-600" aria-hidden />
          <div className="space-y-0.5">
            <p className="text-sm font-medium">
              {unreadable ? t('shipping:aramex.unreadable_title') : t('shipping:aramex.load_failed_title')}
            </p>
            <p className="text-xs">
              {unreadable ? t('shipping:aramex.unreadable_body') : t('shipping:aramex.load_failed_body')}
            </p>
          </div>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-[length:var(--type-h3-size)] font-[number:var(--type-h3-weight)]">
            {t('shipping:aramex.form_title')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-6" autoComplete="off">
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-foreground">
                {t('shipping:aramex.environment')}
              </legend>
              <Controller
                control={form.control}
                name="environment"
                render={({ field }) => (
                  <RadioGroup
                    value={field.value}
                    onValueChange={field.onChange}
                    className="flex flex-wrap gap-6"
                    aria-invalid={!!errors.environment}
                  >
                    {(['TEST', 'LIVE'] as const).map((env) => (
                      <label key={env} className="flex cursor-pointer items-center gap-2 text-sm">
                        <RadioGroupItem value={env} />
                        {t(`shipping:aramex.environments.${env}`)}
                      </label>
                    ))}
                  </RadioGroup>
                )}
              />
              {errors.environment?.message && (
                <p className="text-xs text-destructive">{t(errors.environment.message)}</p>
              )}
              <p className="text-xs text-muted-foreground">{t('shipping:aramex.environment_hint')}</p>
            </fieldset>

            <fieldset className="space-y-4 border-t border-border pt-5">
              <legend className="sr-only">{t('shipping:aramex.credentials')}</legend>
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">{t('shipping:aramex.credentials')}</p>
                <p className="text-xs text-muted-foreground">{t('shipping:aramex.credentials_hint')}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {CREDENTIAL_FIELDS.map((field) => {
                  const InputComponent = SECRET_FIELDS.has(field) ? PasswordInput : Input
                  const message = errors[field]?.message
                  return (
                    <div key={field} className="grid gap-2">
                      <Label htmlFor={`aramex-${field}`}>{t(`shipping:aramex.fields.${field}`)}</Label>
                      <InputComponent
                        id={`aramex-${field}`}
                        maxLength={CREDENTIAL_LIMITS[field]}
                        autoComplete={SECRET_FIELDS.has(field) ? 'new-password' : 'off'}
                        spellCheck={false}
                        dir="ltr"
                        className={field === 'accountCountryCode' ? 'uppercase' : undefined}
                        aria-invalid={!!message}
                        {...form.register(field)}
                      />
                      {message && <p className="text-xs text-destructive">{t(message)}</p>}
                    </div>
                  )
                })}
              </div>
            </fieldset>

            <div className="flex gap-3 rounded-lg bg-muted/60 px-4 py-3 text-xs text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p>{t('shipping:aramex.not_verified_note')}</p>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending && <LoaderIcon className="size-4 animate-spin" />}
                {t('shipping:aramex.save')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

interface StatusCardProps {
  status: AramexCredentialsStatus
}

function StatusCard({ status }: StatusCardProps) {
  const { t } = useTranslation()
  return (
    <DetailCard title={t('shipping:aramex.status_title')} columns={3}>
      <DetailField
        label={t('shipping:aramex.configured')}
        value={
          status.configured ? (
            <span className="text-emerald-700">{t('shipping:aramex.configured_yes')}</span>
          ) : (
            <span className="text-red-700">{t('shipping:aramex.configured_no')}</span>
          )
        }
      />
      <DetailField
        label={t('shipping:aramex.source')}
        value={t(`shipping:aramex.sources.${status.source}`, { defaultValue: status.source })}
      />
      <DetailField
        label={t('shipping:aramex.environment')}
        value={t(`shipping:aramex.environments.${status.environment}`)}
      />
      <DetailField
        label={t('shipping:aramex.account_number')}
        value={status.accountNumberMasked ? <span dir="ltr">{status.accountNumberMasked}</span> : null}
        mono
      />
      <DetailField label={t('shipping:aramex.account_entity')} value={status.accountEntity} mono />
    </DetailCard>
  )
}
