import { create } from 'zustand'
import type { RailMode } from './filters'

interface RailState {
  /** What the right-hand rail jumps by. */
  mode: RailMode
  /** The chosen letter or decade key, or null for everything. */
  activeKey: string | null
  /** Switching what the rail jumps by also clears the choice: a letter is not a decade. */
  setMode: (mode: RailMode) => void
  setActiveKey: (key: string | null) => void
}

/**
 * The rail's choice lives outside the selector because the selector unmounts
 * while a song plays: coming back to the list should land where you left it,
 * the same way the search filters (useLibraryStore) do.
 */
export const useRailStore = create<RailState>((set) => ({
  mode: 'letters',
  activeKey: null,
  setMode: (mode) => set({ mode, activeKey: null }),
  setActiveKey: (activeKey) => set({ activeKey }),
}))
