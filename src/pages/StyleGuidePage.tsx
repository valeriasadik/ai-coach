import { useState, type ReactNode } from 'react'
import { Button } from '../shared/ui/Button'
import { ConfirmDialog } from '../shared/ui/ConfirmDialog'
import { DataTable } from '../shared/ui/DataTable'
import { EmptyBlock } from '../shared/ui/EmptyBlock'
import { Field } from '../shared/ui/Field'
import { FocusStat } from '../shared/ui/FocusStat'
import { Meter } from '../shared/ui/Meter'
import { Notice } from '../shared/ui/Notice'
import { Panel, SectionTitle } from '../shared/ui/Panel'
import { Segmented } from '../shared/ui/Segmented'
import { Select } from '../shared/ui/Select'
import { Sheet } from '../shared/ui/Sheet'
import { Tag } from '../shared/ui/Tag'

/**
 * Every token and every component in every state, in both themes, on one
 * page. Development only (`/styleguide`). When a component and this page
 * disagree with specs/000-product/design-system.md, fix the component.
 */
const SWATCHES = [
  ['ground', 'bg-ground'],
  ['surface', 'bg-surface'],
  ['ink', 'bg-ink'],
  ['ink-soft', 'bg-ink-soft'],
  ['line', 'bg-line'],
  ['accent', 'bg-accent'],
  ['accent-soft', 'bg-accent-soft'],
  ['dot', 'bg-dot'],
  ['danger', 'bg-danger'],
  ['danger-soft', 'bg-danger-soft'],
] as const

type DemoRow = { day: string; weight: string; latest: boolean }
const DEMO_ROWS: DemoRow[] = [
  { day: 'Mon 14 Dec', weight: '79.5 kg', latest: false },
  { day: 'Tue 15 Dec', weight: '79.3 kg', latest: true },
  { day: 'Wed 16 Dec', weight: '—', latest: false },
]

export default function StyleGuidePage() {
  return (
    <main className="mx-auto flex max-w-measure flex-col gap-10 px-6 pt-10 pb-20">
      <header>
        <h1 className="m-0 text-title font-bold tracking-title">Style guide</h1>
        <p className="mt-2 max-w-copy text-ink-soft">
          Tokens and components as they render, in the light theme and the dark gym theme.
        </p>
      </header>
      <Specimen />
      <div className="theme-dark -mx-6 rounded-card bg-ground px-6 py-8 text-ink">
        <p className="m-0 mb-6 text-label font-semibold text-ink-soft">Dark gym theme</p>
        <Specimen />
      </div>
    </main>
  )
}

function Specimen() {
  const [range, setRange] = useState<'4' | '12' | 'all'>('4')
  const [part, setPart] = useState<'waist' | 'hip'>('waist')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)

  return (
    <div className="flex flex-col gap-8">
      <Section title="Colour">
        <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-5">
          {SWATCHES.map(([name, className]) => (
            <li
              key={name}
              className="overflow-hidden rounded-control border border-line bg-surface"
            >
              <div className={`h-12 ${className}`} />
              <p className="m-0 p-2 text-caption font-medium">{name}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Type">
        <div className="flex flex-col gap-2">
          <p className="m-0 text-title font-bold tracking-title">Page title</p>
          <SectionTitle>Section title</SectionTitle>
          <p className="m-0 text-body">Body text, 15px.</p>
          <p className="m-0 text-label text-ink-soft">Label, 13px</p>
          <p className="m-0 text-caption text-ink-soft">Caption, 12px</p>
        </div>
      </Section>

      <Panel>
        <FocusStat
          label="This week · average so far"
          value="79.4"
          unit="kg"
          detail="−0.4 kg vs last week"
        />
      </Panel>

      <Section title="Buttons">
        <div className="flex flex-wrap gap-3">
          <Button variant="primary">Save</Button>
          <Button>Cancel</Button>
          <Button variant="danger">Delete</Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
          <Button compact>Edit</Button>
        </div>
      </Section>

      <Section title="Tags and notices">
        <div className="flex flex-wrap gap-2">
          <Tag>5 of 7 days</Tag>
          <Tag variant="accent">So far</Tag>
        </div>
        <Notice>Could not save on this device. Storage may be full or blocked.</Notice>
        <Notice variant="info">One day moves with water and salt. Watch the weekly average.</Notice>
      </Section>

      <Section title="Fields">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date" type="date" defaultValue="2026-12-20" />
          <Field label="Weight (kg)" numeric inputMode="decimal" defaultValue="79.4" />
          <Field
            label="Weight (kg)"
            numeric
            defaultValue="19"
            error="Enter a weight between 20 and 400 kg."
          />
          <Field label="Upper waist (cm)" hint="3 cm above the navel" numeric defaultValue="78.5" />
          <Select
            label="Measurement"
            value={part}
            onChange={setPart}
            options={[
              { value: 'waist', label: 'Upper waist' },
              { value: 'hip', label: 'Hip' },
            ]}
          />
        </div>
      </Section>

      <Section title="Segmented">
        <Segmented
          label="Range"
          value={range}
          onChange={setRange}
          options={[
            { value: '4', label: '4 weeks' },
            { value: '12', label: '12 weeks' },
            { value: 'all', label: 'All' },
          ]}
        />
      </Section>

      <Panel title="Card with a table" aside={<Tag>2 of 7 days</Tag>}>
        <DataTable
          caption="Example rows"
          columns={[
            { key: 'day', header: 'Day', render: (row: DemoRow) => row.day },
            { key: 'weight', header: 'Weight', numeric: true, render: (row) => row.weight },
          ]}
          rows={DEMO_ROWS}
          getRowKey={(row) => row.day}
          isHighlighted={(row) => row.latest}
        />
      </Panel>

      <Section title="Meter">
        <Meter label="Example progress" value={0.6} />
      </Section>

      <EmptyBlock title="No weigh-ins yet">Tap Log to add your first weight.</EmptyBlock>

      <Section title="Overlays">
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setSheetOpen(true)}>Open a sheet</Button>
          <Button variant="danger" onClick={() => setDialogOpen(true)}>
            Open a confirmation
          </Button>
        </div>
        <Sheet open={sheetOpen} title="Log weight" onClose={() => setSheetOpen(false)}>
          <div className="flex flex-col gap-4">
            <Field label="Weight (kg)" numeric inputMode="decimal" />
            <Button variant="primary" fullWidth onClick={() => setSheetOpen(false)}>
              Save
            </Button>
          </div>
        </Sheet>
        <ConfirmDialog
          open={dialogOpen}
          title="Delete this weigh-in?"
          confirmLabel="Delete"
          tone="danger"
          onConfirm={() => setDialogOpen(false)}
          onCancel={() => setDialogOpen(false)}
        >
          80.0 kg on 14 Dec 2026 will be removed.
        </ConfirmDialog>
      </Section>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <SectionTitle>{title}</SectionTitle>
      {children}
    </section>
  )
}
