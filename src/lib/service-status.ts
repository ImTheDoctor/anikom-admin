import { useSyncExternalStore } from 'react'
import {
  getServiceStatus,
  subscribeServiceStatus,
} from '@/lib/api'

export function useServiceDown() {
  return useSyncExternalStore(subscribeServiceStatus, getServiceStatus, () => false)
}
