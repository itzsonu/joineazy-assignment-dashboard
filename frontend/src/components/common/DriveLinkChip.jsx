import { ExternalLink, Link2Off } from 'lucide-react'
import { GoogleDriveIcon, OneDriveIcon } from '@/assets/icons'
import {
  formatDriveLinkCount,
  getResourceProvider,
} from '@/utils/assignmentUtils'

/**
 * Canonical Google Drive count chip (v2.0 §1.3).
 * Uses multicolor Drive triangle + "1 Drive link" / "2 Drive links".
 */
export function DriveLinkPill({ count, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-border-sand bg-canvas-ivory px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-text-umber ${className}`}
    >
      <GoogleDriveIcon className="h-3.5 w-3.5 shrink-0" />
      {formatDriveLinkCount(count)}
    </span>
  )
}

/**
 * Google Drive material card.
 * - Genuine HTTPS Google Drive/Docs links render as safe external anchors.
 * - Demo placeholders or missing/invalid URLs render an honest non-clickable state.
 */
export function DriveLinkCard({ label, url, isDemoPlaceholder = false }) {
  const provider = isDemoPlaceholder ? null : getResourceProvider(url)
  const hasValidLink = provider !== null
  const isOneDrive = provider === 'onedrive'
  const Icon = isOneDrive ? OneDriveIcon : GoogleDriveIcon
  const providerLabel = isOneDrive ? 'OneDrive' : 'Google Drive'

  if (!hasValidLink) {
    return (
      <div
        role="note"
        aria-label={`${label} — demo placeholder, no external link available`}
        className="flex items-center gap-3 rounded-[10px] border border-dashed border-border-sand bg-canvas-ivory px-3.5 py-3"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-border-sand bg-surface-white opacity-75">
          <GoogleDriveIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-medium text-text-umber">{label}</p>
            <span className="shrink-0 rounded-full border border-status-neutral-border bg-status-neutral-bg px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-status-neutral-text uppercase">
              Demo
            </span>
          </div>
          <p className="text-[11px] text-text-ash">
            Demo placeholder · No Drive file linked
          </p>
        </div>
        <Link2Off
          className="h-4 w-4 shrink-0 text-text-ash"
          aria-hidden="true"
        />
      </div>
    )
  }

  return (
    <a
      href={url.trim()}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-3 rounded-[10px] border border-border-sand bg-surface-white px-3.5 py-3 transition-colors hover:border-brand-pine/50 hover:bg-canvas-ivory"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-border-sand bg-canvas-ivory">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-text-ink group-hover:text-brand-pine">
          {label}
        </p>
        <p className="text-[11px] text-text-ash">
          {providerLabel} · Opens in new tab
        </p>
      </div>
      <ExternalLink
        className="h-4 w-4 shrink-0 text-text-ash transition-colors group-hover:text-brand-pine"
        aria-hidden="true"
      />
    </a>
  )
}
