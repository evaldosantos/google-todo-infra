import { useState } from 'react'
import { useGoogleLogin } from '@react-oauth/google'

type TaskList = { id: string; title: string }
type Task = { id: string; title: string; status: string }

const API = 'https://tasks.googleapis.com/tasks/v1'

export default function App() {
  const [token, setToken] = useState<string>()
  const [lists, setLists] = useState<TaskList[]>([])
  const [tasks, setTasks] = useState<Task[]>([])

  const get = (url: string) =>
    fetch(url, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json())

  const login = useGoogleLogin({
    scope: 'https://www.googleapis.com/auth/tasks',
    onSuccess: async ({ access_token }) => {
      setToken(access_token)
      const data = await fetch(`${API}/users/@me/lists`, {
        headers: { Authorization: `Bearer ${access_token}` },
      }).then(r => r.json())
      console.log(data)
      setLists(data.items ?? [])
    },
  })

  const openList = async (id: string) => {
    const data = await get(`${API}/lists/${id}/tasks`)
    setTasks(data.items ?? [])
  }

  if (!token) return <button onClick={() => login()}>Entrar com Google</button>

  return (
    <div>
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