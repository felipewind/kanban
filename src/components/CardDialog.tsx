import { useState } from 'react'
import type { Card, Column } from '../types'
import { Dialog } from './Dialog'

interface Props {
  card: Card
  columns: Column[]
  onSave: (card: Card) => void
  onRemove: () => void
  onClose: () => void
}

export function CardDialog({ card, columns, onSave, onRemove, onClose }: Props) {
  const [title, setTitle] = useState(card.title)
  const [description, setDescription] = useState(card.description)
  const [columnId, setColumnId] = useState(card.columnId)
  return (
    <Dialog
      title="Editar cartão"
      submitLabel="Salvar"
      onClose={onClose}
      onSubmit={() => title.trim() && onSave({ ...card, title: title.trim(), description: description.trim(), columnId })}
      remove={{ label: 'Excluir', warning: 'O cartão será apagado. Não dá para desfazer.', onRemove }}
    >
      <label>
        Título
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
      </label>
      <label>
        Descrição
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} maxLength={5000} />
      </label>
      <label>
        Coluna
        <select value={columnId} onChange={(e) => setColumnId(e.target.value)}>
          {columns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
    </Dialog>
  )
}
