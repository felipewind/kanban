import { useDroppable } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useState } from 'react'
import type { Card, Column } from '../types'

interface Props {
  column: Column
  stage: 'todo' | 'doing' | 'done'
  cards: Card[]
  onAdd: (title: string) => void
  onEdit: () => void
  onOpenCard: (card: Card) => void
}

export function ColumnView({ column, stage, cards, onAdd, onEdit, onOpenCard }: Props) {
  const { setNodeRef } = useDroppable({ id: column.id })
  const [title, setTitle] = useState('')

  return (
    <section className={`column ${stage}`} aria-label={column.name}>
      <header>
        <h2>{column.name}</h2>
        <span className="count" aria-label={`${cards.length} cartões`}>{cards.length}</span>
        <button className="icon" onClick={onEdit} aria-label={`Editar coluna ${column.name}`}>⋯</button>
      </header>
      <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <div className="cards" ref={setNodeRef}>
          {cards.map((card) => <CardView key={card.id} card={card} onOpen={() => onOpenCard(card)} />)}
        </div>
      </SortableContext>
      <form
        className="add"
        onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim()) return
          onAdd(title.trim())
          setTitle('')
        }}
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Novo cartão"
          aria-label={`Novo cartão em ${column.name}`}
          maxLength={200}
          enterKeyHint="done"
        />
        {title.trim() && <button className="primary">Adicionar</button>}
      </form>
    </section>
  )
}

function CardView({ card, onOpen }: { card: Card; onOpen: () => void }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: card.id })
  return (
    <div
      ref={setNodeRef}
      className={isDragging ? 'card ghost' : 'card'}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      aria-roledescription="cartão"
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          // Sem isto, o mesmo Enter já envia o formulário que acabou de abrir.
          e.preventDefault()
          onOpen()
        } else listeners?.onKeyDown?.(e)
      }}
    >
      {card.title}
      {card.description && <p>{card.description}</p>}
    </div>
  )
}
