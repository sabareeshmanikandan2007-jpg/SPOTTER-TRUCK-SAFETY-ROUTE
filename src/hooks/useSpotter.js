import { useContext } from 'react'
import { SpotterContext } from '../context/spotterContextInstance'

export function useSpotter() {
  const ctx = useContext(SpotterContext)
  if (!ctx) {
    throw new Error('useSpotter must be used within SpotterProvider')
  }
  return ctx
}
