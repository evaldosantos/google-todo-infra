import { useEffect, useState } from 'react'
import { useGoogleLogin } from '@react-oauth/google'

type TaskList = { id: string; title: string }
type Task = { id: string; title: string; status: string }

export default function App() {
  const [loggedIn, setLoggedIn] = useState<boolean>()
  const [lists, setLists] = useState<TaskList[]>([])
  const [tasks, setTasks] = useState<Task[]>([])

  useEffect(() => {
    fetch('/api/auth/me').then(r => setLoggedIn(r.ok))
  }, [])

  useEffect(() => {
    if (!loggedIn) return
    fetch('/api/lists')
      .then(r => r.json())
      .then(d => setLists(d.items ?? []))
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

  const openList = async (id: string) => {
    const d = await fetch(`/api/lists/${id}/tasks`).then(r => r.json())
    setTasks(d.items ?? [])
  }

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    setLoggedIn(false)
    setLists([])
    setTasks([])
  }

  if (loggedIn === undefined) return <p>Carregando...</p>
  if (!loggedIn) return <button onClick={() => login()}>Entrar com Google</button>

  return (
    <div>
      <button onClick={logout}>Sair</button>
      <h2>Minhas listas</h2>
      {lists.map(l => (
        <button key={l.id} onClick={() => openList(l.id)}>{l.title}</button>
      ))}
      <ul>
        {tasks.map(t => (
          <li key={t.id}>{t.status === 'completed' ? '✅' : '⬜'} {t.title}</li>
        ))}
      </ul>
    </div>
  )
}