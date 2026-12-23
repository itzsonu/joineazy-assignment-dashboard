import { useEffect, useState } from 'react'
import { Loader2, Users } from 'lucide-react'
import { ModalShell } from '@/components/common'

/**
 * Simple modal for creating a course-specific student group.
 * Creator automatically becomes the group leader.
 */
export function CreateGroupModal({
  isOpen,
  courseLabel = '',
  onClose,
  onCreate,
}) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setName('')
      setError('')
      setIsSaving(false)
    }
  }, [isOpen])

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSaving) return

    setIsSaving(true)
    setError('')
    await new Promise((resolve) => setTimeout(resolve, 150))

    const result = onCreate(name)
    setIsSaving(false)

    if (!result?.ok) {
      setError(result?.error || 'Could not create group.')
      return
    }
    onClose()
  }

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Create Group"
      subtitle={
        courseLabel
          ? `${courseLabel} · You will automatically become the group leader.`
          : 'You will automatically become the group leader.'
      }
      maxWidthClass="max-w-[420px]"
      disableDismiss={isSaving}
      headerSlot={
        <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-full border border-brand-sage-border bg-brand-sage-soft text-brand-pine">
          <Users className="h-4.5 w-4.5" aria-hidden="true" />
        </div>
      }
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="rounded-[8px] border border-border-sand bg-surface-white px-4 py-2 text-xs font-semibold text-text-ink hover:bg-canvas-ivory"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="create-group-form"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand-pine px-4 py-2 text-xs font-semibold text-white hover:bg-brand-pine-hover disabled:cursor-not-allowed disabled:opacity-80"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Creating...
              </>
            ) : (
              'Create Group'
            )}
          </button>
        </div>
      }
    >
      <form id="create-group-form" onSubmit={handleSubmit} noValidate>
        <label
          htmlFor="group-name-input"
          className="mb-1.5 block text-xs font-medium text-text-ink"
        >
          Group Name *
        </label>
        <input
          id="group-name-input"
          type="text"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            if (error) setError('')
          }}
          placeholder="e.g., Team Raft Alpha"
          aria-invalid={Boolean(error)}
          className={`w-full rounded-[8px] border bg-surface-white px-3 py-2 text-sm text-text-ink placeholder:text-text-ash ${
            error ? 'border-status-overdue-dot' : 'border-border-sand'
          }`}
        />
        {error && (
          <p role="alert" className="mt-1.5 text-xs text-status-overdue-text">
            {error}
          </p>
        )}
      </form>
    </ModalShell>
  )
}
