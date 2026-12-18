import { useState } from 'react'

type Task = { id: string; title: string; status: string }

export function TaskItem({ task, onChange }: {
  task: Task
  onChange: (changes: Partial<Task>) => void
}) {
  const [title, setTitle] = useState(task.title)
  const done = task.status === 'completed'

  return (
    <li>
      <input
        type="checkbox"
        checked={done}
        onChange={() => onChange({ status: done ? 'needsAction' : 'completed' })}
      />
      <input
        value={title}
        onChange={e => setTitle(e.target.value)}
        // salva só ao sair do campo ou apertar Enter (não a cada letra)
        onBlur={() => title !== task.title && onChange({ title })}
        onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
        style={{ textDecoration: done ? 'line-through' : 'none' }}
      />
    </li>
  )
}