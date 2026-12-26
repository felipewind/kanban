import { initializeApp } from 'firebase/app'
import {
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as authSignOut,
  type User,
} from 'firebase/auth'
import {
  clearIndexedDbPersistence,
  collection,
  connectFirestoreEmulator,
  doc,
  type DocumentReference,
  type FirestoreError,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Query,
  setDoc,
  terminate,
  waitForPendingWrites,
  writeBatch,
} from 'firebase/firestore'
import { firebaseConfig } from '../firebaseConfig'
import type { Board, Card } from '../types'
import type { Store, StoreError } from './store'

const emulator = import.meta.env.VITE_EMULATOR === '1'
const app = initializeApp(
  emulator ? { projectId: 'demo-kanban', apiKey: 'demo', authDomain: 'localhost' } : firebaseConfig,
)
const auth = getAuth(app)
auth.languageCode = 'pt-BR'
// O cache local deixa o app abrir e editar sem internet; o Firestore envia quando a conexão volta.
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})
if (emulator) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}

export type { User }
export const watchUser = (onUser: (user: User | null) => void) => onAuthStateChanged(auth, onUser)

export async function signIn() {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  await signInWithPopup(auth, provider)
}

export async function signOut() {
  // Só apaga a cópia local se tudo já chegou ao servidor, para não perder edições feitas sem internet.
  const synced = await Promise.race([
    waitForPendingWrites(db).then(() => true, () => false),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 3000)),
  ])
  await authSignOut(auth)
  await terminate(db)
  if (synced) await clearIndexedDbPersistence(db).catch(() => {})
}

const errorKind = (e: FirestoreError): StoreError => (e.code === 'permission-denied' ? 'denied' : 'failed')

function watch<T>(query: Query, onData: (items: T[]) => void, onError: (e: StoreError) => void) {
  return onSnapshot(
    query,
    { includeMetadataChanges: true },
    (snap) => {
      // Cache vazio com internet quer dizer "ainda carregando", não "não há nada".
      if (snap.empty && snap.metadata.fromCache && navigator.onLine) return
      onData(snap.docs.map((d) => d.data() as T))
    },
    (e) => onError(errorKind(e)),
  )
}

const BATCH_LIMIT = 500

async function deleteAll(refs: DocumentReference[]) {
  const commits: Promise<void>[] = []
  for (let i = 0; i < refs.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db)
    refs.slice(i, i + BATCH_LIMIT).forEach((ref) => batch.delete(ref))
    commits.push(batch.commit())
  }
  await Promise.all(commits)
}

export function cloudStore(uid: string): Store {
  const boards = collection(db, 'users', uid, 'boards')
  const cards = (boardId: string) => collection(boards, boardId, 'cards')
  return {
    watchBoards: (onData, onError) =>
      watch<Board>(boards, (list) => onData(list.sort((a, b) => a.createdAt - b.createdAt)), onError),
    watchCards: (boardId, onData, onError) => watch<Card>(cards(boardId), onData, onError),
    saveBoard: (board) => setDoc(doc(boards, board.id), board),
    deleteBoard: (boardId, cardIds) =>
      deleteAll([...cardIds.map((id) => doc(cards(boardId), id)), doc(boards, boardId)]),
    async saveCards(boardId, list) {
      const batch = writeBatch(db)
      list.forEach((c) => batch.set(doc(cards(boardId), c.id), c))
      await batch.commit()
    },
    deleteCards: (boardId, cardIds) => deleteAll(cardIds.map((id) => doc(cards(boardId), id))),
  }
}
