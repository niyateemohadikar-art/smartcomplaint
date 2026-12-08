import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Inbox,
  Lock,
  RotateCcw,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { STATUS_META } from '../utils/constants.js';

const STATUS_ICONS = {
  SUBMITTED: Inbox,
  TRIAGED: Sparkles,
  ASSIGNED: Clock,
  IN_PROGRESS: Wrench,
  RESOLVED: CheckCircle2,
  CLOSED: Lock,
  REOPENED: RotateCcw,
};

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || {
    label: status || 'Unknown',
    classes: 'bg-slate-100 text-slate-800 border-slate-300',
  };
  const Icon = STATUS_ICONS[status] || AlertCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
