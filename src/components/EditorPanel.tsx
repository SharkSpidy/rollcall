import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Plus, RotateCcw, Trash2, FileX2 } from 'lucide-react'
import type { CallSheet, CastMember, Scene } from '../types/callSheet'
import { createId } from '../utils/timeline'

interface Props {
  sheet: CallSheet
  onChange: (next: CallSheet) => void
  onClear: () => void
  onLoadSample: () => void
}

const input =
  'h-11 lg:h-10 w-full min-w-0 rounded-lg border border-line bg-surface px-3 text-base lg:text-sm text-ink placeholder:text-muted/60 outline-none transition focus:border-ink focus:ring-2 focus:ring-signal/30'
const mono = 'font-mono tabular-nums'
const iconBtn =
  'inline-flex h-11 w-11 lg:h-10 lg:w-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors cursor-pointer'

function Section({ title, count, hint, children }: { title: string; count?: number; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-xs font-bold tracking-[0.16em] text-muted uppercase">
          {title}
          {count !== undefined && <span className="ml-2 text-ink/40">{count}</span>}
        </h2>
        {hint && <span className="text-xs text-muted/80">{hint}</span>}
      </div>
      {children}
    </section>
  )
}

function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      {children}
    </label>
  )
}

/** Two-step button: first click arms it, second click confirms. */
function ConfirmButton({
  label,
  confirmLabel,
  icon,
  onConfirm,
  danger,
}: {
  label: string
  confirmLabel: string
  icon: ReactNode
  onConfirm: () => void
  danger?: boolean
}) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(t)
  }, [armed])

  if (!armed) {
    return (
      <button
        type="button"
        onClick={() => setArmed(true)}
        className="inline-flex h-11 lg:h-10 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-medium text-muted transition-colors hover:border-ink hover:text-ink"
      >
        {icon}
        {label}
      </button>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5" role="group" aria-label={`Confirm: ${label}`}>
      <button
        type="button"
        onClick={() => {
          setArmed(false)
          onConfirm()
        }}
        className={`h-11 lg:h-10 cursor-pointer rounded-lg px-3 text-sm font-semibold ${
          danger ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-ink text-on-ink hover:bg-ink/85'
        }`}
      >
        {confirmLabel}
      </button>
      <button
        type="button"
        onClick={() => setArmed(false)}
        className="h-11 lg:h-10 cursor-pointer rounded-lg px-3 text-sm font-medium text-muted hover:bg-surface"
      >
        Cancel
      </button>
    </span>
  )
}

/* ---------------- Scenes ---------------- */

function SceneRow({ scene, onUpdate, onDelete }: { scene: Scene; onUpdate: (s: Scene) => void; onDelete: () => void }) {
  const label = scene.number ? `scene ${scene.number}` : 'scene'
  return (
    <li className="rounded-xl border border-line bg-surface p-2 space-y-2">
      <div className="flex items-center gap-2">
        <input
          aria-label={`Scene number (${label})`}
          className={`${input} ${mono} w-20! shrink-0 text-center font-semibold uppercase`}
          value={scene.number}
          placeholder="1A"
          onChange={(e) => onUpdate({ ...scene, number: e.target.value })}
        />
        <input
          aria-label={`Time (${label})`}
          type="time"
          className={`${input} ${mono}`}
          value={scene.time}
          onChange={(e) => onUpdate({ ...scene, time: e.target.value })}
        />
        <button
          type="button"
          aria-label={`Delete ${label}`}
          onClick={onDelete}
          className={`${iconBtn} hover:bg-red-50 hover:text-red-600`}
        >
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </div>
      <input
        aria-label={`Description (${label})`}
        className={input}
        value={scene.description}
        placeholder="INT. DINER - Maya confronts Sam"
        onChange={(e) => onUpdate({ ...scene, description: e.target.value })}
      />
    </li>
  )
}

function AddScene({ onAdd }: { onAdd: (s: Scene) => void }) {
  const [draft, setDraft] = useState({ number: '', description: '', time: '' })
  const firstRef = useRef<HTMLInputElement>(null)
  const canAdd = draft.number.trim() !== '' || draft.description.trim() !== ''

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!canAdd) return
    onAdd({
      id: createId(),
      number: draft.number.trim().toUpperCase(),
      description: draft.description.trim(),
      time: draft.time,
    })
    setDraft({ number: '', description: '', time: '' })
    firstRef.current?.focus()
  }

  return (
    <form onSubmit={submit} className="space-y-2 rounded-xl border border-dashed border-ink/25 bg-surface/60 p-2">
      <div className="flex items-center gap-2">
        <input
          ref={firstRef}
          aria-label="New scene number"
          className={`${input} ${mono} w-20! shrink-0 text-center font-semibold uppercase`}
          value={draft.number}
          placeholder="Sc #"
          onChange={(e) => setDraft({ ...draft, number: e.target.value })}
        />
        <input
          aria-label="New scene time"
          type="time"
          className={`${input} ${mono}`}
          value={draft.time}
          onChange={(e) => setDraft({ ...draft, time: e.target.value })}
        />
        <button
          type="submit"
          disabled={!canAdd}
          aria-label="Add scene"
          className={`${iconBtn} bg-ink text-on-ink hover:bg-ink/85 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted`}
        >
          <Plus size={18} aria-hidden="true" />
        </button>
      </div>
      <input
        aria-label="New scene description"
        className={input}
        value={draft.description}
        placeholder="Description — press Enter to add"
        onChange={(e) => setDraft({ ...draft, description: e.target.value })}
      />
    </form>
  )
}

/* ---------------- Cast ---------------- */

