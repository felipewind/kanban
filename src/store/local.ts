import type { Board, Card } from '../types'
import type { Store } from './store'

const KEY = 'kanban.offline'

interface Data {
  boards: Board[]
  cards: Record<string, Card[]>
}

function read(): Data {
  const raw = localStorage.getItem(KEY)
  return raw ? (JSON.parse(raw) as Data) : { boards: [], cards: {} }
}

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

async function change(edit: (data: Data) => void) {
  const data = read()
  edit(data)
  localStorage.setItem(KEY, JSON.stringify(data))
  emit()
}

function watch(listener: () => void) {
  // O evento "storage" avisa quando outra aba muda os dados.
  const onStorage = (e: StorageEvent) => e.key === KEY && listener()
  listeners.add(listener)
  window.addEventListener('storage', onStorage)
  listener()
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/** Guarda tudo só neste navegador. Nada sai do aparelho. */
export const localStore: Store = {
  watchBoards: (onData) => watch(() => onData(read().boards)),
  watchCards: (boardId, onData) => watch(() => onData(read().cards[boardId] ?? [])),
  saveBoard: (board) =>
    change((d) => {
      const i = d.boards.findIndex((b) => b.id === board.id)
      if (i < 0) d.boards.push(board)
      else d.boards[i] = board
    }),
  deleteBoard: (boardId) =>
    change((d) => {
      d.boards = d.boards.filter((b) => b.id !== boardId)
      delete d.cards[boardId]
    }),
  saveCards: (boardId, cards) =>
    change((d) => {
      const byId = new Map((d.cards[boardId] ?? []).map((c) => [c.id, c]))
      for (const c of cards) byId.set(c.id, c)
      d.cards[boardId] = [...byId.values()]
    }),
  deleteCards: (boardId, cardIds) =>
    change((d) => {
      d.cards[boardId] = (d.cards[boardId] ?? []).filter((c) => !cardIds.includes(c.id))
    }),
}
