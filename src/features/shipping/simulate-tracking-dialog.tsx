import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FormDialog } from '@/components/shared/form-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface SimulateTrackingDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isLoading: boolean
  onSubmit: (updateCode: string) => void
}

export function SimulateTrackingDialog({
  open,
  onOpenChange,
  isLoading,
  onSubmit,
}: SimulateTrackingDialogProps) {
  const { t } = useTranslation()
  const [code, setCode] = useState('')
  const trimmed = code.trim().toUpperCase()

  return (
    <FormDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setCode('')
        onOpenChange(next)
      }}
      title={t('shipping:simulate.title')}
      description={t('shipping:simulate.description')}
      onSubmit={() => onSubmit(trimmed)}
      submitLabel={t('shipping:simulate.submit')}
      submitDisabled={trimmed.length === 0}
      isLoading={isLoading}
      size="sm"
    >
      <div className="grid gap-2">
        <Label htmlFor="simulate-code">{t('shipping:simulate.code')}</Label>
        <Input
          id="simulate-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          maxLength={20}
          placeholder={t('shipping:simulate.placeholder')}
          dir="ltr"
          className="font-mono uppercase"
        />
        <p className="text-xs text-muted-foreground">{t('shipping:simulate.hint')}</p>
      </div>
    </FormDialog>
  )
}
