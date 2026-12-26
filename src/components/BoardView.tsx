import {
  closestCorners,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type KeyboardCoordinateGetter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useEffect, useMemo, useState } from 'react'
import { groupCards, placeCard } from '../order'
import type { Store } from '../store/store'
import { type Board, type Card, type Column, newId } from '../types'
import { CardDialog } from './CardDialog'
import { ColumnView } from './ColumnView'
import { Dialog } from './Dialog'

interface Props {
  board: Board
  store: Store
  run: (write: Promise<void>) => void
  onProblem: (message: string) => void
}

type Layout = Record<string, string[]>
type Open =
  | { kind: 'board' }
  | { kind: 'newColumn' }
  | { kind: 'column'; column: Column }
  | { kind: 'card'; card: Card }
  | null

const plural = (n: number) => (n === 1 ? '1 cartão' : `${n} cartões`)

export function BoardView({ board, store, run, onProblem }: Props) {
  const [cards, setCards] = useState<Card[] | null>(null)
  const [open, setOpen] = useState<Open>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  // Posições provisórias enquanto o cartão está sendo arrastado.
  const [layout, setLayout] = useState<Layout | null>(null)

  useEffect(
    () => store.watchCards(board.id, setCards, () => onProblem('Não foi possível carregar os cartões. Recarregue a página.')),
    [store, board.id, onProblem],
  )

  const groups = useMemo(() => groupCards(cards ?? [], board.columns), [cards, board.columns])
  const byId = useMemo(() => new Map((cards ?? []).map((c) => [c.id, c])), [cards])

  // Setas para os lados levam ao topo da coluna vizinha; para cima e para baixo, o padrão do dnd-kit.
  const keyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
    if (event.code !== 'ArrowLeft' && event.code !== 'ArrowRight') return sortableKeyboardCoordinates(event, args)
    event.preventDefault()
    const { droppableRects, collisionRect } = args.context
    if (!collisionRect) return
    const x = collisionRect.left + collisionRect.width / 2
    const rects = board.columns.flatMap((c) => droppableRects.get(c.id) ?? [])
    const current = rects.findIndex((r) => x >= r.left && x <= r.right)
    const target = rects[current + (event.code === 'ArrowRight' ? 1 : -1)]
    return target && { x: target.left + 10, y: target.top }
  }

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Segurar um instante antes de arrastar deixa o dedo livre para rolar a tela.
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: keyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  )

  function saveCards(updates: Card[]) {
    const changed = new Set(updates.map((c) => c.id))
    setCards((prev) => [...(prev ?? []).filter((c) => !changed.has(c.id)), ...updates])
    run(store.saveCards(board.id, updates))
  }

  function moveCard(card: Card, columnId: string, index: number) {
    saveCards(placeCard(card, columnId, groups[columnId].filter((c) => c.id !== card.id), index))
  }

  const columnOf = (l: Layout, id: string) => (id in l ? id : Object.keys(l).find((col) => l[col].includes(id)))

  function onDragStart(id: string) {
    setDraggingId(id)
    setLayout(Object.fromEntries(Object.entries(groups).map(([col, list]) => [col, list.map((c) => c.id)])))
  }

  function onDragOver({ active, over }: DragOverEvent) {
    if (!over) return
    setLayout((prev) => {
      if (!prev) return prev
      const id = String(active.id)
      const from = columnOf(prev, id)
      const to = columnOf(prev, String(over.id))
      if (!from || !to || from === to) return prev
      const target = [...prev[to]]
      let index = target.indexOf(String(over.id))
      if (index < 0) index = target.length
      else {
        const top = active.rect.current.translated?.top ?? 0
        if (top > over.rect.top + over.rect.height / 2) index++
      }
      target.splice(index, 0, id)
      return { ...prev, [from]: prev[from].filter((x) => x !== id), [to]: target }
    })
  }

  function endDrag() {
    setDraggingId(null)
    setLayout(null)
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    const id = String(active.id)
    const card = byId.get(id)
    const column = layout && columnOf(layout, id)
    if (over && card && layout && column) {
      const list = layout[column]
      const from = list.indexOf(id)
      const overIndex = list.indexOf(String(over.id))
      const index = arrayMove(list, from, overIndex < 0 ? from : overIndex).indexOf(id)
      const moved = card.columnId !== column || groups[column].findIndex((c) => c.id === id) !== index
      if (moved) moveCard(card, column, index)
    }
    endDrag()
  }

  function saveCard(card: Card) {
    const before = byId.get(card.id)
    if (before && before.columnId !== card.columnId) moveCard(card, card.columnId, groups[card.columnId].length)
    else saveCards([card])
    setOpen(null)
  }

  function addCard(columnId: string, title: string) {
    const card: Card = { id: newId(), title, description: '', columnId, order: 0, createdAt: Date.now() }
    moveCard(card, columnId, groups[columnId].length)
  }

  function saveColumns(columns: Column[]) {
    run(store.saveBoard({ ...board, columns }))
    setOpen(null)
  }

  function removeColumn(column: Column) {
    const ids = groups[column.id].map((c) => c.id)
    if (ids.length > 0) run(store.deleteCards(board.id, ids))
    saveColumns(board.columns.filter((c) => c.id !== column.id))
  }

  if (cards === null) return <div className="center" role="status">Carregando…</div>

  const dragging = draggingId ? byId.get(draggingId) : undefined

  return (
    <main className="board">
      <div className="board-head">
        <h1>{board.name}</h1>
        <button className="secondary" onClick={() => setOpen({ kind: 'board' })}>Editar quadro</button>
        <button className="secondary" onClick={() => setOpen({ kind: 'newColumn' })}>+ Coluna</button>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        accessibility={{
          screenReaderInstructions: {
            draggable:
              'Pressione Enter para abrir o cartão. Pressione espaço para pegar, use as setas para mover, espaço para soltar e Esc para cancelar.',
          },
          announcements: {
            onDragStart: () => 'Cartão selecionado.',
            onDragOver: () => undefined,
            onDragEnd: () => 'Cartão solto.',
            onDragCancel: () => 'Movimento cancelado.',
          },
        }}
        onDragStart={(e) => onDragStart(String(e.active.id))}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={endDrag}
      >
        <div className={draggingId ? 'columns dragging' : 'columns'}>
          {board.columns.map((column, i) => (
            <ColumnView
              key={column.id}
              column={column}
              stage={i === board.columns.length - 1 && i > 0 ? 'done' : i === 0 ? 'todo' : 'doing'}
              cards={
                layout
                  ? (layout[column.id] ?? []).flatMap((id) => byId.get(id) ?? [])
                  : groups[column.id]
              }
              onAdd={(title) => addCard(column.id, title)}
              onEdit={() => setOpen({ kind: 'column', column })}
              onOpenCard={(card) => setOpen({ kind: 'card', card })}
            />
          ))}
          {board.columns.length === 0 && <p className="empty">Este quadro não tem colunas. Adicione uma para começar.</p>}
        </div>
        <DragOverlay>{dragging && <div className="card lifted">{dragging.title}</div>}</DragOverlay>
      </DndContext>

      {open?.kind === 'board' && (
        <NameDialog
          title="Editar quadro"
          initial={board.name}
          onClose={() => setOpen(null)}
          onSave={(name) => {
            run(store.saveBoard({ ...board, name }))
            setOpen(null)
          }}
          remove={{
            label: 'Excluir quadro',
            warning: `O quadro "${board.name}" e ${plural(cards.length)} serão apagados. Não dá para desfazer.`,
            onRemove: () => run(store.deleteBoard(board.id, cards.map((c) => c.id))),
          }}
        />
      )}
      {open?.kind === 'newColumn' && (
        <NameDialog
          title="Nova coluna"
          initial=""
          onClose={() => setOpen(null)}
          onSave={(name) => saveColumns([...board.columns, { id: newId(), name }])}
        />
      )}
      {open?.kind === 'column' && (
        <NameDialog
          title="Editar coluna"
          initial={open.column.name}
          position={{ index: board.columns.findIndex((c) => c.id === open.column.id), total: board.columns.length }}
          onClose={() => setOpen(null)}
          onSave={(name, index) => {
            const rest = board.columns.filter((c) => c.id !== open.column.id)
            rest.splice(index, 0, { ...open.column, name })
            saveColumns(rest)
          }}
          remove={{
            label: 'Excluir coluna',
            warning: `A coluna "${open.column.name}" e ${plural(groups[open.column.id]?.length ?? 0)} serão apagados. Não dá para desfazer.`,
            onRemove: () => removeColumn(open.column),
          }}
        />
      )}
      {open?.kind === 'card' && (
        <CardDialog
          card={open.card}
          columns={board.columns}
          onClose={() => setOpen(null)}
          onSave={saveCard}
          onRemove={() => {
            run(store.deleteCards(board.id, [open.card.id]))
            setOpen(null)
          }}
        />
      )}
    </main>
  )
}

interface NameDialogProps {
  title: string
  initial: string
  position?: { index: number; total: number }
  onSave: (name: string, index: number) => void
  onClose: () => void
  remove?: { label: string; warning: string; onRemove: () => void }
}

function NameDialog({ title, initial, position, onSave, onClose, remove }: NameDialogProps) {
  const [name, setName] = useState(initial)
  const [index, setIndex] = useState(position?.index ?? 0)
  return (
    <Dialog title={title} submitLabel="Salvar" onClose={onClose} remove={remove} onSubmit={() => name.trim() && onSave(name.trim(), index)}>
      <label>
        Nome
        <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} autoFocus />
      </label>
      {position && position.total > 1 && (
        <label>
          Posição
          <select value={index} onChange={(e) => setIndex(Number(e.target.value))}>
            {Array.from({ length: position.total }, (_, i) => (
              <option key={i} value={i}>{i + 1}ª de {position.total}</option>
            ))}
          </select>
        </label>
      )}
    </Dialog>
  )
}
