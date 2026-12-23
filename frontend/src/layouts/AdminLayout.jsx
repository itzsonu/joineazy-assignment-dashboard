import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
} from 'lucide-react'
import { Avatar, Logo, ThemeToggle } from '@/components/common'
import { useAuth, useEscapeKey, useFocusTrap } from '@/hooks'
import { ADMIN_NAV_ITEMS, ROLES, ROUTES } from '@/utils/constants'

const NAV_ICON_MAP = {
  '/admin/dashboard': LayoutDashboard,
  '/admin/assignments': FileText,
  '/admin/groups': Users,
  '/admin/students': GraduationCap,
}

/**
 * Canonical Faculty / Admin Console Shell (v2.0 §2.2):
 * Always-dark Archival Spruce chrome uses explicit #FAF9F6 ink so text stays
 * crisp in BOTH light and dark themes.
 */
export function AdminLayout() {
  const { currentUser, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEscapeKey(drawerOpen, () => setDrawerOpen(false))
  const drawerTrapRef = useFocusTrap(drawerOpen)

  function handleLogout() {
    setDrawerOpen(false)
    logout()
    navigate(ROUTES.LOGIN, { replace: true })
  }

  return (
    <div className="flex min-h-screen bg-canvas-ivory text-text-ink">
      <a href="#admin-main" className="je-skip-link">
        Skip to main content
      </a>

      {/* Desktop Flush Full Sidebar (≥1280px) */}
      <aside className="sticky top-0 hidden h-screen w-sidebar shrink-0 flex-col justify-between bg-brand-spruce px-4 py-5 text-[#FAF9F6] xl:flex">
        <div>
          <NavLink to={ROUTES.ADMIN_HOME} className="inline-flex px-1">
            <Logo variant="dark" roleBadge={ROLES.ADMIN} />
          </NavLink>

          <nav
            className="mt-8 space-y-1"
            aria-label="Admin primary navigation"
          >
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = NAV_ICON_MAP[item.path] ?? LayoutDashboard
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-brand-spruce-active text-[#FAF9F6]'
                        : 'text-[#FAF9F6]/75 hover:bg-brand-spruce-active/60 hover:text-[#FAF9F6]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-[#FAF9F6]/15 pt-4">
          <ThemeToggle variant="sidebar" />

          <div className="flex items-center gap-2.5 px-1">
            <Avatar user={currentUser} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#FAF9F6]">
                <span className="je-snow-name je-snow-on-dark truncate">
                  {currentUser?.name}
                </span>
              </p>
              <p className="je-code truncate text-[10px] text-[#FAF9F6]/70">
                {currentUser?.id} · Faculty
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#FAF9F6]/25 px-3 py-2 text-xs font-semibold text-[#FAF9F6] transition-colors hover:bg-brand-spruce-active"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Switch Account / Log out
          </button>
        </div>
      </aside>

      {/* Tablet Collapsed Icon Rail (768px–1279px) — Monogram Only */}
      <aside className="sticky top-0 hidden h-screen w-sidebar-rail shrink-0 flex-col items-center justify-between bg-brand-spruce py-5 text-[#FAF9F6] md:flex xl:hidden">
        <div className="flex flex-col items-center gap-7">
          <NavLink
            to={ROUTES.ADMIN_HOME}
            title="Joineazy Faculty Console"
            aria-label="Joineazy Faculty Console"
          >
            <Logo variant="rail-monogram" />
          </NavLink>

          <nav
            className="flex flex-col items-center gap-2"
            aria-label="Admin rail navigation"
          >
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = NAV_ICON_MAP[item.path] ?? LayoutDashboard
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={item.label}
                  aria-label={item.label}
                  className={({ isActive }) =>
                    `flex h-10 w-10 items-center justify-center rounded-[8px] transition-colors ${
                      isActive
                        ? 'bg-brand-spruce-active text-[#FAF9F6]'
                        : 'text-[#FAF9F6]/75 hover:bg-brand-spruce-active/60 hover:text-[#FAF9F6]'
                    }`
                  }
                >
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </NavLink>
              )
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-3 border-t border-[#FAF9F6]/15 pt-4">
          <ThemeToggle variant="sidebar-icon" />
          <div title={`${currentUser?.name} (${currentUser?.id})`}>
            <Avatar user={currentUser} size="md" />
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            aria-label="Log out"
            className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#FAF9F6]/25 text-[#FAF9F6]/85 transition-colors hover:bg-brand-spruce-active"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header (≤767px) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-brand-spruce px-3.5 text-[#FAF9F6] md:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open faculty menu"
            className="flex h-9 w-9 items-center justify-center rounded-[8px] text-[#FAF9F6] hover:bg-brand-spruce-active"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <NavLink to={ROUTES.ADMIN_HOME}>
            <Logo variant="dark" roleBadge={ROLES.ADMIN} />
          </NavLink>

          <ThemeToggle variant="sidebar-icon" className="h-8 w-8 border-transparent" />
        </header>

        <main
          id="admin-main"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1220px] flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8"
        >
          <div key={location.pathname} className="je-animate-page">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Slide-Over Spruce Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Faculty navigation drawer"
        >
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setDrawerOpen(false)}
            className="je-animate-fade absolute inset-0 bg-[#0B0F0D]/55"
          />

          <aside
            ref={drawerTrapRef}
            tabIndex={-1}
            className="je-animate-drawer-left relative z-10 flex h-full w-64 flex-col justify-between bg-brand-spruce px-4 py-5 text-[#FAF9F6]"
          >
            <div>
              <div className="flex items-center justify-between">
                <Logo variant="dark" roleBadge={ROLES.ADMIN} />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close menu"
                  className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#FAF9F6]/75 hover:bg-brand-spruce-active hover:text-[#FAF9F6]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <nav className="mt-7 space-y-1">
                {ADMIN_NAV_ITEMS.map((item) => {
                  const Icon = NAV_ICON_MAP[item.path] ?? LayoutDashboard
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setDrawerOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-[8px] px-3 py-2.5 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-brand-spruce-active text-[#FAF9F6]'
                            : 'text-[#FAF9F6]/75 hover:bg-brand-spruce-active/60 hover:text-[#FAF9F6]'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  )
                })}
              </nav>
            </div>

            <div className="space-y-3 border-t border-[#FAF9F6]/15 pt-4">
              <ThemeToggle variant="sidebar" />

              <div className="flex items-center gap-2.5 px-1">
                <Avatar user={currentUser} size="lg" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#FAF9F6]">
                    <span className="je-snow-name je-snow-on-dark truncate">
                      {currentUser?.name}
                    </span>
                  </p>
                  <p className="je-code truncate text-[10px] text-[#FAF9F6]/70">
                    {currentUser?.id} · Faculty
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#FAF9F6]/25 px-3 py-2 text-xs font-semibold text-[#FAF9F6] hover:bg-brand-spruce-active"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Switch Account / Log out
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
