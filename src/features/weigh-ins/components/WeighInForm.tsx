import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '../../../shared/ui/Button'
import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog'
import { Field } from '../../../shared/ui/Field'
import { Notice } from '../../../shared/ui/Notice'
import { formatDate } from '../../../shared/dates/format'
import type { IsoDate } from '../../../shared/dates/iso-date'
import { formatKg } from '../domain/format'
import type { WeighIn } from '../domain/types'
import {
  createWeighInSchema,
  findPlausibilityWarning,
  type PlausibilityWarning,
  type WeighInFormInput,
} from '../domain/validation'
import { useSaveWeighIn, useUpdateWeighIn } from '../hooks/useWeighIns'

type WeighInFormProps = {
  /** Current entries, to detect a replaced date and an implausible jump. */
  entries: readonly WeighIn[]
  today: IsoDate
  /** The entry being edited, or null to add a new one. Give the form a `key` per entry. */
  editing: WeighIn | null
  /** Called after a successful save, and when editing is cancelled. */
  onDone?: () => void
}

type PendingSave = {
  entry: WeighIn
  replaces: WeighIn | null
  warning: PlausibilityWarning | null
}

export function WeighInForm({ entries, today, editing, onDone }: WeighInFormProps) {
  const save = useSaveWeighIn()
  const update = useUpdateWeighIn()
  const [pending, setPending] = useState<PendingSave | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<WeighInFormInput, unknown, WeighIn>({
    resolver: zodResolver(createWeighInSchema(today)),
    defaultValues: {
      date: editing?.date ?? today,
      weight: editing ? String(editing.weightKg) : '',
    },
  })

  async function commit(entry: WeighIn) {
    setPending(null)
    setSaveError(null)
    try {
      if (editing) {
        await update.mutateAsync({ previousDate: editing.date, entry })
      } else {
        await save.mutateAsync(entry)
      }
      reset({ date: today, weight: '' })
      onDone?.()
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save.')
    }
  }

  async function onValid(entry: WeighIn) {
    const replaces =
      entries.find((item) => item.date === entry.date && item.date !== editing?.date) ?? null
    const warning = findPlausibilityWarning(entries, entry, { ignoreDate: editing?.date })

    // One confirmation listing every reason, never two dialogs in a row.
    if (replaces || warning) {
      setPending({ entry, replaces, warning })
      return
    }
    await commit(entry)
  }

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Date"
          type="date"
          max={today}
          error={errors.date?.message}
          {...register('date')}
        />
        <Field
          label="Weight (kg)"
          numeric
          inputMode="decimal"
          autoComplete="off"
          placeholder="79.5"
          error={errors.weight?.message}
          {...register('weight')}
        />
      </div>

      {saveError && <Notice>{saveError}</Notice>}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" variant="primary" fullWidth disabled={isSubmitting}>
          {editing ? 'Save changes' : 'Save'}
        </Button>
        {editing && (
          <Button fullWidth onClick={() => onDone?.()}>
            Cancel
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={pending !== null}
        title="Save this weigh-in?"
        confirmLabel={pending?.replaces ? 'Replace' : 'Save anyway'}
        tone={pending?.replaces ? 'danger' : 'primary'}
        onConfirm={() => pending && void commit(pending.entry)}
        onCancel={() => setPending(null)}
      >
        {pending && <PendingReasons pending={pending} />}
      </ConfirmDialog>
    </form>
  )
}

function PendingReasons({ pending }: { pending: PendingSave }) {
  const { replaces, warning } = pending
  return (
    <ul className="m-0 flex list-disc flex-col gap-2 pl-5">
      {replaces && (
        <li>
          There is already an entry for {formatDate(replaces.date)} ({formatKg(replaces.weightKg)}).
          It will be replaced.
        </li>
      )}
      {warning && (
        <li>
          This is {formatKg(Math.abs(warning.differenceKg))}{' '}
          {warning.differenceKg > 0 ? 'more' : 'less'} than on {formatDate(warning.nearest.date)} (
          {formatKg(warning.nearest.weightKg)}). Check the value.
        </li>
      )}
    </ul>
  )
}
