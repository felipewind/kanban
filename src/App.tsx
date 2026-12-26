import { useEffect, useState } from 'react'
import { Login } from './components/Login'
import { Workspace } from './components/Workspace'
import { firebaseConfig } from './firebaseConfig'
import type { User } from './store/cloud'
import { localStore } from './store/local'
import type { Store } from './store/store'

type Cloud = typeof import('./store/cloud')

const MODE_KEY = 'kanban.mode'
const configured = firebaseConfig.apiKey !== '' || import.meta.env.VITE_EMULATOR === '1'

export function App() {
  const [offline, setOffline] = useState(() => localStorage.getItem(MODE_KEY) === 'offline')
  const [cloud, setCloud] = useState<Cloud | null>(null)
  const [session, setSession] = useState<{ user: User; store: Store } | null>(null)
  const [loading, setLoading] = useState(configured)
  const [denied, setDenied] = useState(false)
  const [loginError, setLoginError] = useState('')

  useEffect(() => {
    if (offline || !configured) return
    let stop: (() => void) | undefined
    let cancelled = false
    import('./store/cloud').then(
      (mod) => {
        if (cancelled) return
        setCloud(mod)
        stop = mod.watchUser((user) => {
          setSession(user && { user, store: mod.cloudStore(user.uid) })
          setLoading(false)
        })
      },
      () => {
        setLoginError('Não foi possível carregar o login. Confira a internet e recarregue a página.')
        setLoading(false)
      },
    )
    return () => {
      cancelled = true
      stop?.()
    }
  }, [offline])

  function chooseOffline(on: boolean) {
    if (on) {
      localStorage.setItem(MODE_KEY, 'offline')
      // Pede ao navegador para não limpar os dados quando faltar espaço.
      void navigator.storage?.persist?.()
    } else {
      localStorage.removeItem(MODE_KEY)
    }
    setOffline(on)
  }

  async function signIn() {
    setLoginError('')
    try {
      await cloud!.signIn()
    } catch (e) {
      const code = (e as { code?: string }).code
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return
      setLoginError(
        code === 'auth/popup-blocked'
          ? 'O navegador bloqueou a janela do Google. Libere pop-ups para este site e tente de novo.'
          : `Não foi possível entrar (${code ?? 'erro desconhecido'}). Tente de novo.`,
      )
    }
  }

  async function signOut() {
    await cloud!.signOut()
    // O Firestore é encerrado ao sair; recarregar abre uma conexão limpa.
    location.reload()
  }

  if (offline) {
    return <Workspace key="offline" store={localStore} onExit={() => chooseOffline(false)} />
  }
  if (loading) return <div className="center" role="status">Carregando…</div>
  if (session && !denied) {
    return (
      <Workspace
        key={session.user.uid}
        store={session.store}
        account={session.user.email ?? ''}
        onDenied={() => setDenied(true)}
        onExit={signOut}
      />
    )
  }
  return (
    <Login
      canSignIn={cloud !== null}
      configured={configured}
      deniedEmail={session ? (session.user.email ?? '') : null}
      error={loginError}
      onSignIn={signIn}
      onSwitchAccount={signOut}
      onOffline={() => chooseOffline(true)}
    />
  )
}
