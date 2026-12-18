import { useEffect, useState, type FormEvent } from 'react'
import { useGoogleLogin } from '@react-oauth/google'
import { TaskItem } from './TaskItem'
import { AddTask } from './AddTask'
import emptyIcon from './assets/empty-tasks.svg'
import './index.css'

type TaskList = { id: string; title: string }
type Task = { id: string; title: string; status: string }

const json = (r: Response) => r.json()

const SELECTED_KEY = 'selected_lists'

const loadSelected = (): string[] =>
  JSON.parse(localStorage.getItem(SELECTED_KEY) ?? '[]')

const fetchTasks = (listId: string): Promise<Task[]> =>
  fetch(`/api/lists/${listId}/tasks`).then(json).then(d => d.items ?? [])

export default function App() {
  const [loggedIn, setLoggedIn] = useState<boolean>()
  const [lists, setLists] = useState<TaskList[]>([])
  const [selected, setSelected] = useState<string[]>(loadSelected) // ids das listas ligadas
  const [tasks, setTasks] = useState<Record<string, Task[]>>({})   // tarefas por id de lista
  const [newTitle, setNewTitle] = useState('')

  // no reload: pergunta para a API se já existe sessão
  useEffect(() => {
    fetch('/api/auth/me').then(r => setLoggedIn(r.ok))
  }, [])

  useEffect(() => {
    localStorage.setItem(SELECTED_KEY, JSON.stringify(selected))
  }, [selected])

  useEffect(() => {
    if (!loggedIn) return

    const load = async () => {
      const d = await fetch('/api/lists').then(json)
      const items: TaskList[] = d.items ?? []
      setLists(items)

      const ids = loadSelected().filter(id => items.some(l => l.id === id))
      setSelected(ids)

      const results = await Promise.all(ids.map(fetchTasks))
      setTasks(Object.fromEntries(ids.map((id, i) => [id, results[i]])))
    }

    load()
  }, [loggedIn])

  const login = useGoogleLogin({
    flow: 'auth-code',
    scope: 'https://www.googleapis.com/auth/tasks',
    onSuccess: async ({ code }) => {
      const r = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      setLoggedIn(r.ok)
    },
  })

  // liga/desliga uma lista: ligada busca as tarefas, desligada descarta
  const toggleList = async (id: string) => {
    if (selected.includes(id)) {
      setSelected(s => s.filter(x => x !== id))
      setTasks(({ [id]: _removed, ...rest }) => rest)
      return
    }
    setSelected(s => [...s, id])
    const items = await fetchTasks(id)
    setTasks(t => ({ ...t, [id]: items }))
  }

  // cria a lista no Google, adiciona na barra lateral e já liga ela
  const addList = async (e: FormEvent) => {
    e.preventDefault()
    const title = newTitle.trim()
    if (!title) return

    const list: TaskList = await fetch('/api/lists', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    }).then(json)

    setLists(l => [...l, list])
    setNewTitle('')
    toggleList(list.id)
  }

  // atualização otimista: muda a tela na hora, desfaz se a API falhar
  const updateTask = async (listId: string, taskId: string, changes: Partial<Task>) => {
    const previous = tasks
    setTasks(t => ({
      ...t,
      [listId]: t[listId].map(x => (x.id === taskId ? { ...x, ...changes } : x)),
    }))

    const r = await fetch(`/api/lists/${listId}/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes),
    })
    if (!r.ok) setTasks(previous)
  }

  const addTask = async (listId: string, title: string) => {
    const r = await fetch(`/api/lists/${listId}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    })
    if (!r.ok) return
    const task: Task = await r.json()
    setTasks(t => ({ ...t, [listId]: [task, ...(t[listId] ?? [])] }))
  }

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    setLoggedIn(false)
    setLists([])
    setSelected([])
    setTasks({})
  }

  if (loggedIn === undefined) return <p className="empty">Carregando...</p>
  if (!loggedIn) return <button onClick={() => login()}>Entrar com Google</button>

  return (
    <div className="app">
      {/* barra lateral fixa */}
      <aside className="sidebar">
        <h3>Listas</h3>

        {lists.map(l => (
          <label key={l.id}>
            <input
              type="checkbox"
              checked={selected.includes(l.id)}
              onChange={() => toggleList(l.id)}
            />
            {l.title}
          </label>
        ))}

        <form className="inline-form" onSubmit={addList}>
          <input
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            placeholder="Nova lista"
          />
          <button type="submit" className="btn btn-icon">+</button>
        </form>

        <button onClick={logout} className="btn logout">Sair</button>
      </aside>

      {/* colunas lado a lado: só as listas ligadas */}
      <main className="board">
        {selected.length === 0 && (
          <p className="empty">Ligue uma lista à esquerda para ver as tarefas.</p>
        )}

        {lists
          .filter(l => selected.includes(l.id))
          .map(l => (
            <section key={l.id} className="column">
              <h2>{l.title}</h2>
              <AddTask onAdd={title => addTask(l.id, title)} />

              {!tasks[l.id] ? (
                <p>Carregando...</p>
              ) : tasks[l.id].length === 0 ? (
                <div className="empty-list">
                  <img src={emptyIcon} alt="" />
                  <p>Nenhuma tarefa por aqui.<br />Adicione a primeira acima!</p>
                </div>
              ) : (
                <ul>
                  {tasks[l.id].map(t => (
                    <TaskItem
                      key={t.id}
                      task={t}
                      onChange={changes => updateTask(l.id, t.id, changes)}
                    />
                  ))}
                </ul>
              )}
            </section>
          ))}
      </main>
    </div>
  )
}
