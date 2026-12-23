import Button from '@mui/material/Button'
import Snackbar from '@mui/material/Snackbar'
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

// Short messages at the bottom of the screen, such as "Application saved" or "Moved to Interview" with Undo.

interface Toast {
  key: number
  message: string
  action?: { label: string; onClick: () => void }
}

type ShowToast = (message: string, action?: Toast['action']) => void

const ToastContext = createContext<ShowToast>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null)
  const [open, setOpen] = useState(false)

  const show = useCallback<ShowToast>((message, action) => {
    setToast({ key: Date.now(), message, action })
    setOpen(true)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <Snackbar
        key={toast?.key}
        open={open}
        // Messages with a button stay longer, so there is time to press it.
        autoHideDuration={toast?.action ? 8000 : 4000}
        onClose={(_, reason) => reason !== 'clickaway' && setOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        message={toast?.message}
        sx={{ bottom: { xs: 80, md: 24 } }}
        action={
          toast?.action && (
            <Button
              color="inherit"
              onClick={() => {
                setOpen(false)
                toast.action!.onClick()
              }}
            >
              {toast.action.label}
            </Button>
          )
        }
      />
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
