import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react'
import {
  AccountSearchSelect,
  Avatar,
  Logo,
  ModalShell,
  ThemeToggle,
} from '@/components/common'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { getUsersByRole } from '@/services/authService'
import { ROLES, ROUTES, getHomeRouteForRole } from '@/utils/constants'

function StudentEditorialIllustration() {
  return (
    <svg
      viewBox="0 0 260 150"
      fill="none"
      className="h-36 w-auto max-w-full"
      aria-hidden="true"
    >
      {/* Subtle botanical arcs */}
      <path
        d="M36 96C26 78 30 56 46 44"
        stroke="var(--color-accent-terracotta)"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M32 76C23 70 21 61 24 54C31 56 35 64 32 76Z"
        stroke="var(--color-accent-terracotta)"
        strokeWidth="1.4"
        fill="var(--color-accent-terracotta-soft)"
      />
      <path
        d="M224 94C234 76 230 54 214 42"
        stroke="var(--color-brand-pine)"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.6"
      />
      <path
        d="M227 72C236 66 239 58 236 51C229 53 224 61 227 72Z"
        stroke="var(--color-brand-pine)"
        strokeWidth="1.4"
        fill="var(--color-brand-sage-border)"
      />
      {/* Flowing terracotta bookmark ribbon */}
      <path
        d="M114 44C98 30 68 38 64 58C60 76 80 86 98 76"
        stroke="var(--color-accent-terracotta)"
        strokeWidth="2"
        strokeLinecap="round"
        fill="var(--color-accent-terracotta-soft)"
        fillOpacity="0.65"
      />
      {/* Open scholarly notebook */}
      <path
        d="M68 96L128 112V54L74 42C70.7 41.2 68 43.8 68 47.2V96Z"
        fill="var(--color-surface-white)"
        stroke="var(--color-brand-pine)"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M192 96L132 112V54L186 42C189.3 41.2 192 43.8 192 47.2V96Z"
        fill="var(--color-surface-white)"
        stroke="var(--color-brand-pine)"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Notebook text lines */}
      <path
        d="M84 62L114 69M84 74L114 81M84 86L108 92"
        stroke="var(--color-brand-pine)"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.45"
      />
      <path
        d="M176 62L146 69M176 74L146 81M176 86L152 92"
        stroke="var(--color-brand-pine)"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.45"
      />
      {/* Center ribbon bookmark */}
      <path
        d="M128 52V122L133 116L138 122V52"
        fill="var(--color-accent-terracotta)"
        fillOpacity="0.16"
        stroke="var(--color-accent-terracotta)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Soft ground line */}
      <path
        d="M52 126H208"
        stroke="var(--color-brand-pine)"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.2"
      />
    </svg>
  )
}

