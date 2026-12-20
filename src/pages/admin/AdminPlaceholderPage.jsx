import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, LogOut } from 'lucide-react'
import { Avatar, Logo } from '@/components/common'
import { useAuth } from '@/hooks/useAuth'
import { ROLES, ROUTES } from '@/utils/constants'

/**
 * Temporary Phase 3 placeholder for the protected Faculty/Admin Console.
 * Actual Analytics Dashboard, Assignment CRUD & Monitoring are deferred to Phase 5.
 */
export function AdminPlaceholderPage() {
  const { currentUser, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate(ROUTES.LOGIN, { replace: true })
  }

  return (
    <div className="flex min-h-screen bg-canvas-ivory text-text-ink">
      {/* Flush Archival Spruce Sidebar (v2.0 §2.2) */}
      <aside className="hidden w-sidebar shrink-0 flex-col justify-between bg-brand-spruce px-4 py-5 text-canvas-ivory md:flex">
        <div>
          <Logo variant="dark" roleBadge={ROLES.ADMIN} />
          <p className="mt-8 px-2 text-[11px] font-semibold tracking-[0.06em] text-canvas-ivory/50 uppercase">
            Console Shell Ready
          </p>
        </div>

        <div className="space-y-3 border-t border-canvas-ivory/15 pt-4">
          <div className="flex items-center gap-2.5">
            <Avatar user={currentUser} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-canvas-ivory">
                {currentUser?.name}
              </p>
              <p className="je-code truncate text-[10px] text-canvas-ivory/65">
                {currentUser?.id}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-1.5 rounded-[8px] border border-canvas-ivory/25 px-3 py-1.5 text-xs font-semibold text-canvas-ivory transition-colors hover:bg-brand-spruce-active"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Log out
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        {/* Mobile Header */}
        <header className="flex h-14 items-center justify-between bg-brand-spruce px-4 text-canvas-ivory md:hidden">
          <Logo variant="dark" roleBadge={ROLES.ADMIN} />
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1 rounded-[8px] border border-canvas-ivory/25 px-2.5 py-1 text-xs font-semibold"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Log out
          </button>
        </header>

        <main className="mx-auto w-full max-w-3xl px-6 py-12">
          <div className="je-card p-8">
            <span className="inline-flex rounded-full border border-accent-terracotta-border bg-accent-terracotta-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent-terracotta-text">
              Phase 3 Placeholder · Authenticated Admin Route
            </span>

            <h1 className="je-heading-editorial mt-4 text-3xl">
              Welcome, {currentUser?.name}.
            </h1>
            <p className="mt-2 text-sm text-text-umber">
              Your faculty session is active and persisted in{' '}
              <span className="je-code text-xs text-text-ink">localStorage</span>.
              Analytics, assignment management, and student tracking tables are
              intentionally deferred to Phase 5.
            </p>

            <dl className="mt-6 grid gap-3 rounded-[8px] border border-border-sand bg-canvas-ivory p-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-text-ash">Instructor ID</dt>
                <dd className="je-code mt-0.5 font-medium text-text-ink">
                  {currentUser?.id}
                </dd>
              </div>
              <div>
                <dt className="text-text-ash">Role</dt>
                <dd className="mt-0.5 font-medium text-accent-terracotta uppercase">
                  {currentUser?.role} (Faculty)
                </dd>
              </div>
              <div>
                <dt className="text-text-ash">Email</dt>
                <dd className="je-code mt-0.5 font-medium text-text-ink">
                  {currentUser?.email}
                </dd>
              </div>
              <div>
                <dt className="text-text-ash">Department</dt>
                <dd className="mt-0.5 font-medium text-text-ink">
                  {currentUser?.subtitle}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-[8px] bg-accent-terracotta px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#b25632]"
              >
                Switch Account (Log out)
              </button>
              <Link
                to={ROUTES.STUDENT_HOME}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-border-sand px-4 py-2 text-xs font-medium text-text-umber transition-colors hover:bg-canvas-ivory hover:text-text-ink"
              >
                Test Student route guard
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
