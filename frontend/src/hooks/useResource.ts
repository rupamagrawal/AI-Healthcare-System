import { useCallback, useEffect, useState, type DependencyList } from 'react'

export function useResource<T>(load: () => Promise<T>, dependencies: DependencyList = []) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const reload = useCallback(async () => {
    setLoading(true)
    setError('')
    try { setData(await load()) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load this information.') }
    finally { setLoading(false) }
  // The caller supplies stable dependencies to control reloading.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies)
  useEffect(() => { void reload() }, [reload])
  return { data, setData, loading, error, reload }
}
