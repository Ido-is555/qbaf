import { NodeChangeset, type EdgeChangeset, type SelectionChange, type XYPosition } from '@xyflow/react'
import { useCallback, useMemo, useState } from 'react'
import type { ArgumentFlowNode, GraphSelection, RelationFlowEdge } from '../types/graph'
import type { EvaluatedGraph } from '../utils/evaluatedSelectors'
import { flowEdgeIds, getGraphHighlight, toArgumentNodes, toRelationEdges } from '../utils/graphElements'
import { computeGraphLayout } from '../utils/graphLayout'

/**
 * View state of the argument graph: where each card is drawn and what is selected.
 *
 * The evaluated result stays the single source of truth. Positions are view state only: dragging a
 * card moves it on screen and changes nothing in the QBAF. React Flow may only move, measure and
 * select nodes here; additions, removals and replacements are ignored (deleting is also switched off
 * on the canvas). Use a fresh instance (React key) per evaluated result.
 */
export function useArgumentGraph(evaluated: EvaluatedGraph) {
  const { graph, sourceText, qbaf } = evaluated

  const laidOutNodes = useMemo(
    () => toArgumentNodes(graph, computeGraphLayout(graph), sourceText, qbaf.issues),
    [graph, sourceText, qbaf.issues],
  )
  const edgeIds = useMemo(() => flowEdgeIds(graph), [graph])

  const [positionedNodes, setPositionedNodes] = useState<ArgumentFlowNode[]>(laidOutNodes)
  const [selection, setSelection] = useState<GraphSelection>(null)

  const onNodesChange = useCallback((changes: NodeChangeset<ArgumentFlowNode>) => {
    const viewChanges = new NodeChangeset<ArgumentFlowNode>(
      changes.toArray().filter((change) => change.type === 'position' || change.type === 'dimensions'),
    )
    if (!viewChanges.isEmpty()) setPositionedNodes((nodes) => viewChanges.applyTo(nodes))
    applySelectChanges('node', changes.getByType('select'), setSelection)
  }, [])

  const onEdgesChange = useCallback((changes: EdgeChangeset<RelationFlowEdge>) => {
    applySelectChanges('edge', changes.getByType('select'), setSelection)
  }, [])

  const selectNode = useCallback((id: string) => setSelection({ kind: 'node', id }), [])
  const selectEdge = useCallback((id: string) => setSelection({ kind: 'edge', id }), [])
  const clearSelection = useCallback(() => setSelection(null), [])
  const resetLayout = useCallback(() => setPositionedNodes(laidOutNodes), [laidOutNodes])

  const highlight = useMemo(() => getGraphHighlight(graph, edgeIds, selection), [graph, edgeIds, selection])

  // React Flow draws the selection from each element's `selected` flag; it mirrors `selection`.
  const nodes = useMemo(
    () =>
      positionedNodes.map((node) => {
        const selected = selection?.kind === 'node' && selection.id === node.id
        return node.selected === selected ? node : { ...node, selected }
      }),
    [positionedNodes, selection],
  )

  const centers = useMemo(() => new Map(positionedNodes.map((node) => [node.id, centerOf(node)])), [positionedNodes])
  const edges = useMemo(() => toRelationEdges(graph, edgeIds, centers, highlight), [graph, edgeIds, centers, highlight])

  return {
    nodes,
    edges,
    selection,
    highlight,
    onNodesChange,
    onEdgesChange,
    selectNode,
    selectEdge,
    clearSelection,
    resetLayout,
    centerOf: (id: string) => centers.get(id) ?? null,
    edgeIndex: (id: string) => edgeIds.indexOf(id),
  }
}

/** A newly selected element becomes the selection; deselecting the current one clears it. */
function applySelectChanges(kind: 'node' | 'edge', changes: SelectionChange[], setSelection: (update: (current: GraphSelection) => GraphSelection) => void) {
  if (changes.length === 0) return
  const picked = changes.find((change) => change.selected)
  setSelection((current) => {
    if (picked) return { kind, id: picked.id }
    const deselected = current?.kind === kind && changes.some((change) => change.id === current.id && !change.selected)
    return deselected ? null : current
  })
}

function centerOf(node: ArgumentFlowNode): XYPosition {
  return { x: node.position.x + (node.width ?? 0) / 2, y: node.position.y + (node.height ?? 0) / 2 }
}
