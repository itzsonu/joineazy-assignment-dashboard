import { SearchX } from 'lucide-react'
import { EmptyTrayIllustration } from '@/assets/illustrations'

/**
 * Dual-mode empty state for Student assignment views (v2.0 §4.3 & §5):
 * - "empty": student has zero assigned coursework
 * - "no-results": active search/filter yields zero matches (offers Clear Filters)
 */
export function StudentEmptyState({
  mode = 'empty',
  title,
  description,
  onClearFilters = null,
}) {
  const isNoResults = mode === 'no-results'

  return (
    <div className="je-card flex flex-col items-center justify-center px-6 py-14 text-center">
      {isNoResults ? (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-border-sand bg-canvas-ivory">
          <SearchX className="h-6 w-6 text-text-umber" aria-hidden="true" />
        </div>
      ) : (
        <div className="mb-3">
          <EmptyTrayIllustration className="h-24 w-28" />
        </div>
      )}

      <h3 className="je-heading-editorial text-xl text-text-ink">
        {title || (isNoResults ? 'No matching assignments' : 'No assignments yet')}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-text-umber">
        {description ||
          (isNoResults
            ? 'Try adjusting your search query or status filter to find your coursework.'
            : "Your professors haven't published coursework to your cohort yet. Check back soon.")}
      </p>

      {isNoResults && onClearFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-5 rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
        >
          Clear Filters
        </button>
      )}
    </div>
  )
}
