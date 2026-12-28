export default function ModernLoader({ message = "Loading status data" }) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-5" role="status">
      <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-[var(--fill)] border-t-[var(--text-muted)]" />
      <p className="text-sm text-[var(--text-muted)]">{message}</p>
    </div>
  );
}
