import { useState, type FormEvent } from 'react'

export function AddTask({ onAdd }: { onAdd: (title: string) => Promise<void> }) {
  const [title, setTitle] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const value = title.trim()
    if (!value) return

    setSaving(true)
    await onAdd(value)
    setSaving(false)
    setTitle('')
  }

  return (
    <form className="inline-form" onSubmit={submit}>
      <input
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="Adicionar tarefa"
        disabled={saving}
      />
      <button type="submit" className="btn btn-icon" disabled={saving}>+</button>
    </form>
  )
}
