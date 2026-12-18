import { useEffect, useState } from 'react'
import { useGoogleLogin } from '@react-oauth/google'

type TaskList = { id: string; title: string }
type Task = { id: string; title: string; status: string }
type ListWithTasks = TaskList & { tasks: Task[] }

export default function App() {
  const [loggedIn, setLoggedIn] = useState<boolean>()
  const [lists, setLists] = useState<ListWithTasks[]>([])


  useEffect(() => {
    fetch('/api/auth/me').then(r => setLoggedIn(r.ok))
  }, [])

  useEffect(() => {
    if (!loggedIn) return

    const load = async () => {
      const { items = [] } = await fetch('/api/lists').then(r => r.json())

      const withTasks = await Promise.all(
        items.map(async (list: TaskList) => {
          const d = await fetch(`/api/lists/${list.id}/tasks`).then(r => r.json())
          return { ...list, tasks: d.items ?? [] }
        })
      )

      setLists(withTasks)
    }

    load()
  }, [loggedIn])

  const login = useGoogleLogin({
    flow: 'auth-code',
    scope: 'https://www.googleapis.com/auth/tasks.readonly',
    onSuccess: async ({ code }) => {
      const r = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      setLoggedIn(r.ok)
    },
    onError: () => console.log('Login falhou'),
  })

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    setLoggedIn(false)
    setLists([])
  }

  if (loggedIn === undefined) return <p>Carregando...</p>
  if (!loggedIn) return <button onClick={() => login()}>Entrar com Google</button>

  return (
    <div>
      <button onClick={logout}>Sair</button>
      {lists.map(list => (
        <section key={list.id}>
          <h2>{list.title}</h2>
          <ul>
            {list.tasks.map(t => (
              <li key={t.id}>{t.status === 'completed' ? '✅' : '⬜'} {t.title}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}