import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Archive,
  BookOpenCheck,
  LayoutDashboard,
  LogOut,
  UserRound,
  Users,
} from 'lucide-react'
import { Avatar, Logo, ModalShell, ThemeToggle } from '@/components/common'
import { StudentNotificationBell } from '@/components/student'
import { useAuth } from '@/hooks/useAuth'
import { ROLES, ROUTES, STUDENT_NAV_ITEMS } from '@/utils/constants'

const NAV_ICON_MAP = {
  '/student/overview': LayoutDashboard,
  '/student/assignments': BookOpenCheck,
  '/student/groups': Users,
  '/student/archive': Archive,
}

/**
 * Canonical Student Portal Shell (v2.0 §2.1):
 * - Skip-to-content link + theme toggle + subtle page transition.
 * - Desktop/Tablet: 64px top bar (Overview, Assignments, Archive).
 * - Mobile (≤ 767px): Fixed bottom tab bar (Overview, Assignments, Archive, Account).
 */
export function StudentLayout() {
  const { currentUser, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [accountOpen, setAccountOpen] = useState(false)

  function handleLogout() {
    setAccountOpen(false)
    logout()
    navigate(ROUTES.LOGIN, { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas-ivory text-text-ink">
      <a href="#student-main" className="je-skip-link">
        Skip to main content
      </a>

      {/* Desktop & Tablet Top Bar */}
      <header className="sticky top-0 z-30 h-topbar border-b border-border-sand bg-surface-white">
        <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          <NavLink to={ROUTES.STUDENT_HOME} className="shrink-0">
            <Logo variant="light" roleBadge={ROLES.STUDENT} />
          </NavLink>

          <nav
            className="hidden h-full items-center gap-6 md:flex"
            aria-label="Student primary navigation"
          >
            {STUDENT_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `relative flex h-full items-center px-1 text-sm transition-colors ${
                    isActive
                      ? 'font-semibold text-brand-pine after:absolute after:right-0 after:bottom-0 after:left-0 after:h-[2px] after:bg-brand-pine'
                      : 'font-medium text-text-umber hover:text-text-ink'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <StudentNotificationBell />
            <ThemeToggle variant="light" />

            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              className="flex items-center gap-2 rounded-full border border-border-sand bg-surface-white py-1 pr-3 pl-1 transition-colors hover:bg-canvas-ivory"
              aria-label="Open account details"
            >
              <Avatar user={currentUser} size="sm" />
              <span className="je-snow-name hidden text-xs font-semibold text-text-ink sm:inline">
                {currentUser?.name}
              </span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="hidden items-center gap-1.5 rounded-[8px] border border-border-sand bg-surface-white px-3 py-1.5 text-xs font-semibold text-text-umber transition-colors hover:bg-canvas-ivory hover:text-text-ink md:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main
        id="student-main"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-7 pb-24 focus:outline-none sm:px-6 md:pb-12"
      >
        <div key={location.pathname} className="je-animate-page">
          <Outlet />
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation (v2.0 §2.1) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-30 grid h-16 grid-cols-5 border-t border-border-sand bg-surface-white md:hidden"
      >
        {STUDENT_NAV_ITEMS.map((item) => {
          const Icon = NAV_ICON_MAP[item.path] ?? LayoutDashboard
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 px-0.5 text-[10px] font-medium transition-colors sm:text-[11px] ${
                  isActive ? 'text-brand-pine' : 'text-text-ash'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          )
        })}

        <button
          type="button"
          onClick={() => setAccountOpen(true)}
          className="flex flex-col items-center justify-center gap-1 px-0.5 text-[10px] font-medium text-text-ash transition-colors hover:text-text-ink sm:text-[11px]"
        >
          <UserRound className="h-4.5 w-4.5" aria-hidden="true" />
          <span className="truncate">Account</span>
        </button>
      </nav>

      {/* Account & Sign-Out Modal */}
      <ModalShell
        isOpen={accountOpen}
        onClose={() => setAccountOpen(false)}
        title="Student Account"
        subtitle="Manage your active Joineazy session."
        maxWidthClass="max-w-[400px]"
        footer={
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-[8px] bg-brand-pine px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-pine-hover"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Log out &amp; Switch Account
          </button>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-[10px] border border-border-sand bg-canvas-ivory p-3.5">
            <Avatar user={currentUser} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-text-ink">
                <span className="je-snow-name truncate">{currentUser?.name}</span>
              </p>
              <p className="je-code truncate text-xs text-text-ash">
                {currentUser?.email}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-[8px] border border-border-sand p-3">
              <dt className="text-text-ash">Student ID</dt>
              <dd className="je-code mt-0.5 font-semibold text-text-ink">
                {currentUser?.id}
              </dd>
            </div>
            <div className="rounded-[8px] border border-border-sand p-3">
              <dt className="text-text-ash">Role</dt>
              <dd className="mt-0.5 font-semibold text-brand-pine uppercase">
                {currentUser?.role}
              </dd>
            </div>
          </dl>
        </div>
      </ModalShell>
    </div>
  )
}
