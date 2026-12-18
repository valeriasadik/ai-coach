import { useState, type ReactNode } from 'react'
import { Button } from '../shared/ui/Button'
import { ConfirmDialog } from '../shared/ui/ConfirmDialog'
import { DataTable } from '../shared/ui/DataTable'
import { EmptyBlock } from '../shared/ui/EmptyBlock'
import { Field } from '../shared/ui/Field'
import { Meter } from '../shared/ui/Meter'
import { Notice } from '../shared/ui/Notice'
import { Panel, SectionTitle } from '../shared/ui/Panel'
import { Segmented } from '../shared/ui/Segmented'
import { Select } from '../shared/ui/Select'
import { Tag } from '../shared/ui/Tag'

/**
 * Every token and every primitive in every state, on one page. Development
 * only (`/styleguide`). When a component and this page disagree with
 * specs/000-product/design-system.md, fix the component.
 */
const SWATCHES = [
  { name: 'bone', role: 'Page, disabled, row lines', className: 'bg-bone' },
  { name: 'paper', role: 'Panels, inputs', className: 'bg-paper' },
  { name: 'ink', role: 'Text, borders, shadows', className: 'bg-ink' },
  { name: 'ink-soft', role: 'Secondary text', className: 'bg-ink-soft' },
  { name: 'yellow', role: 'The measurement, the action', className: 'bg-yellow' },
  { name: 'blue', role: 'Status, progress, data', className: 'bg-blue' },
  { name: 'red', role: 'Something needs attention', className: 'bg-red' },
] as const

type DemoRow = { day: string; weight: string; best: boolean }
const DEMO_ROWS: DemoRow[] = [
  { day: 'Mon 14 Dec', weight: '80.0 kg', best: false },
  { day: 'Tue 15 Dec', weight: '79.4 kg', best: true },
  { day: 'Wed 16 Dec', weight: '—', best: false },
]

export default function StyleGuidePage() {
  const [range, setRange] = useState<'4' | '12' | 'all'>('4')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [part, setPart] = useState<'waist' | 'hip'>('waist')

  return (
    <main className="mx-auto flex max-w-measure flex-col gap-8 px-6 pt-10 pb-20">
      <header>
        <h1 className="m-0 font-display text-hero leading-hero tracking-hero uppercase">
          Style guide
        </h1>
        <p className="mt-3 max-w-copy text-base">
          Tokens and components as they render. Source of truth: design-system.md.
        </p>
      </header>

      <Section title="Colour">
        <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 sm:grid-cols-4">
          {SWATCHES.map((swatch) => (
            <li key={swatch.name} className="border-3 border-ink bg-paper">
              <div className={`h-16 border-b-3 border-ink ${swatch.className}`} />
              <div className="p-2">
                <p className="m-0 font-num text-sm font-semibold">{swatch.name}</p>
                <p className="m-0 text-xs text-ink-soft">{swatch.role}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Type">
        <div className="flex flex-col gap-3">
          <p className="m-0 font-display text-hero leading-hero tracking-hero uppercase">Hero</p>
          <p className="m-0 font-display text-title uppercase">Page title</p>
          <SectionTitle>Section label</SectionTitle>
          <p className="m-0 text-base">Body text, 16px with a 1.5 line height.</p>
          <p className="m-0 text-sm font-semibold">Small emphasis, 14px.</p>
          <p className="m-0 text-xs text-ink-soft">A note, 12px in ink-soft.</p>
          <p className="m-0 font-num text-readout font-semibold tabular-nums">79.4 kg</p>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap gap-4">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
          <Button compact>Compact</Button>
        </div>
      </Section>

      <Section title="Tags and notices">
        <div className="mb-4 flex flex-wrap gap-2">
          <Tag>5 of 7 days</Tag>
          <Tag variant="blue">So far</Tag>
          <Tag variant="yellow">Best</Tag>
          <Tag variant="red">Failed</Tag>
        </div>
        <div className="flex flex-col gap-3">
          <Notice>This differs by 3.5 kg from 14 Dec 2026. Check the value before saving.</Notice>
          <Notice variant="info">Your data stays on this device.</Notice>
        </div>
      </Section>

      <Section title="Fields">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date" type="date" defaultValue="2026-12-18" />
          <Field label="Weight (kg)" numeric inputMode="decimal" defaultValue="79.5" />
          <Field
            label="Weight (kg)"
            numeric
            defaultValue="19"
            error="Enter a weight between 20 and 400 kg."
          />
          <Field label="Disabled" disabled defaultValue="Not editable" />
          <Field label="Upper waist (cm)" hint="3 cm above the navel" numeric defaultValue="80.5" />
          <Select
            label="Select"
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

      <Panel title="Panel with a table" aside={<Tag>2 of 7 days</Tag>}>
        <DataTable
          caption="Example rows"
          columns={[
            { key: 'day', header: 'Day', render: (row: DemoRow) => row.day },
            { key: 'weight', header: 'Weight', numeric: true, render: (row) => row.weight },
            {
              key: 'note',
              header: 'Note',
              hideOnNarrow: true,
              render: (row) => (row.best ? 'Lowest' : ''),
            },
          ]}
          rows={DEMO_ROWS}
          getRowKey={(row) => row.day}
          isHighlighted={(row) => row.best}
        />
      </Panel>

      <Section title="Meter">
        <Meter label="Example progress" value={0.6} />
      </Section>

      <Section title="Empty state">
        <EmptyBlock title="No weigh-ins yet">
          Log your first weight above. One a day is enough.
        </EmptyBlock>
      </Section>

      <Section title="Dialog">
        <div>
          <Button variant="danger" onClick={() => setDialogOpen(true)}>
            Open the confirmation
          </Button>
        </div>
        <ConfirmDialog
          open={dialogOpen}
          title="Delete this entry?"
          confirmLabel="Delete"
          tone="danger"
          onConfirm={() => setDialogOpen(false)}
          onCancel={() => setDialogOpen(false)}
        >
          80.0 kg on 14 Dec 2026 will be removed.
        </ConfirmDialog>
      </Section>
    </main>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <SectionTitle>{title}</SectionTitle>
      {children}
    </section>
  )
}
