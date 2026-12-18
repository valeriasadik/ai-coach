import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { formatDate } from '../../../shared/dates/format'
import type { IsoDate } from '../../../shared/dates/iso-date'
import { Button } from '../../../shared/ui/Button'
import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog'
import { Field } from '../../../shared/ui/Field'
import { Notice } from '../../../shared/ui/Notice'
import { MEASUREMENT_INFO } from '../domain/catalog'
import { formatCm } from '../domain/format'
import { MEASUREMENT_TYPES, type MeasurementSession } from '../domain/types'
import {
  createMeasurementSchema,
  emptyFormValues,
  findJumps,
  type MeasurementFormInput,
  type MeasurementJump,
} from '../domain/validation'
import { useSaveMeasurement, useUpdateMeasurement } from '../hooks/useMeasurements'

type MeasurementFormProps = {
  sessions: readonly MeasurementSession[]
  today: IsoDate
  /** The session being edited, or null for a new one. Give the form a `key` per session. */
  editing: MeasurementSession | null
  onDone?: () => void
}

type PendingSave = {
  session: MeasurementSession
  replaces: MeasurementSession | null
  jumps: MeasurementJump[]
}

export function MeasurementForm({ sessions, today, editing, onDone }: MeasurementFormProps) {
  const save = useSaveMeasurement()
  const update = useUpdateMeasurement()
  const [pending, setPending] = useState<PendingSave | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MeasurementFormInput, unknown, MeasurementSession>({
    resolver: zodResolver(createMeasurementSchema(today)),
    defaultValues: editing ? toFormInput(editing) : { date: today, values: emptyFormValues() },
  })

  async function commit(session: MeasurementSession) {
    setPending(null)
    setSaveError(null)
    try {
      if (editing) {
        await update.mutateAsync({ previousDate: editing.date, session })
      } else {
        await save.mutateAsync(session)
      }
      reset({ date: today, values: emptyFormValues() })
      onDone?.()
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save.')
    }
  }

  async function onValid(session: MeasurementSession) {
    const replaces =
      sessions.find((item) => item.date === session.date && item.date !== editing?.date) ?? null
    const jumps = findJumps(sessions, session, { ignoreDate: editing?.date })

    if (replaces || jumps.length > 0) {
      setPending({ session, replaces, jumps })
      return
    }
    await commit(session)
  }

  const emptyMessage = errors.values?.message

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate className="flex flex-col gap-5">
      <Field
        label="Date"
        type="date"
        max={today}
        className="sm:max-w-1/2"
        error={errors.date?.message}
        {...register('date')}
      />

      <fieldset className="m-0 grid gap-4 border-0 p-0 sm:grid-cols-2">
        <legend className="sr-only">
          Perimeters in centimetres. Leave empty what you did not measure.
        </legend>
        {MEASUREMENT_TYPES.map((type) => (
          <Field
            key={type}
            label={`${MEASUREMENT_INFO[type].label} (cm)`}
            hint={MEASUREMENT_INFO[type].hint}
            numeric
            inputMode="decimal"
            autoComplete="off"
            error={errors.values?.[type]?.message}
            {...register(`values.${type}`)}
          />
        ))}
      </fieldset>

      {emptyMessage && <Notice>{emptyMessage}</Notice>}
      {saveError && <Notice>{saveError}</Notice>}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" variant="primary" fullWidth disabled={isSubmitting}>
          {editing ? 'Save changes' : 'Save measurements'}
        </Button>
        {editing && (
          <Button fullWidth onClick={() => onDone?.()}>
            Cancel
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={pending !== null}
        title="Save these measurements?"
        confirmLabel={pending?.replaces ? 'Replace' : 'Save anyway'}
        tone={pending?.replaces ? 'danger' : 'primary'}
        onConfirm={() => pending && void commit(pending.session)}
        onCancel={() => setPending(null)}
      >
        {pending && <PendingReasons pending={pending} />}
      </ConfirmDialog>
    </form>
  )
}

function PendingReasons({ pending }: { pending: PendingSave }) {
  return (
    <ul className="m-0 flex list-disc flex-col gap-2 pl-5">
      {pending.replaces && (
        <li>
          There are already measurements for {formatDate(pending.replaces.date)}. They will be
          replaced.
        </li>
      )}
      {pending.jumps.map((jump) => (
        <li key={jump.type}>
          {MEASUREMENT_INFO[jump.type].label} is {formatCm(Math.abs(jump.differenceCm))}{' '}
          {jump.differenceCm > 0 ? 'more' : 'less'} than on {formatDate(jump.previous.date)} (
          {formatCm(jump.previous.valueCm)}). Check the value.
        </li>
      ))}
    </ul>
  )
}

function toFormInput(session: MeasurementSession): MeasurementFormInput {
  const values = emptyFormValues()
  for (const type of MEASUREMENT_TYPES) {
    const value = session.values[type]
    if (value !== undefined) values[type] = String(value)
  }
  return { date: session.date, values }
}
