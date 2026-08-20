export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 bg-error-container border border-error rounded-lg px-4 py-3">
      <span className="material-symbols-outlined text-error text-xl" aria-hidden>
        error
      </span>
      <p className="font-body-md text-body-md text-on-error-container">{message}</p>
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 bg-surface-container-low border border-success-emerald rounded-lg px-4 py-3">
      <span className="material-symbols-outlined text-success-emerald text-xl" aria-hidden>
        check_circle
      </span>
      <p className="font-body-md text-body-md text-on-surface">{message}</p>
    </div>
  );
}
