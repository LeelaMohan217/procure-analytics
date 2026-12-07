import { Loader2 } from 'lucide-react'

/** Blurs the whole screen, blocks clicks, and shows a message in the center. */
export default function LoadingOverlay({ message = 'Hold on, fetching the data…' }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/40 backdrop-blur-sm transition-opacity duration-200 starting:opacity-0">
      <div
        role="status"
        className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 transition-[scale,opacity] duration-200 ease-out starting:scale-95 starting:opacity-0 text-sm text-slate-700 shadow-xl shadow-slate-900/10"
      >
        <Loader2 className="size-5 animate-spin text-indigo-600" />
        {message}
      </div>
    </div>
  )
}
