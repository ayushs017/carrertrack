import type { ApplicationStatus, InterviewOutcome, Priority } from '../types';

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`badge badge-${priority.toLowerCase()}`}>{priority}</span>;
}

export function OutcomeBadge({ outcome }: { outcome: InterviewOutcome }) {
  return <span className={`badge badge-${outcome.toLowerCase()}`}>{outcome}</span>;
}
