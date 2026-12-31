import { Check, Loader2, Monitor, Moon, Sun } from 'lucide-react'

const ICONS = {
  light: Sun,
  dark: Moon,
  system: Monitor,
}

/* Intentional representative colors — do NOT replace with workspace tokens */
function LightPreview() {
  return (
    <div className="flex h-full w-full flex-col gap-1.5 rounded-md bg-[#F4F4F5] p-2 ring-1 ring-black/[0.06]">
      <div className="flex items-center gap-1">
        <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />
        <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />
        <span className="ml-auto h-1.5 w-6 rounded-full bg-indigo-600/85" />
      </div>
      <div className="flex flex-1 gap-1.5">
        <div className="w-1/4 rounded bg-white shadow-sm ring-1 ring-zinc-200" />
        <div className="flex flex-1 flex-col gap-1 rounded bg-white p-1.5 shadow-sm ring-1 ring-zinc-200">
          <div className="h-1.5 w-2/3 rounded-full bg-zinc-300" />
          <div className="h-1.5 w-1/2 rounded-full bg-zinc-200" />
        </div>
      </div>
    </div>
  )
}

function DarkPreview() {
  return (
    <div className="flex h-full w-full flex-col gap-1.5 rounded-md bg-[#09090B] p-2 ring-1 ring-white/[0.08]">
      <div className="flex items-center gap-1">
        <span className="h-1.5 w-1.5 rounded-full bg-zinc-700" />
        <span className="h-1.5 w-1.5 rounded-full bg-zinc-700" />
        <span className="ml-auto h-1.5 w-6 rounded-full bg-indigo-500/85" />
      </div>
      <div className="flex flex-1 gap-1.5">
        <div className="w-1/4 rounded bg-[#18181B] ring-1 ring-white/[0.06]" />
        <div className="flex flex-1 flex-col gap-1 rounded bg-[#18181B] p-1.5 ring-1 ring-white/[0.06]">
          <div className="h-1.5 w-2/3 rounded-full bg-zinc-600" />
          <div className="h-1.5 w-1/2 rounded-full bg-zinc-700" />
        </div>
      </div>
    </div>
  )
}

function SystemPreview() {
  return (
    <div className="grid h-full w-full grid-cols-2 overflow-hidden rounded-md ring-1 ring-black/[0.08]">
      <div className="flex flex-col gap-1.5 bg-[#F4F4F5] p-2 pr-1">
        <div className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />
          <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />
        </div>
        <div className="flex-1 rounded-l bg-white p-1.5 ring-1 ring-zinc-200">
          <div className="h-1.5 w-full rounded-full bg-zinc-300" />
        </div>
      </div>
      <div className="flex flex-col gap-1.5 bg-[#09090B] p-2 pl-1">
        <div className="flex items-center justify-end">
          <span className="h-1.5 w-5 rounded-full bg-indigo-500/85" />
        </div>
        <div className="flex-1 rounded-r bg-[#18181B] p-1.5 ring-1 ring-white/[0.06]">
          <div className="h-1.5 w-3/4 rounded-full bg-zinc-600" />
        </div>
      </div>
    </div>
  )
}

export default function ThemePreviewCard({
  option,
  isSelected,
  isPending,
  disabled,
  tabIndex,
  onSelect,
  onKeyDown,
}) {
  const Icon = ICONS[option.value] ?? Monitor

  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      disabled={disabled}
      tabIndex={tabIndex}
      onClick={() => onSelect(option.value)}
      onKeyDown={onKeyDown}
      data-theme-option={option.value}
      className={`group flex w-full flex-col rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed ${
        isSelected
          ? 'border-accent-border bg-accent-subtle'
          : 'border-subtle bg-surface-secondary hover:border-strong hover:bg-surface-hover'
      } ${disabled && !isPending ? 'opacity-60' : ''}`}
    >
      <div className="h-16 w-full" aria-hidden="true">
        {option.value === 'light' && <LightPreview />}
        {option.value === 'dark' && <DarkPreview />}
        {option.value === 'system' && <SystemPreview />}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon
            className={`h-4 w-4 ${isSelected ? 'text-accent-text' : 'text-muted'}`}
            aria-hidden="true"
          />
          <span className="font-sans text-sm font-semibold text-primary">
            {option.label}
          </span>
        </div>

        <span
          aria-hidden="true"
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
            isPending
              ? 'border-accent-border bg-accent-subtle text-accent-text'
              : isSelected
                ? 'border-accent bg-accent text-accent-foreground'
                : 'border-strong bg-transparent'
          }`}
        >
          {isPending ? (
            <Loader2 className="h-3 w-3 motion-safe:animate-spin" />
          ) : isSelected ? (
            <Check className="h-3 w-3" strokeWidth={2.5} />
          ) : null}
        </span>
      </div>

      <p className="mt-1 font-sans text-xs text-muted">{option.description}</p>
    </button>
  )
}
