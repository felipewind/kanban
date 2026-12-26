import type { Card, Column } from './types'

const MIN_GAP = 1e-6

/** Cartões de cada coluna, em ordem. Cartão de coluna que não existe mais cai na primeira. */
export function groupCards(cards: Card[], columns: Column[]): Record<string, Card[]> {
  const groups: Record<string, Card[]> = Object.fromEntries(columns.map((c) => [c.id, []]))
  if (columns.length === 0) return groups
  for (const card of cards) (groups[card.columnId] ?? groups[columns[0].id]).push(card)
  for (const list of Object.values(groups)) {
    list.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt)
  }
  return groups
}

/**
 * Coloca o cartão na posição `index` da coluna e devolve só os cartões que precisam ser gravados.
 * `siblings` são os outros cartões da coluna, já em ordem e sem o cartão movido.
 */
export function placeCard(card: Card, columnId: string, siblings: Card[], index: number): Card[] {
  const before = siblings[index - 1]?.order
  const after = siblings[index]?.order

  if (before === undefined || after === undefined || after - before > MIN_GAP) {
    let order = 0
    if (before !== undefined && after !== undefined) order = (before + after) / 2
    else if (before !== undefined) order = before + 1
    else if (after !== undefined) order = after - 1
    return [{ ...card, columnId, order }]
  }

  // Acabou o espaço entre os vizinhos: renumera a coluna inteira.
  const list = [...siblings]
  list.splice(index, 0, card)
  return list.map((c, i) => ({ ...c, columnId, order: i }))
}
