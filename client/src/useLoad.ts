import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Runs an async loader when its dependencies change and keeps data, error and loading state.
 * `reload()` runs it again, for example after saving a form. The old data stays on screen meanwhile.
 */
export function useLoad<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  // Only the newest request may change the state. A slow old answer is ignored.
  const latest = useRef(0)

  const run = useCallback(loader, deps)

  const reload = useCallback(async () => {
    const request = ++latest.current
    setLoading(true)
    setError(null)
    try {
      const result = await run()
      if (request === latest.current) setData(result)
    } catch (e) {
      if (request === latest.current) setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      if (request === latest.current) setLoading(false)
    }
  }, [run])

  useEffect(() => {
    void reload()
    return () => {
      latest.current++
    }
  }, [reload])

  return { data, setData, error, loading, reload }
}
