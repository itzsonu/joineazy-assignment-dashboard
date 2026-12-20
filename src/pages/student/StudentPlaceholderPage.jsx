import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, LogOut } from 'lucide-react'
import { Avatar, Logo } from '@/components/common'
import { useAuth } from '@/hooks/useAuth'
import { ROLES, ROUTES } from '@/utils/constants'

/**
 * Temporary Phase 3 placeholder for the protected Student Portal.
 * Actual Student Dashboard & Assignments screens are deferred to Phase 4.
 */
export function StudentPlaceholderPage() {
  const { currentUser, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate(ROUTES.LOGIN, { replace: true })
  }

  return (
    <div className="min-h-screen bg-canvas-ivory text-text-ink">
      <header className="h-topbar border-b border-border-sand bg-surface-white">
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between px-6">
          <Logo variant="light" roleBadge={ROLES.STUDENT} />
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 sm:flex">
              <Avatar user={currentUser} size="md" />
              <span className="text-xs font-semibold text-text-ink">
                {currentUser?.name}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-3 py-1.5 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-12">
        <div className="je-card p-8">
          <span className="inline-flex rounded-full border border-brand-sage-border bg-brand-sage-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-pine">
            Phase 3 Placeholder · Authenticated Student Route
          </span>

          <h1 className="je-heading-editorial mt-4 text-3xl">
            Welcome, {currentUser?.name}.
          </h1>
          <p className="mt-2 text-sm text-text-umber">
            Your student session is active and persisted in{' '}
            <span className="je-code text-xs text-text-ink">localStorage</span>.
            The Student Dashboard, assignment listing, and submission flow are
            intentionally deferred to Phase 4.
          </p>

          <dl className="mt-6 grid gap-3 rounded-[8px] border border-border-sand bg-canvas-ivory p-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-text-ash">User ID</dt>
              <dd className="je-code mt-0.5 font-medium text-text-ink">
                {currentUser?.id}
              </dd>
            </div>
            <div>
              <dt className="text-text-ash">Role</dt>
              <dd className="mt-0.5 font-medium text-brand-pine uppercase">
                {currentUser?.role}
              </dd>
            </div>
            <div>
              <dt className="text-text-ash">Email</dt>
              <dd className="je-code mt-0.5 font-medium text-text-ink">
                {currentUser?.email}
              </dd>
            </div>
            <div>
              <dt className="text-text-ash">Cohort</dt>
              <dd className="mt-0.5 font-medium text-text-ink">
                {currentUser?.subtitle}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover"
            >
              Switch Account (Log out)
            </button>
            <Link
              to={ROUTES.ADMIN_HOME}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-border-sand px-4 py-2 text-xs font-medium text-text-umber transition-colors hover:bg-canvas-ivory hover:text-text-ink"
            >
              Test Admin route guard
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
