import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search, SearchX, X } from 'lucide-react'
import { Avatar } from './Avatar.jsx'

/**
 * Reusable, accessible searchable account selector (ARIA combobox).
 * Filters case-insensitively by name, email, or ID without showing all accounts
 * stacked vertically at once.
 */
export function AccountSearchSelect({
  accounts = [],
  selectedAccount = null,
  onSelect,
  label = 'Find demo account',
  placeholder = 'Search by name, email, or ID...',
  disabled = false,
  accentVariant = 'pine', // 'pine' | 'terracotta'
}) {
  const inputId = useId()
  const listboxId = useId()
  const containerRef = useRef(null)
  const listRef = useRef(null)

  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)

  const isTerracotta = accentVariant === 'terracotta'

  const filteredAccounts = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return accounts
    return accounts.filter(
      (account) =>
        account.name.toLowerCase().includes(normalized) ||
        account.email.toLowerCase().includes(normalized) ||
        account.id.toLowerCase().includes(normalized),
    )
  }, [accounts, query])

  // Close dropdown on outside click.
  useEffect(() => {
    if (!isOpen) return undefined
    function handleOutsideClick(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false)
        setActiveIndex(-1)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [isOpen])

  // Keep keyboard-highlighted option scrolled into view.
  useEffect(() => {
    if (!isOpen || activeIndex < 0 || !listRef.current) return
    const optionEl = listRef.current.querySelector(
      `[data-option-index="${activeIndex}"]`,
    )
    optionEl?.scrollIntoView({ block: 'nearest' })
  }, [isOpen, activeIndex])

  function handleChoose(account) {
    onSelect?.(account)
    setQuery('')
    setIsOpen(false)
    setActiveIndex(-1)
  }

  function handleKeyDown(event) {
    if (disabled) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
        setActiveIndex(filteredAccounts.length > 0 ? 0 : -1)
        return
      }
      if (filteredAccounts.length > 0) {
        setActiveIndex((prev) =>
          prev < filteredAccounts.length - 1 ? prev + 1 : 0,
        )
      }
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
        setActiveIndex(filteredAccounts.length > 0 ? filteredAccounts.length - 1 : -1)
        return
      }
      if (filteredAccounts.length > 0) {
        setActiveIndex((prev) =>
          prev > 0 ? prev - 1 : filteredAccounts.length - 1,
        )
      }
      return
    }

    if (event.key === 'Enter' && isOpen) {
      if (activeIndex >= 0 && filteredAccounts[activeIndex]) {
        event.preventDefault()
        handleChoose(filteredAccounts[activeIndex])
      }
      return
    }

    if (event.key === 'Escape' && isOpen) {
      event.preventDefault()
      event.stopPropagation()
      setIsOpen(false)
      setActiveIndex(-1)
    }
  }

  const activeOptionId =
    isOpen && activeIndex >= 0 && filteredAccounts[activeIndex]
      ? `${listboxId}-opt-${filteredAccounts[activeIndex].id}`
      : undefined

  return (
    <div ref={containerRef} className="relative min-w-0">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-[11px] font-semibold tracking-[0.04em] text-text-ash uppercase"
        >
          {label}
        </label>
        <span className="je-code text-[10px] text-text-ash">
          {accounts.length} available
        </span>
      </div>

      {/* Compact single-line search input */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-text-ash"
          aria-hidden="true"
        />
        <input
          id={inputId}
          type="text"
          role="combobox"
          autoComplete="off"
          disabled={disabled}
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value)
            setIsOpen(true)
            setActiveIndex(0)
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeOptionId}
          className="w-full rounded-[8px] border border-border-sand bg-canvas-ivory py-2 pr-14 pl-8.5 text-xs text-text-ink transition-colors placeholder:text-text-ash focus:border-brand-pine focus:bg-surface-white disabled:cursor-not-allowed disabled:opacity-60"
        />

        <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-0.5">
          {query && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setQuery('')
                setActiveIndex(-1)
              }}
              aria-label="Clear account search"
              className="rounded p-1 text-text-ash transition-colors hover:bg-surface-linen hover:text-text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setIsOpen((prev) => !prev)
              setActiveIndex(-1)
            }}
            aria-label={isOpen ? 'Close account list' : 'Open account list'}
            className="rounded p-1 text-text-ash transition-colors hover:bg-surface-linen hover:text-text-ink"
          >
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-150 ${
                isOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Compact single-row summary of the currently selected account */}
      {selectedAccount && (
        <div
          className={`mt-2 flex min-w-0 items-center gap-2 rounded-[8px] border px-2.5 py-1.5 text-xs ${
            isTerracotta
              ? 'border-accent-terracotta-border bg-accent-terracotta-soft'
              : 'border-brand-sage-border bg-brand-sage-soft'
          }`}
        >
          <Avatar user={selectedAccount} size="sm" />
          <span className="je-snow-name truncate font-semibold text-text-ink">
            {selectedAccount.name}
          </span>
          <span className="je-code ml-auto shrink-0 text-[10px] font-medium whitespace-nowrap text-text-umber">
            {selectedAccount.id}
          </span>
        </div>
      )}

      {/* Matching Accounts Dropdown */}
      {isOpen && (
        <ul
          ref={listRef}
          id={listboxId}
          role="listbox"
          aria-label={label}
          className="je-animate-fade absolute right-0 left-0 z-30 mt-1.5 flex max-h-56 flex-col gap-1 overflow-x-hidden overflow-y-auto rounded-[10px] border border-border-sand bg-surface-white p-1.5"
          style={{ boxShadow: 'var(--shadow-overlay)' }}
        >
          {filteredAccounts.length === 0 ? (
            <li
              role="option"
              aria-selected="false"
              aria-disabled="true"
              className="flex flex-col items-center justify-center gap-1 px-3 py-5 text-center"
            >
              <SearchX className="h-4 w-4 text-text-ash" aria-hidden="true" />
              <p className="text-xs font-medium text-text-umber">
                No matching accounts found
              </p>
              <p className="text-[11px] text-text-ash">
                Try another name, email, or ID.
              </p>
            </li>
          ) : (
            filteredAccounts.map((account, index) => {
              const isSelected = selectedAccount?.id === account.id
              const isActive = index === activeIndex

              return (
                <li
                  key={account.id}
                  id={`${listboxId}-opt-${account.id}`}
                  data-option-index={index}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => {
                    // Prevent input blur before selection fires.
                    event.preventDefault()
                  }}
                  onClick={() => handleChoose(account)}
                  className={`flex min-h-[48px] w-full shrink-0 cursor-pointer items-center gap-2.5 overflow-hidden rounded-[7px] px-2.5 py-2 transition-colors ${
                    isSelected
                      ? isTerracotta
                        ? 'bg-accent-terracotta-soft'
                        : 'bg-brand-sage-soft'
                      : isActive
                        ? 'bg-canvas-ivory'
                        : 'hover:bg-canvas-ivory'
                  }`}
                >
                  <Avatar user={account} size="sm" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5 overflow-hidden">
                    <p className="truncate text-xs leading-snug font-semibold text-text-ink">
                      <span className="je-snow-name truncate">{account.name}</span>
                    </p>
                    <p
                      title={account.email}
                      className="je-code truncate text-[10px] leading-snug text-text-ash"
                    >
                      {account.email}
                    </p>
                  </div>
                  <span className="je-code shrink-0 text-[10px] whitespace-nowrap text-text-umber">
                    {account.id}
                  </span>
                  {isSelected && (
                    <Check
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isTerracotta
                          ? 'text-accent-terracotta'
                          : 'text-brand-pine'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </li>
              )
            })
          )}
        </ul>
      )}
    </div>
  )
}
