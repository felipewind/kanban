export interface Column {
  id: string
  name: string
}

export interface Board {
  id: string
  name: string
  columns: Column[]
  createdAt: number
}

export interface Card {
  id: string
  title: string
  description: string
  columnId: string
  order: number
  createdAt: number
}

export const newId = () => crypto.randomUUID()

export function newBoard(name: string): Board {
  return {
    id: newId(),
    name,
    columns: ['Backlog', 'Fazendo', 'Pronto'].map((n) => ({ id: newId(), name: n })),
    createdAt: Date.now(),
  }
}
