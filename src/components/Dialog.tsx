import { type ReactNode, useEffect, useRef, useState } from 'react'

interface Props {
  title: string
  submitLabel: string
  onSubmit: () => void
  onClose: () => void
  children: ReactNode
  /** Botão de excluir em dois toques; `warning` explica o que some. */
  remove?: { label: string; warning: string; onRemove: () => void }
}

export function Dialog({ title, submitLabel, onSubmit, onClose, children, remove }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    const dialog = ref.current!
    if (!dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onMouseDown={(e) => e.target === ref.current && onClose()}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
      >
        <h2>{title}</h2>
        {children}
        {confirming && <p className="error" role="alert">{remove!.warning}</p>}
        <div className="actions">
          {remove && (
            <button
              type="button"
              className="danger"
              onClick={() => (confirming ? remove.onRemove() : setConfirming(true))}
            >
              {confirming ? 'Sim, excluir' : remove.label}
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" className="primary">{submitLabel}</button>
        </div>
      </form>
    </dialog>
  )
}
