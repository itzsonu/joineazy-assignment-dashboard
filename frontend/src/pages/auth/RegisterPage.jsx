import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  UserPlus,
} from 'lucide-react'
import { Logo, ThemeToggle } from '@/components/common'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import {
  ROLE_LABELS,
  ROLES,
  ROUTES,
  getHomeRouteForRole,
} from '@/utils/constants'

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

export function RegisterPage() {
  const navigate = useNavigate()
  const { register, isLoading, authError, clearAuthError } = useAuth()
  const { showToast } = useToast()

  const [selectedRole, setSelectedRole] = useState(ROLES.STUDENT)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)

  const isProfessor = selectedRole === ROLES.ADMIN

  function handleRoleChange(nextRole) {
    if (nextRole === selectedRole || isLoading) return
    setSelectedRole(nextRole)
    if (authError) clearAuthError()
  }

  function handleFieldChange(setter) {
    return (event) => {
      setter(event.target.value)
      if (authError) clearAuthError()
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isLoading) return

    const result = await register({
      name,
      email,
      password,
      confirmPassword,
      role: selectedRole,
      rememberMe,
    })

    if (!result.ok) {
      showToast({
        variant: 'error',
        message: result.error || 'Could not create account.',
      })
      return
    }

    const label = ROLE_LABELS[result.user.role] ?? 'User'
    showToast({
      variant: 'success',
      message: `Account created! Signed in as ${result.user.name} (${label}).`,
    })
    navigate(getHomeRouteForRole(result.user.role), { replace: true })
  }

  const nameHasError = authError?.field === 'name'
  const emailHasError = authError?.field === 'email'
  const passwordHasError = authError?.field === 'password'
  const confirmHasError = authError?.field === 'confirmPassword'
  const formHasError = authError?.field === 'form' || authError?.field === 'role'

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
            isProfessor
              ? 'bg-brand-spruce text-[#FAF9F6]'
              : 'bg-brand-sage-soft text-text-ink'
          }`}
        >
          {isProfessor && <AdminGridBackdrop />}

          <div className="relative z-10">
            <Logo variant={isProfessor ? 'dark' : 'light'} />
          </div>

          <div className="relative z-10 my-6 sm:my-10">
            <span
              className={`inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] uppercase ${
                isProfessor
                  ? 'bg-accent-terracotta text-white'
                  : 'border border-brand-sage-border bg-surface-white text-brand-pine'
              }`}
            >
              <UserPlus className="h-3 w-3" aria-hidden="true" />
              {isProfessor ? 'Professor Registration' : 'Student Registration'}
            </span>

            <h1
              className={`je-heading-editorial mt-4 text-3xl leading-[1.15] sm:text-[34px] ${
                isProfessor ? 'text-[#FAF9F6]' : 'text-brand-pine'
              }`}
            >
              {isProfessor
                ? 'Set up your teaching workspace.'
                : 'Create your student workspace.'}
            </h1>

            <p
              className={`mt-3 max-w-xs text-sm leading-relaxed ${
                isProfessor ? 'text-[#FAF9F6]/80' : 'text-text-umber'
              }`}
            >
              {isProfessor
                ? 'Register as a Professor to organize coursework, attach reference materials, and track student submissions.'
                : 'Register as a Student to view assigned coursework, access resources, and confirm your submissions.'}
            </p>
          </div>

          <div className="relative z-10">
            <p
              className={`inline-flex items-center gap-1.5 text-xs ${
                isProfessor ? 'text-[#FAF9F6]/75' : 'text-text-ash'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Stored locally in browser · Mock JWT-style session
            </p>
          </div>
        </section>

        {/* Right Registration Form Panel */}
        <section className="flex min-w-0 flex-col justify-between p-6 sm:p-10">
          <div className="min-w-0">
            <h2 className="je-heading-editorial text-2xl text-text-ink">
              Create account
            </h2>
            <p className="mt-1 text-xs text-text-umber">
              Choose your role and enter your details to get started.
            </p>

            {/* Role Selection Tabs */}
            <div
              className="mt-4 grid grid-cols-2 rounded-full bg-surface-linen p-1"
              role="tablist"
              aria-label="Select account role"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isProfessor}
                disabled={isLoading}
                onClick={() => handleRoleChange(ROLES.STUDENT)}
                className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                  !isProfessor
                    ? 'bg-brand-pine text-white'
                    : 'text-text-umber hover:text-text-ink'
                } disabled:cursor-not-allowed`}
              >
                Student
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isProfessor}
                disabled={isLoading}
                onClick={() => handleRoleChange(ROLES.ADMIN)}
                className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                  isProfessor
                    ? 'bg-brand-spruce text-white'
                    : 'text-text-umber hover:text-text-ink'
                } disabled:cursor-not-allowed`}
              >
                Professor
              </button>
            </div>

            {formHasError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-[8px] border border-status-overdue-border bg-status-overdue-bg px-3 py-2.5 text-xs text-status-overdue-text"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{authError.message}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
              <div>
                <label
                  htmlFor="register-name"
                  className="mb-1 block text-xs font-medium text-text-ink"
                >
                  Full name
                </label>
                <input
                  id="register-name"
                  type="text"
                  autoComplete="name"
                  disabled={isLoading}
                  value={name}
                  onChange={handleFieldChange(setName)}
                  placeholder={isProfessor ? 'Dr. Meera Iyer' : 'Riya Verma'}
                  aria-invalid={nameHasError}
                  className={`w-full rounded-[8px] border bg-surface-white px-3 py-2 text-sm text-text-ink placeholder:text-text-ash disabled:bg-canvas-ivory disabled:opacity-70 ${
                    nameHasError ? 'border-status-overdue-dot' : 'border-border-sand'
                  }`}
                />
                {nameHasError && (
                  <p role="alert" className="mt-1 text-xs text-status-overdue-text">
                    {authError.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="register-email"
                  className="mb-1 block text-xs font-medium text-text-ink"
                >
                  Email address
                </label>
                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  disabled={isLoading}
                  value={email}
                  onChange={handleFieldChange(setEmail)}
                  placeholder={
                    isProfessor
                      ? 'meera.iyer@joineazy.edu'
                      : 'riya.verma@joineazy.edu'
                  }
                  aria-invalid={emailHasError}
                  className={`w-full rounded-[8px] border bg-surface-white px-3 py-2 text-sm text-text-ink placeholder:text-text-ash disabled:bg-canvas-ivory disabled:opacity-70 ${
                    emailHasError ? 'border-status-overdue-dot' : 'border-border-sand'
                  }`}
                />
                {emailHasError && (
                  <p role="alert" className="mt-1 text-xs text-status-overdue-text">
                    {authError.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="register-password"
                  className="mb-1 block text-xs font-medium text-text-ink"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    disabled={isLoading}
                    value={password}
                    onChange={handleFieldChange(setPassword)}
                    placeholder="Minimum 8 characters"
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
              </div>

              <div>
                <label
                  htmlFor="register-confirm-password"
                  className="mb-1 block text-xs font-medium text-text-ink"
                >
                  Confirm password
                </label>
                <div className="relative">
                  <input
                    id="register-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    disabled={isLoading}
                    value={confirmPassword}
                    onChange={handleFieldChange(setConfirmPassword)}
                    placeholder="Re-enter password"
                    aria-invalid={confirmHasError}
                    className={`w-full rounded-[8px] border bg-surface-white px-3 py-2 pr-10 text-sm text-text-ink placeholder:text-text-ash disabled:bg-canvas-ivory disabled:opacity-70 ${
                      confirmHasError
                        ? 'border-status-overdue-dot'
                        : 'border-border-sand'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-text-ash hover:text-text-ink"
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {confirmHasError && (
                  <p role="alert" className="mt-1 text-xs text-status-overdue-text">
                    {authError.message}
                  </p>
                )}
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 pt-0.5 text-xs text-text-umber">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  disabled={isLoading}
                  className="h-3.5 w-3.5 rounded accent-brand-pine"
                />
                Keep me signed in
              </label>

              <button
                type="submit"
                disabled={isLoading}
                className={`mt-2 flex w-full items-center justify-center gap-2 rounded-[8px] px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-80 ${
                  isProfessor
                    ? 'bg-accent-terracotta hover:bg-[#b25632]'
                    : 'bg-brand-pine hover:bg-brand-pine-hover'
                }`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Creating account...
                  </>
                ) : isProfessor ? (
                  'Create Professor Account'
                ) : (
                  'Create Student Account'
                )}
              </button>
            </form>
          </div>

          <p className="mt-5 border-t border-border-sand pt-3 text-center text-xs text-text-umber">
            Already have an account?{' '}
            <Link
              to={ROUTES.LOGIN}
              onClick={() => clearAuthError()}
              className="font-semibold text-brand-pine hover:underline"
            >
              Sign in
            </Link>
          </p>
        </section>
      </div>
    </div>
  )
}
