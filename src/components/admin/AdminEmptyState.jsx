import { Clock3, FolderPlus, SearchX, Users } from 'lucide-react'

/**
 * Reusable empty states for the Admin / Faculty Console (v2.0 §4.7 & §5).
 * Variants: "no-assignments" | "no-submissions" | "no-results" | "no-students"
 */
export function AdminEmptyState({
  variant = 'no-assignments',
  title,
  description,
  action = null,
}) {
  const iconConfig = {
    'no-assignments': {
      Icon: FolderPlus,
      defaultTitle: 'No assignments created yet',
      defaultDescription:
        'Create your first assignment to share Google Drive materials and track student progress.',
    },
    'no-submissions': {
      Icon: Clock3,
      defaultTitle: 'Waiting for submissions',
      defaultDescription:
        "Assigned students haven't confirmed completion yet. Share a quick reminder to keep the cohort on schedule.",
    },
    'no-results': {
      Icon: SearchX,
      defaultTitle: 'No matching results',
      defaultDescription:
        'Try adjusting your search query or active filter pills.',
    },
    'no-students': {
      Icon: Users,
      defaultTitle: 'No students found',
      defaultDescription:
        'No students match your current search or completion filter.',
    },
  }

  const preset = iconConfig[variant] ?? iconConfig['no-assignments']
  const Icon = preset.Icon

  return (
    <div className="je-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-border-sand bg-canvas-ivory">
        <Icon className="h-6 w-6 text-brand-pine" aria-hidden="true" />
      </div>
      <h3 className="je-heading-editorial text-xl text-text-ink">
        {title || preset.defaultTitle}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-text-umber">
        {description || preset.defaultDescription}
      </p>
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2.5">{action}</div>}
    </div>
  )
}
