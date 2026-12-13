import type { ActivityType, Stage } from './types'

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(' ')
}

export const STAGE_STYLE: Record<Stage, { badge: string; bar: string; text: string; dot: string }> = {
  lead: { badge: 'bg-stage-lead-soft text-stage-lead', bar: 'bg-stage-lead-bar', text: 'text-stage-lead', dot: 'bg-stage-lead-bar' },
  qualified: { badge: 'bg-stage-qualified-soft text-stage-qualified', bar: 'bg-stage-qualified-bar', text: 'text-stage-qualified', dot: 'bg-stage-qualified-bar' },
  proposal: { badge: 'bg-stage-proposal-soft text-stage-proposal', bar: 'bg-stage-proposal-bar', text: 'text-stage-proposal', dot: 'bg-stage-proposal-bar' },
  negotiation: { badge: 'bg-stage-negotiation-soft text-stage-negotiation', bar: 'bg-stage-negotiation-bar', text: 'text-stage-negotiation', dot: 'bg-stage-negotiation-bar' },
  won: { badge: 'bg-stage-won-soft text-stage-won', bar: 'bg-stage-won-bar', text: 'text-stage-won', dot: 'bg-stage-won-bar' },
  lost: { badge: 'bg-stage-lost-soft text-stage-lost', bar: 'bg-stage-lost-bar', text: 'text-stage-lost', dot: 'bg-stage-lost-bar' },
}

/** Muted monogram tones, picked by a stable hash of the name. */
const TONES = [
  'bg-stage-lead-soft text-stage-lead',
  'bg-stage-qualified-soft text-stage-qualified',
  'bg-stage-proposal-soft text-stage-proposal',
  'bg-stage-negotiation-soft text-stage-negotiation',
  'bg-stage-won-soft text-stage-won',
]

export function toneFor(name: string): string {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
  return TONES[h % TONES.length]
}

export const ACTIVITY_STYLE: Record<ActivityType, string> = {
  note: 'bg-stage-lead-soft text-stage-lead',
  call: 'bg-stage-qualified-soft text-stage-qualified',
  email: 'bg-stage-proposal-soft text-stage-proposal',
  meeting: 'bg-stage-negotiation-soft text-stage-negotiation',
  stage_change: 'bg-accent-soft text-accent',
}
