import { useEffect, useRef, useState, type FormEvent } from 'react'

type Props = {
  open: boolean
  title: string
  placeholder?: string
  onSubmit: (value: string) => Promise<void>
  onClose: () => void
}

export function PromptModal({ open, title, placeholder, onSubmit, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // abre/fecha o <dialog> quando a prop `open` muda
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      inputRef.current?.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  // limpa o campo sempre que fechar (Cancelar, Esc, clique fora ou sucesso)
  const handleClose = () => {
    setValue('')
    setError('')
    onClose()
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const v = value.trim()
    if (!v) return

    setSaving(true)
    setError('')
    try {
      await onSubmit(v)
      handleClose()
    } catch {
      setError('Não foi possível salvar. Tente de novo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      onClose={handleClose}
      // clique no fundo escuro fecha (o alvo é o próprio <dialog>, não o form)
      onClick={e => e.target === dialogRef.current && handleClose()}
    >
      <form onSubmit={submit}>
        <h3>{title}</h3>

        <input
          ref={inputRef}
          value={value}
          onChange={e => setValue(e.target.value)}
          placeholder={placeholder}
          disabled={saving}
        />

        {error && <p className="modal-error">{error}</p>}

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={handleClose}>
            Cancelar
          </button>
          <button type="submit" className="btn" disabled={saving || !value.trim()}>
            {saving ? 'Salvando...' : 'Adicionar'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
