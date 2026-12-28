import { createContext, useContext } from 'react'
import type { AdminInfo } from '@/lib/types'

export const AdminContext = createContext<AdminInfo | null>(null)
/** Admin yang sedang masuk; hanya dipakai di dalam panel. */
export const useAdmin = () => useContext(AdminContext)!
