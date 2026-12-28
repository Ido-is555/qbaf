import { useReactFlow } from '@xyflow/react'
import { useCallback, useRef } from 'react'
import { FIT_VIEW_OPTIONS, MINIMAP_SIZE, READABLE_ZOOM } from '../constants/graphConfig'
import type { ArgumentFlowNode, RelationFlowEdge } from '../types/graph'

/** Margins of the automatic view; the bottom keeps the claims clear of the minimap. */
const PADDING = { top: 28, x: 28, bottom: MINIMAP_SIZE.height + 30 }

/**
 * What the automatic view does when the canvas changes size:
 * - `readable`: the whole graph when it fits at a readable zoom, otherwise a readable zoom with the
 *   top of the graph and the root claim in view (the default);
 * - `fit-all`: the whole graph at any zoom (after "Fit to view");
 * - `user`: nothing; the user panned, zoomed or focused a claim, and that view is kept.
 */
type ViewMode = 'readable' | 'fit-all' | 'user'

export function useAutoFit() {
  const { fitView, getNodes, setViewport } = useReactFlow<ArgumentFlowNode, RelationFlowEdge>()
  const mode = useRef<ViewMode>('readable')
  const container = useRef<HTMLElement | null>(null)

  const applyReadableView = useCallback(
    (duration: number) => {
      const element = container.current
      const nodes = getNodes()
      if (!element || nodes.length === 0) return
      const width = element.clientWidth
      const height = element.clientHeight
      const minX = Math.min(...nodes.map((node) => node.position.x))
      const minY = Math.min(...nodes.map((node) => node.position.y))
      const maxX = Math.max(...nodes.map((node) => node.position.x + (node.width ?? 0)))
      const maxY = Math.max(...nodes.map((node) => node.position.y + (node.height ?? 0)))
      const availableWidth = width - 2 * PADDING.x
      const availableHeight = height - PADDING.top - PADDING.bottom
      const fitZoom = Math.min(availableWidth / (maxX - minX), availableHeight / (maxY - minY), FIT_VIEW_OPTIONS.maxZoom)
      if (fitZoom >= READABLE_ZOOM) {
        void fitView({ ...FIT_VIEW_OPTIONS, duration })
        return
      }
      const zoom = READABLE_ZOOM
      const root = nodes.find((node) => node.data.argument.isRoot) ?? nodes[0]
      // Root claim centred, without leaving empty space beside the graph.
      const centred = width / 2 - (root.position.x + (root.width ?? 0) / 2) * zoom
      const graphWidth = (maxX - minX) * zoom
      const x =
        graphWidth <= availableWidth
          ? PADDING.x + (availableWidth - graphWidth) / 2 - minX * zoom
          : Math.min(PADDING.x - minX * zoom, Math.max(width - PADDING.x - maxX * zoom, centred))
      const graphHeight = (maxY - minY) * zoom
      // Too tall: the root at the top, with the claims that support or attack it below. The root is
      // usually the top card anyway; a relation out of the root can place cards above it.
      const y =
        graphHeight <= availableHeight
          ? PADDING.top + (availableHeight - graphHeight) / 2 - minY * zoom
          : PADDING.top - root.position.y * zoom
      void setViewport({ x, y, zoom }, { duration })
    },
    [fitView, getNodes, setViewport],
  )

  /** The default view: readable, with the root claim in view. */
  const showReadable = useCallback(
    (duration = 0) => {
      mode.current = 'readable'
      applyReadableView(duration)
    },
    [applyReadableView],
  )

  /** "Fit to view": the whole graph, at whatever zoom that takes. */
  const fitAll = useCallback(
    (duration = 0) => {
      mode.current = 'fit-all'
      void fitView({ ...FIT_VIEW_OPTIONS, duration })
    },
    [fitView],
  )

  /** For moves the user asked for outside the canvas, e.g. zoom buttons or focusing a claim. */
  const markViewChosen = useCallback(() => {
    mode.current = 'user'
  }, [])

  /** React Flow passes an event only for moves made directly on the canvas. */
  const onMoveStart = useCallback((event: unknown) => {
    if (event) mode.current = 'user'
  }, [])

  /** Ref callback for the canvas container: re-applies the automatic view when its size changes. */
  const observe = useCallback(
    (element: HTMLElement | null) => {
      container.current = element
      if (!element) return
      let size = { width: element.clientWidth, height: element.clientHeight }
      const observer = new ResizeObserver(() => {
        const next = { width: element.clientWidth, height: element.clientHeight }
        if (next.width === size.width && next.height === size.height) return
        size = next
        if (next.width === 0 || next.height === 0) return
        if (mode.current === 'readable') applyReadableView(0)
        else if (mode.current === 'fit-all') void fitView(FIT_VIEW_OPTIONS)
      })
      observer.observe(element)
      return () => observer.disconnect()
    },
    [applyReadableView, fitView],
  )

  return { showReadable, fitAll, markViewChosen, onMoveStart, observe }
}
