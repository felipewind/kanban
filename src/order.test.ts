import { describe, expect, it } from 'vitest'
import { groupCards, placeCard } from './order'
import type { Card } from './types'

const card = (id: string, columnId: string, order: number): Card => ({
  id, columnId, order, title: id, description: '', createdAt: 0,
})
const columns = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }]

function move(cards: Card[], id: string, columnId: string, index: number) {
  const moved = cards.find((c) => c.id === id)!
  const siblings = groupCards(cards, columns)[columnId].filter((c) => c.id !== id)
  const updates = placeCard(moved, columnId, siblings, index)
  return cards.map((c) => updates.find((u) => u.id === c.id) ?? c)
}
const ids = (cards: Card[], col: string) => groupCards(cards, columns)[col].map((c) => c.id)

describe('ordem dos cartões', () => {
  const cards = [card('1', 'a', 0), card('2', 'a', 1), card('3', 'a', 2)]

  it('move dentro da coluna', () => {
    expect(ids(move(cards, '3', 'a', 0), 'a')).toEqual(['3', '1', '2'])
    expect(ids(move(cards, '1', 'a', 1), 'a')).toEqual(['2', '1', '3'])
    expect(ids(move(cards, '1', 'a', 2), 'a')).toEqual(['2', '3', '1'])
  })

  it('move para outra coluna, inclusive vazia', () => {
    const next = move(cards, '2', 'b', 0)
    expect(ids(next, 'a')).toEqual(['1', '3'])
    expect(ids(next, 'b')).toEqual(['2'])
  })

  it('continua certo depois de muitas trocas no mesmo ponto', () => {
    let state = cards
    for (let i = 0; i < 200; i++) {
      const second = ids(state, 'a')[2]
      const expected = ids(state, 'a').filter((x) => x !== second)
      expected.splice(1, 0, second)
      state = move(state, second, 'a', 1)
      expect(ids(state, 'a')).toEqual(expected)
    }
  })

  it('não perde cartão de coluna excluída', () => {
    expect(ids([card('x', 'sumiu', 0)], 'a')).toEqual(['x'])
  })
})
