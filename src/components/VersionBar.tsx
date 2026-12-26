import { useRef } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

/** Versão no rodapé de todas as telas. Quando há outra publicada, oferece atualizar. */
export function VersionBar() {
  const registration = useRef<ServiceWorkerRegistration>(undefined)
  const {
    needRefresh: [updateReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, current) {
      if (!current) return
      registration.current = current
      // O app instalado pode ficar dias aberto: procura versão nova sempre que ele volta para a tela.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') current.update().catch(() => {})
      })
    },
  })

  function update() {
    // Na primeira visita a versão nova assume sozinha e não fica esperando: basta recarregar.
    if (registration.current?.waiting) void updateServiceWorker()
    else location.reload()
  }

  return (
    <footer className="version">
      Versão {__APP_VERSION__}
      {updateReady && (
        <button onClick={update}>Nova versão disponível: atualizar</button>
      )}
    </footer>
  )
}
