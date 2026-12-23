import { ExternalLink, Link2Off } from 'lucide-react'
import { GoogleDriveIcon, OneDriveIcon } from '@/assets/icons'
import {
  formatDriveLinkCount,
  getAssignmentResourceLinks,
  getResourceProvider,
} from '@/utils/assignmentUtils'

/**
 * Canonical resource link count chip.
 * Supports passing `assignment` (counts OneDrive/SharePoint + Google Drive links)
 * or legacy numeric `count`.
 */
export function DriveLinkPill({ count, assignment = null, className = '' }) {
  const resources = assignment ? getAssignmentResourceLinks(assignment) : null
  const finalCount = resources ? resources.length : Number(count ?? 0)
  const hasOneDrive = resources
    ? resources.some((item) => item.provider === 'onedrive')
    : false
  const hasDrive = resources
    ? resources.some((item) => item.provider !== 'onedrive')
    : true
  const Icon = hasOneDrive && !hasDrive ? OneDriveIcon : GoogleDriveIcon

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-border-sand bg-canvas-ivory px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-text-umber ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {formatDriveLinkCount(finalCount, { hasOneDrive, hasDrive })}
    </span>
  )
}

/**
 * Google Drive material card.
 * - Genuine HTTPS Google Drive/Docs links render as safe external anchors.
 * - Demo placeholders or missing/invalid URLs render an honest non-clickable state.
 */
export function DriveLinkCard({
  label,
  url,
  isDemoPlaceholder = false,
  placeholderProvider = null,
}) {
  const provider = isDemoPlaceholder ? null : getResourceProvider(url)
  const hasValidLink = provider !== null
  const isOneDrive = provider === 'onedrive' || placeholderProvider === 'onedrive'
  const Icon = isOneDrive ? OneDriveIcon : GoogleDriveIcon
  const providerLabel = isOneDrive ? 'OneDrive' : 'Google Drive'

  if (!hasValidLink) {
    const isPendingOneDrive = placeholderProvider === 'onedrive'
    return (
      <div
        role="note"
        aria-label={`${label} — ${isPendingOneDrive ? 'pending manual OneDrive link' : 'demo placeholder, no external link available'}`}
        className="flex items-center gap-3 rounded-[10px] border border-dashed border-border-sand bg-canvas-ivory px-3.5 py-3"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-border-sand bg-surface-white opacity-75">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-medium text-text-umber">{label}</p>
            <span className="shrink-0 rounded-full border border-status-neutral-border bg-status-neutral-bg px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-status-neutral-text uppercase">
              {isPendingOneDrive ? 'Pending' : 'Demo'}
            </span>
          </div>
          <p className="text-[11px] text-text-ash">
            {isPendingOneDrive
              ? 'Pending manual OneDrive link · Not yet attached'
              : 'Demo placeholder · No Drive file linked'}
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
