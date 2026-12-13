import { ArrowRightLeft, CalendarDays, Mail, Phone, StickyNote } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ActivityType } from '../lib/types'

export const ACTIVITY_ICON: Record<ActivityType, ReactNode> = {
  note: <StickyNote aria-hidden="true" className="size-3.5" />,
  call: <Phone aria-hidden="true" className="size-3.5" />,
  email: <Mail aria-hidden="true" className="size-3.5" />,
  meeting: <CalendarDays aria-hidden="true" className="size-3.5" />,
  stage_change: <ArrowRightLeft aria-hidden="true" className="size-3.5" />,
}
