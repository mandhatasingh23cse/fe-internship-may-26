import { useState, useEffect, useRef, useCallback } from 'react'
import type { Item } from '../types'
import { searchItems } from '../services/mockApi'
import { useDebounce } from './useDebounce'

function readQueryFromUrl(): string {
  return new URLSearchParams(window.location.search).get('q') ?? ''
}

function writeQueryToUrl(query: string): void {
  const params = new URLSearchParams(window.location.search)
  if (query) {
    params.set('q', query)
  } else {
    params.delete('q')
  }
  const search = params.toString()
  const nextUrl = `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`
  window.history.replaceState(null, '', nextUrl)
}

export interface UseSearchReturn {
  query: string
  setQuery: (q: string) => void
  results: Item[]
  isLoading: boolean
  error: string | null
}

export function useSearch(): UseSearchReturn {
  const [query, setQueryState] = useState(readQueryFromUrl)
  const [results, setResults] = useState<Item[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestIdRef = useRef(0)
  const debouncedQuery = useDebounce(query, 300)

  const setQuery = useCallback((nextQuery: string) => {
    setQueryState(nextQuery)
    writeQueryToUrl(nextQuery)
  }, [])

  useEffect(() => {
    const onPopState = () => setQueryState(readQueryFromUrl())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    const requestId = ++requestIdRef.current
    setIsLoading(true)
    setError(null)

    searchItems(debouncedQuery)
      .then(nextResults => {
        if (requestId !== requestIdRef.current) return
        setIsLoading(false)
        setResults(nextResults)
      })
      .catch(err => {
        if (requestId !== requestIdRef.current) return
        setIsLoading(false)
        setError(err instanceof Error ? err.message : 'Search failed')
        setResults([])
      })

    return () => {
      requestIdRef.current++
    }
  }, [debouncedQuery])

  return { query, setQuery, results, isLoading, error }
}
