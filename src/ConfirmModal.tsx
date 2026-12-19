// Modal de confirmação (ex.: excluir lista). Mesmo padrão do PromptModal.
// Salve como src/ConfirmModal.tsx
import { useEffect, useRef, useState } from 'react'

type Props = {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  onConfirm: () => Promise<void>
  onClose: () => void
}

export function ConfirmModal({
  open, title, message, confirmLabel = 'Confirmar', onConfirm, onClose,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const handleClose = () => {
    setError('')
    onClose()
  }

  const confirm = async () => {
    setBusy(true)
    setError('')
    try {
      await onConfirm()
      handleClose()
    } catch {
      setError('Não foi possível concluir. Tente de novo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      onClose={handleClose}
      onClick={e => e.target === dialogRef.current && handleClose()}
    >
      <div className="modal-body">
        <h3>{title}</h3>
        <p>{message}</p>

        {error && <p className="modal-error">{error}</p>}

        <div className="modal-actions">
          {/* foco começa no Cancelar: Enter sem querer não apaga nada */}
          <button className="btn btn-secondary" onClick={handleClose} autoFocus>
            Cancelar
          </button>
          <button className="btn btn-danger" onClick={confirm} disabled={busy}>
            {busy ? 'Excluindo...' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}