function CastRow({ member, onUpdate, onDelete }: { member: CastMember; onUpdate: (c: CastMember) => void; onDelete: () => void }) {
  const label = member.actor ? member.actor : 'cast member'
  return (
    <li className="rounded-xl border border-line bg-surface p-2 space-y-2">
      <div className="flex items-center gap-2">
        <input
          aria-label={`Actor name (${label})`}
          className={input}
          value={member.actor}
          placeholder="Actor name"
          onChange={(e) => onUpdate({ ...member, actor: e.target.value })}
        />
        <input
          aria-label={`Call time (${label})`}
          type="time"
          className={`${input} ${mono} w-36! shrink-0`}
          value={member.time}
          onChange={(e) => onUpdate({ ...member, time: e.target.value })}
        />
        <button
          type="button"
          aria-label={`Delete ${label}`}
          onClick={onDelete}
          className={`${iconBtn} hover:bg-red-50 hover:text-red-600`}
        >
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </div>
      <input
        aria-label={`Character (${label})`}
        className={input}
        value={member.character}
        placeholder="Character"
        onChange={(e) => onUpdate({ ...member, character: e.target.value })}
      />
    </li>
  )
}

function AddCast({ onAdd }: { onAdd: (c: CastMember) => void }) {
  const [draft, setDraft] = useState({ actor: '', character: '', time: '' })
  const firstRef = useRef<HTMLInputElement>(null)
  const canAdd = draft.actor.trim() !== ''

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!canAdd) return
    onAdd({
      id: createId(),
      actor: draft.actor.trim(),
      character: draft.character.trim(),
      time: draft.time,
    })
    setDraft({ actor: '', character: '', time: '' })
    firstRef.current?.focus()
  }

  return (
    <form onSubmit={submit} className="space-y-2 rounded-xl border border-dashed border-ink/25 bg-surface/60 p-2">
      <div className="flex items-center gap-2">
        <input
          ref={firstRef}
          aria-label="New actor name"
          className={input}
          value={draft.actor}
          placeholder="Actor name"
          onChange={(e) => setDraft({ ...draft, actor: e.target.value })}
        />
        <input
          aria-label="New call time"
          type="time"
          className={`${input} ${mono} w-36! shrink-0`}
          value={draft.time}
          onChange={(e) => setDraft({ ...draft, time: e.target.value })}
        />
        <button
          type="submit"
          disabled={!canAdd}
          aria-label="Add cast member"
          className={`${iconBtn} bg-ink text-on-ink hover:bg-ink/85 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted`}
        >
          <Plus size={18} aria-hidden="true" />
        </button>
      </div>
      <input
        aria-label="New character"
        className={input}
        value={draft.character}
        placeholder="Character — press Enter to add"
        onChange={(e) => setDraft({ ...draft, character: e.target.value })}
      />
    </form>
  )
}

/* ---------------- Panel ---------------- */

export function EditorPanel({ sheet, onChange, onClear, onLoadSample }: Props) {
  const set = <K extends keyof CallSheet>(key: K, value: CallSheet[K]) => onChange({ ...sheet, [key]: value })

  return (
    <div className="space-y-7 px-3 py-5 sm:px-5">
      <Section title="Shoot day">
        <div className="space-y-3">
          <Field label="Production title">
            <input
              className={input}
              value={sheet.title}
              placeholder="Untitled Shoot"
              onChange={(e) => set('title', e.target.value)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Shoot date">
              <input
                type="date"
                className={`${input} ${mono}`}
                value={sheet.date}
                onChange={(e) => set('date', e.target.value)}
              />
            </Field>
            <Field label="General call">
              <input
                type="time"
                className={`${input} ${mono}`}
                value={sheet.generalCall}
                onChange={(e) => set('generalCall', e.target.value)}
              />
            </Field>
          </div>
          <Field label="Location">
            <input
              className={input}
              value={sheet.location}
              placeholder="Address or place name"
              onChange={(e) => set('location', e.target.value)}
            />
          </Field>
        </div>
      </Section>

      <Section title="Scenes" count={sheet.scenes.length}>
        <ul className="space-y-2">
          {sheet.scenes.map((scene) => (
            <SceneRow
              key={scene.id}
              scene={scene}
              onUpdate={(next) => set('scenes', sheet.scenes.map((s) => (s.id === scene.id ? next : s)))}
              onDelete={() => set('scenes', sheet.scenes.filter((s) => s.id !== scene.id))}
            />
          ))}
        </ul>
        <AddScene onAdd={(scene) => set('scenes', [...sheet.scenes, scene])} />
      </Section>

      <Section title="Cast" count={sheet.cast.length}>
        <ul className="space-y-2">
          {sheet.cast.map((member) => (
            <CastRow
              key={member.id}
              member={member}
              onUpdate={(next) => set('cast', sheet.cast.map((c) => (c.id === member.id ? next : c)))}
              onDelete={() => set('cast', sheet.cast.filter((c) => c.id !== member.id))}
            />
          ))}
        </ul>
        <AddCast onAdd={(member) => set('cast', [...sheet.cast, member])} />
      </Section>

      <Section title="Sheet">
        <div className="flex flex-wrap items-center gap-2">
          <ConfirmButton
            label="Clear Sheet"
            confirmLabel="Yes, clear everything"
            icon={<FileX2 size={16} aria-hidden="true" />}
            onConfirm={onClear}
            danger
          />
          <ConfirmButton
            label="Load Sample"
            confirmLabel="Replace with sample"
            icon={<RotateCcw size={16} aria-hidden="true" />}
            onConfirm={onLoadSample}
          />
        </div>
        <p className="text-xs text-muted">Changes save automatically in this browser.</p>
      </Section>
    </div>
  )
}
