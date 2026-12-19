import { useEffect, useState } from 'react'
import { useGoogleLogin } from '@react-oauth/google'
import { TaskItem } from './TaskItem'
import { PromptModal } from './PromptModal'
import { LoginScreen } from './LoginScreen'
import { ListMenu } from './ListMenu'
import { ConfirmModal } from './ConfirmModal'
import emptyIcon from './assets/empty-tasks.svg'
import './index.css'

type TaskList = { id: string; title: string }
type Task = { id: string; title: string; status: string }

const json = (r: Response) => r.json()

type ModalState = { kind: 'list' } | { kind: 'task'; listId: string } | null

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
  const [modal, setModal] = useState<ModalState>(null)
  const [toDelete, setToDelete] = useState<TaskList | null>(null) // lista aguardando confirmação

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

      // ignora ids salvos de listas que não existem mais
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
  // (se der erro, o throw faz o modal continuar aberto mostrando a mensagem)
  const addList = async (title: string) => {
    const r = await fetch('/api/lists', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    })
    if (!r.ok) throw new Error('Falha ao criar lista')
    const list: TaskList = await r.json()

    setLists(l => [...l, list])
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

  // cria a tarefa no Google e coloca no topo da coluna
  const addTask = async (listId: string, title: string) => {
    const r = await fetch(`/api/lists/${listId}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    })
    if (!r.ok) throw new Error('Falha ao criar tarefa')
    const task: Task = await r.json()
    setTasks(t => ({ ...t, [listId]: [task, ...(t[listId] ?? [])] }))
  }

  const deleteList = async (id: string) => {
    const r = await fetch(`/api/lists/${id}`, { method: 'DELETE' })
    if (!r.ok) throw new Error('Falha ao excluir lista') // modal mostra o erro

    setLists(l => l.filter(x => x.id !== id))
    setSelected(s => s.filter(x => x !== id))
    setTasks(({ [id]: _removed, ...rest }) => rest)
  }

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    setLoggedIn(false)
    setLists([])
    setSelected([])
    setTasks({})
  }

  if (loggedIn === undefined) {
    return (
      <div className="login-page">
        <p className="empty">Carregando...</p>
      </div>
    )
  }
  if (!loggedIn) return <LoginScreen onLogin={() => login()} />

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

        <button
          className="btn btn-block add-list"
          onClick={() => setModal({ kind: 'list' })}
        >
          + Adicionar nova lista
        </button>

        <button onClick={logout} className="btn btn-secondary btn-block logout">
          Sair
        </button>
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
              <header className="column-header">
                <h2>{l.title}</h2>
                <ListMenu onDelete={() => setToDelete(l)} />
              </header>
              <button
                className="btn btn-secondary btn-block add-task"
                onClick={() => setModal({ kind: 'task', listId: l.id })}
              >
                + Adicionar nova tarefa
              </button>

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

      <PromptModal
        open={modal !== null}
        title={modal?.kind === 'task' ? 'Nova tarefa' : 'Nova lista'}
        placeholder={modal?.kind === 'task' ? 'O que precisa ser feito?' : 'Nome da lista'}
        onClose={() => setModal(null)}
        onSubmit={value =>
          modal?.kind === 'task' ? addTask(modal.listId, value) : addList(value)
        }
      />

      <ConfirmModal
        open={toDelete !== null}
        title="Excluir lista"
        message={`Tem certeza que deseja excluir "${toDelete?.title}"? Todas as tarefas dela serão apagadas no Google Tasks.`}
        confirmLabel="Excluir"
        onConfirm={() => deleteList(toDelete!.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  )
}