function AdminGridBackdrop() {
  return (
    <svg
      viewBox="0 0 400 500"
      fill="none"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <path
        d="M0 80H400M0 180H400M0 280H400M0 380H400M90 0V500M210 0V500M320 0V500"
        stroke="#FAF9F6"
        strokeWidth="0.9"
      />
      <circle cx="210" cy="280" r="95" stroke="#FAF9F6" strokeWidth="1" />
      <rect x="255" y="135" width="44" height="44" stroke="#C8643C" strokeWidth="1.2" />
    </svg>
  )
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login, isLoading, authError, clearAuthError } = useAuth()
  const { showToast } = useToast()

  const [selectedRole, setSelectedRole] = useState(ROLES.STUDENT)
  const roleUsers = getUsersByRole(selectedRole)

  const [email, setEmail] = useState(roleUsers[0]?.email ?? '')
  const [password, setPassword] = useState('joineazy-demo')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [infoNote, setInfoNote] = useState('')
  const [ssoModalOpen, setSsoModalOpen] = useState(false)

  const isAdminPortal = selectedRole === ROLES.ADMIN

  function handleRoleSwitch(nextRole) {
    if (nextRole === selectedRole || isLoading) return
    const nextUsers = getUsersByRole(nextRole)
    setSelectedRole(nextRole)
    setEmail(nextUsers[0]?.email ?? '')
    setPassword('joineazy-demo')
    setInfoNote('')
    clearAuthError()
  }

  function handleAccountPick(user) {
    if (isLoading) return
    setEmail(user.email)
    setPassword('joineazy-demo')
    setInfoNote('')
    clearAuthError()
  }

  async function completeLogin(credentials) {
    setInfoNote('')
    const result = await login(credentials)
    if (result.ok) {
      const targetHome = getHomeRouteForRole(result.user.role)
      const requestedPath = location.state?.from
      const isPermittedRedirect =
        typeof requestedPath === 'string' &&
        requestedPath.startsWith(
          result.user.role === ROLES.ADMIN ? '/admin/' : '/student/',
        )
      navigate(isPermittedRedirect ? requestedPath : targetHome, { replace: true })
    }
    return result
  }

  async function handleSubmit(event) {
    event.preventDefault()
    await completeLogin({
      email,
      password,
      role: selectedRole,
      rememberMe,
    })
  }

  const selectedSeededAccount =
    roleUsers.find(
      (account) => account.email.toLowerCase() === email.trim().toLowerCase(),
    ) ?? null

  function handleOpenSsoModal() {
    if (isLoading) return
    setInfoNote('')
    clearAuthError()
    setSsoModalOpen(true)
  }

  async function handleConfirmMockSso() {
    if (!selectedSeededAccount || isLoading) return
    setPassword('joineazy-demo')
    const result = await completeLogin({
      email: selectedSeededAccount.email,
      password: 'joineazy-demo',
      role: selectedRole,
      rememberMe,
    })
    if (result?.ok) {
      setSsoModalOpen(false)
    }
  }

  const emailHasError = authError?.field === 'email'
  const passwordHasError = authError?.field === 'password'
  const formHasError = authError?.field === 'form'

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-canvas-ivory px-4 py-8 sm:px-6">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle variant="light" />
      </div>

      <div
        className="je-animate-modal grid w-full max-w-[920px] overflow-hidden rounded-[16px] border border-border-sand bg-surface-white md:grid-cols-2"
        style={{ boxShadow: 'var(--shadow-overlay)' }}
      >
        {/* Left Editorial Brand Panel */}
        <section
          className={`relative flex flex-col justify-between p-6 sm:p-10 ${
            isAdminPortal
              ? 'bg-brand-spruce text-[#FAF9F6]'
              : 'bg-brand-sage-soft text-text-ink'
          }`}
        >
          {isAdminPortal && <AdminGridBackdrop />}

          <div className="relative z-10">
            <Logo variant={isAdminPortal ? 'dark' : 'light'} />
          </div>

          <div className="relative z-10 my-6 sm:my-10">
            {isAdminPortal ? (
              <>
                <span className="inline-flex rounded-[6px] bg-accent-terracotta px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-white uppercase">
                  Faculty Console
                </span>
                <h1 className="je-heading-editorial mt-4 text-3xl leading-[1.15] text-[#FAF9F6] sm:text-[34px]">
                  Guide cohorts with clarity.
                </h1>
                <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#FAF9F6]/80">
                  Create coursework, attach Google Drive materials, and monitor every
                  student&apos;s progress from one scholarly workspace.
                </p>
              </>
            ) : (
              <>
                <div className="mb-6 flex justify-start">
                  <StudentEditorialIllustration />
                </div>
                <h1 className="je-heading-editorial text-3xl leading-[1.15] text-brand-pine sm:text-[34px]">
                  Your coursework, thoughtfully organized.
                </h1>
                <p className="mt-3 max-w-xs text-sm leading-relaxed text-text-umber">
                  Track upcoming deadlines, open Drive reference materials, and confirm
                  submissions with clear timestamped receipts.
                </p>
              </>
            )}
          </div>

          <div className="relative z-10">
            {isAdminPortal ? (
              <p className="inline-flex items-center gap-1.5 text-xs text-[#FAF9F6]/75">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Protected Instructor Access · Mock Environment
              </p>
            ) : (
              <p className="text-xs text-text-ash">
                Joineazy · Academic Assignment Platform
              </p>
            )}
          </div>
        </section>

        {/* Right Authentication Form Panel */}
        <section className="flex min-w-0 flex-col justify-between p-6 sm:p-10">
          <div className="min-w-0">
            {/* Canonical Role Switcher Segmented Control */}
            <div
              className="grid grid-cols-2 rounded-full bg-surface-linen p-1"
              role="tablist"
              aria-label="Select portal role"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isAdminPortal}
                disabled={isLoading}
                onClick={() => handleRoleSwitch(ROLES.STUDENT)}
                className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                  !isAdminPortal
                    ? 'bg-brand-pine text-white'
                    : 'text-text-umber hover:text-text-ink'
                } disabled:cursor-not-allowed`}
              >
                Student Portal
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isAdminPortal}
                disabled={isLoading}
                onClick={() => handleRoleSwitch(ROLES.ADMIN)}
                className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                  isAdminPortal
                    ? 'bg-brand-spruce text-white'
                    : 'text-text-umber hover:text-text-ink'
                } disabled:cursor-not-allowed`}
              >
                Professor
              </button>
            </div>

            <p className="mt-5 text-sm text-text-umber">
              {isAdminPortal
                ? 'Instructor & Staff Portal — choose a seeded account or enter credentials.'
                : 'Welcome back! Select a seeded student account or enter credentials.'}
            </p>

            {/* Reusable Searchable Seeded Account Selector */}
            <div className="mt-4 min-w-0">
              <AccountSearchSelect
                key={selectedRole}
                accounts={roleUsers}
                selectedAccount={selectedSeededAccount}
                onSelect={handleAccountPick}
                label={
                  isAdminPortal
                    ? 'Search Faculty Account'
                    : 'Search Student Account'
                }
                placeholder={
                  isAdminPortal
                    ? 'Search faculty by name, email, or ID...'
                    : 'Search student by name, email, or ID...'
                }
                disabled={isLoading}
                accentVariant={isAdminPortal ? 'terracotta' : 'pine'}
              />
            </div>

            {/* Form-level Error Banner */}
            {formHasError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-[8px] border border-status-overdue-border bg-status-overdue-bg px-3 py-2.5 text-xs text-status-overdue-text"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{authError.message}</span>
              </div>
            )}

            {/* Inline Info Notice (e.g., Forgot Password hint) */}
            {infoNote && !authError && (
              <div className="mt-4 rounded-[8px] border border-brand-sage-border bg-brand-sage-soft px-3 py-2 text-xs text-brand-pine">
                {infoNote}
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1 block text-xs font-medium text-text-ink"
                >
                  Email address
                </label>
                <div className="relative">
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    disabled={isLoading}
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value)
                      if (authError) clearAuthError()
                    }}
                    placeholder={
                      isAdminPortal
                        ? 'ananya.rao@joineazy.edu'
                        : 'aarav.sharma@joineazy.edu'
                    }
                    aria-invalid={emailHasError}
                    className={`w-full rounded-[8px] border bg-surface-white px-3 py-2 text-sm text-text-ink placeholder:text-text-ash disabled:bg-canvas-ivory disabled:opacity-70 ${
                      emailHasError
                        ? 'border-status-overdue-dot pr-9'
                        : 'border-border-sand'
                    }`}
                  />
                  {emailHasError && (
                    <AlertCircle
                      className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-status-overdue-dot"
                      aria-hidden="true"
                    />
                  )}
                </div>
                {emailHasError && (
                  <p role="alert" className="mt-1 text-xs text-status-overdue-text">
                    {authError.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1 block text-xs font-medium text-text-ink"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    disabled={isLoading}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      if (authError) clearAuthError()
                    }}
                    placeholder="Enter password"
                    aria-invalid={passwordHasError}
                    className={`w-full rounded-[8px] border bg-surface-white px-3 py-2 pr-10 text-sm text-text-ink placeholder:text-text-ash disabled:bg-canvas-ivory disabled:opacity-70 ${
                      passwordHasError
                        ? 'border-status-overdue-dot'
                        : 'border-border-sand'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-text-ash hover:text-text-ink"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {passwordHasError && (
                  <p role="alert" className="mt-1 text-xs text-status-overdue-text">
                    {authError.message}
                  </p>
                )}
                <p className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-brand-sage-border bg-brand-sage-soft px-2.5 py-1.5 text-[11px] text-text-umber">
                  <span>
                    Seeded demo accounts password:{' '}
                    <code className="je-code rounded bg-surface-white px-1.5 py-0.5 font-semibold text-brand-pine">
                      joineazy-demo
                    </code>
                  </span>
                </p>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-text-umber">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                    disabled={isLoading}
                    className="h-3.5 w-3.5 rounded accent-brand-pine"
                  />
                  Remember me
                </label>

                <button
                  type="button"
                  onClick={() => {
                    const message =
                      'Password recovery is unavailable in this demo environment. Please select a seeded account.'
                    setInfoNote(message)
                    showToast({ variant: 'error', message })
                  }}
                  className="text-xs font-medium text-brand-pine hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className={`mt-2 flex w-full items-center justify-center gap-2 rounded-[8px] px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-80 ${
                  isAdminPortal
                    ? 'bg-accent-terracotta hover:bg-[#b25632]'
                    : 'bg-brand-pine hover:bg-brand-pine-hover'
                }`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Signing in...
                  </>
                ) : isAdminPortal ? (
                  'Sign in to Faculty Console'
                ) : (
                  'Sign in as Student'
                )}
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={handleOpenSsoModal}
                className="flex w-full items-center justify-center gap-2 rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Lock className="h-3.5 w-3.5 text-text-umber" aria-hidden="true" />
                Continue with University SSO (Demo)
              </button>
            </form>
          </div>

          <p className="mt-5 border-t border-border-sand pt-3 text-center text-xs text-text-umber">
            New to Joineazy?{' '}
            <Link
              to={ROUTES.REGISTER}
              onClick={() => clearAuthError()}
              className="font-semibold text-brand-pine hover:underline"
            >
              Create an account
            </Link>
          </p>

          <p className="mt-2.5 text-center text-[11px] text-text-ash">
            {isAdminPortal ? 'Mock Professor Access' : 'Mock Student Access'} ·{' '}
            {rememberMe
              ? 'Session saved in localStorage'
              : 'Session saved for this tab (sessionStorage)'}
          </p>
        </section>
      </div>

      {/* Simulated University SSO Confirmation Dialog */}
      <ModalShell
        isOpen={ssoModalOpen}
        onClose={() => {
          if (!isLoading) setSsoModalOpen(false)
        }}
        title="Simulated University SSO"
        subtitle="Frontend demo flow — no external OAuth provider is contacted."
        maxWidthClass="max-w-[440px]"
        disableDismiss={isLoading}
        headerSlot={
          <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-brand-sage-border bg-brand-sage-soft px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-brand-pine uppercase">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            Demo Identity Check
          </div>
        }
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => setSsoModalOpen(false)}
              className="rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink transition-colors hover:bg-canvas-ivory disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isLoading || !selectedSeededAccount}
              onClick={handleConfirmMockSso}
              className={`inline-flex items-center gap-1.5 rounded-[8px] px-4 py-2 text-xs font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                isAdminPortal
                  ? 'bg-accent-terracotta hover:bg-[#b25632]'
                  : 'bg-brand-pine hover:bg-brand-pine-hover'
              }`}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Signing in...
                </>
              ) : selectedSeededAccount ? (
                `Continue as ${selectedSeededAccount.name}`
              ) : (
                'Select a Seeded Account'
              )}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-text-umber">
            This simulates a university Single Sign-On handoff using the existing
            mock authentication service and role-based route protection.
          </p>

          {selectedSeededAccount ? (
            <div className="space-y-2 rounded-[10px] border border-border-sand bg-canvas-ivory p-3.5">
              <div className="flex items-center gap-3">
                <Avatar user={selectedSeededAccount} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-text-ink">
                    <span className="je-snow-name truncate">
                      {selectedSeededAccount.name}
                    </span>
                  </p>
                  <p
                    title={selectedSeededAccount.email}
                    className="je-code truncate text-[11px] text-text-ash"
                  >
                    {selectedSeededAccount.email}
                  </p>
                </div>
                <span className="je-code shrink-0 rounded-[5px] border border-border-sand bg-surface-white px-2 py-0.5 text-[10px] font-medium text-text-umber">
                  {selectedSeededAccount.id}
                </span>
              </div>
              <p className="border-t border-border-sand pt-2 text-[11px] text-text-umber">
                Portal:{' '}
                <strong className="font-semibold text-text-ink">
                  {isAdminPortal ? 'Faculty Admin Console' : 'Student Portal'}
                </strong>{' '}
                · Persistence:{' '}
                <strong className="font-semibold text-text-ink">
                  {rememberMe ? 'localStorage (Remembered)' : 'sessionStorage (This tab)'}
                </strong>
              </p>
            </div>
          ) : (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[8px] border border-status-overdue-border bg-status-overdue-bg px-3 py-2.5 text-xs text-status-overdue-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                No seeded {isAdminPortal ? 'Faculty Admin' : 'Student'} account matches{' '}
                <strong className="je-code font-medium">
                  {email.trim() || '(empty email)'}
                </strong>
                . Close this dialog and pick a seeded account from the list first.
              </span>
            </div>
          )}

          {authError && selectedSeededAccount && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[8px] border border-status-overdue-border bg-status-overdue-bg px-3 py-2.5 text-xs text-status-overdue-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{authError.message}</span>
            </div>
          )}
        </div>
      </ModalShell>
    </div>
  )
}
