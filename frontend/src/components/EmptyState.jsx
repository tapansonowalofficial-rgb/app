import React from "react";

export default function EmptyState({ Icon, title, description, action }) {
  return (
    <div className="py-12 text-center" role="status" aria-live="polite">
      <div className="h-14 w-14 rounded-2xl bg-white/[0.04] border border-white/10 grid place-items-center mx-auto ring-grad">
        <Icon className="h-6 w-6 text-emerald-300" strokeWidth={1.5} />
      </div>
      <div className="mt-4 font-display text-lg">{title}</div>
      {description && <div className="text-sm text-white/55 mt-1.5 max-w-sm mx-auto">{description}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
