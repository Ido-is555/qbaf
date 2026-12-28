import { createContext, useContext } from 'react'
import type { GraphHighlight } from '../../types/graph'

const NONE: GraphHighlight = { selection: null, relatedNodeIds: new Set(), relatedEdgeIds: new Set() }

/**
 * The current selection, for the node cards. Passed by context rather than through node data, so a
 * new selection does not recreate React Flow's node objects (which would re-measure every card).
 */
export const GraphHighlightContext = createContext<GraphHighlight>(NONE)

export type NodeEmphasis = 'normal' | 'selected' | 'related' | 'dimmed'

export function useNodeEmphasis(id: string): NodeEmphasis {
  const { selection, relatedNodeIds } = useContext(GraphHighlightContext)
  if (!selection) return 'normal'
  if (selection.kind === 'node' && selection.id === id) return 'selected'
  return relatedNodeIds.has(id) ? 'related' : 'dimmed'
}
