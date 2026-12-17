export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function toLocalDateTimeInput(iso?: string | null): string {
  if (!iso) {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(11, 0, 0, 0);
    return toLocalDateTimeInput(d.toISOString());
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function getCountdownLabel(iso: string): { text: string; urgent: boolean } {
  const target = new Date(iso).getTime();
  if (Number.isNaN(target)) return { text: '', urgent: false };
  const diffMs = target - Date.now();
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffMs < 0) return { text: 'Past scheduled time', urgent: false };
  if (diffHours < 24) return { text: diffHours <= 1 ? 'Within 1 hour' : `In ${diffHours}h`, urgent: true };
  if (diffDays === 1) return { text: 'Tomorrow', urgent: true };
  return { text: `In ${diffDays} days`, urgent: diffDays <= 3 };
}

export function isHttpUrl(str?: string | null): boolean {
  if (!str) return false;
  return /^https?:\/\//i.test(str.trim());
}
