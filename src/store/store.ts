import type { Board, Card } from '../types'

export type StoreError = 'denied' | 'failed'
type OnError = (error: StoreError) => void

/** O mesmo contrato para o Firebase e para o navegador, então as telas não sabem qual está em uso. */
export interface Store {
  watchBoards(onData: (boards: Board[]) => void, onError: OnError): () => void
  watchCards(boardId: string, onData: (cards: Card[]) => void, onError: OnError): () => void
  saveBoard(board: Board): Promise<void>
  deleteBoard(boardId: string, cardIds: string[]): Promise<void>
  saveCards(boardId: string, cards: Card[]): Promise<void>
  deleteCards(boardId: string, cardIds: string[]): Promise<void>
}
