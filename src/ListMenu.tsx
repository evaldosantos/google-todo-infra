// Menu de três pontos do card da lista.
// Salve como src/ListMenu.tsx
import { useEffect, useRef, useState } from 'react'

export function ListMenu({ onDelete }: { onDelete: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // fecha ao clicar fora do menu ou apertar Esc
  useEffect(() => {
    if (!open) return

    const onClickOutside = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onEsc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)

    document.addEventListener('mousedown', onClickOutside)
    document.addEventListener('keydown', onEsc)
    // cleanup: remove os listeners quando fechar ou desmontar
    return () => {
      document.removeEventListener('mousedown', onClickOutside)
      document.removeEventListener('keydown', onEsc)
    }
  }, [open])

  return (
    <div className="menu" ref={ref}>
      <button
        className="menu-btn"
        aria-label="Opções da lista"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        ⋮
      </button>

      {open && (
        <div className="menu-dropdown" role="menu">
          <button
            role="menuitem"
            className="menu-item danger"
            onClick={() => {
              setOpen(false)
              onDelete()
            }}
          >
            Excluir lista
          </button>
        </div>
      )}
    </div>
  )
}
