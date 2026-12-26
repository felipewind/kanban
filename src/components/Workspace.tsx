import { useEffect, useRef, useState } from 'react'
import type { Store } from '../store/store'
import { type Board, newBoard } from '../types'
import { BoardView } from './BoardView'
import { Dialog } from './Dialog'

interface Props {
  store: Store
  /** E-mail logado; ausente no modo offline. */
  account?: string
  onDenied?: () => void
  onExit: () => void
}

export function Workspace({ store, account, onDenied, onExit }: Props) {
  const [boards, setBoards] = useState<Board[] | null>(null)
  const lastKey = account === undefined ? 'kanban.last.offline' : 'kanban.last'
  const [activeId, setActiveId] = useState(() => localStorage.getItem(lastKey))
  const [creating, setCreating] = useState(false)
  const [problem, setProblem] = useState('')
  const denied = useRef(onDenied)
  denied.current = onDenied

  useEffect(
    () =>
      store.watchBoards(setBoards, (e) =>
        e === 'denied' ? denied.current?.() : setProblem('Não foi possível carregar os quadros. Recarregue a página.'),
      ),
    [store],
  )

  function run(write: Promise<void>) {
    write.catch(() => setProblem('A última alteração não foi salva. Tente de novo.'))
  }

  function open(id: string) {
    localStorage.setItem(lastKey, id)
    setActiveId(id)
  }

  function create(name: string) {
    const board = newBoard(name)
    run(store.saveBoard(board))
    open(board.id)
    setCreating(false)
  }

  const active = boards?.find((b) => b.id === activeId) ?? boards?.[0]

  return (
    <div className="app">
      <header className="topbar">
        <nav className="tabs" aria-label="Quadros">
          {boards?.map((b) => (
            <button key={b.id} aria-current={b === active ? 'page' : undefined} onClick={() => open(b.id)}>
              {b.name}
            </button>
          ))}
          {boards && boards.length > 0 && (
            <button className="new-tab" onClick={() => setCreating(true)}>+ Quadro</button>
          )}
        </nav>
        <div className="account">
          <span title={account ?? 'Dados só neste navegador'}>{account ?? 'Offline'}</span>
          <button onClick={onExit}>{account === undefined ? 'Fazer login' : 'Sair'}</button>
        </div>
      </header>

      {problem && (
        <p className="banner" role="alert">
          {problem} <button onClick={() => setProblem('')}>Fechar</button>
        </p>
      )}

      {boards === null && <div className="center" role="status">Carregando…</div>}
      {boards?.length === 0 && (
        <main className="center">
          <h1>Crie seu primeiro quadro</h1>
          <p>Ele começa com as colunas Backlog, Fazendo e Pronto. Depois você muda como quiser.</p>
          <button className="primary" onClick={() => setCreating(true)}>Criar quadro</button>
        </main>
      )}
      {active && <BoardView key={active.id} board={active} store={store} run={run} onProblem={setProblem} />}
      {creating && <NewBoardDialog onCreate={create} onClose={() => setCreating(false)} />}
    </div>
  )
}

function NewBoardDialog({ onCreate, onClose }: { onCreate: (name: string) => void; onClose: () => void }) {
  const [name, setName] = useState('')
  return (
    <Dialog title="Novo quadro" submitLabel="Criar" onClose={onClose} onSubmit={() => name.trim() && onCreate(name.trim())}>
      <label>
        Nome
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Trabalho" required maxLength={60} autoFocus />
      </label>
    </Dialog>
  )
}
