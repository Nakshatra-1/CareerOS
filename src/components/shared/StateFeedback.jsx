import { AlertCircle, Inbox, Loader2, RefreshCw } from 'lucide-react';

export function LoadingState({ message = 'Loading...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="surface-card flex flex-col items-center justify-center rounded-2xl p-10 text-center"
    >
      <Loader2 className="h-7 w-7 animate-spin text-[#D99A52]" />
      <p className="mt-3 text-sm font-medium text-[#B6A695]">{message}</p>
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to complete this action right now.',
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-[#D96B52]/35 bg-[#3A1F1A]/85 p-4 text-[#F1E5D5]"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#F1A391]" />
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-[#F1E5D5]">{title}</h3>
          <p className="mt-1 text-sm text-[#E5BEB5]">{message}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-3 py-1.5 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  description = 'Get started using the action below.',
  action,
}) {
  return (
    <div className="surface-card flex flex-col items-center justify-center rounded-2xl border-dashed border-[#F1E5D5]/15 px-6 py-10 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D99A52]/25 bg-[#30231C] text-[#D99A52]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-base font-semibold text-[#F1E5D5]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[#B6A695]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
