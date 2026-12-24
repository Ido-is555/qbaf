import { useRef, useState, type DragEvent } from 'react'

const carriesFiles = (event: DragEvent) => event.dataTransfer.types.includes('Files')

/**
 * Drag-and-drop handling for a file drop target: returns the handlers to spread on the element
 * and whether files are currently dragged over it. Non-file drags (text, links) are ignored.
 */
export function useFileDrop(onFilesDropped: (files: FileList) => void) {
  const [isDragging, setIsDragging] = useState(false)
  // dragenter/dragleave also fire for child elements; count them to know when the pointer really left.
  const dragDepth = useRef(0)

  const dropHandlers = {
    onDragEnter: (event: DragEvent) => {
      if (!carriesFiles(event)) return
      event.preventDefault()
      dragDepth.current += 1
      setIsDragging(true)
    },
    onDragOver: (event: DragEvent) => {
      if (!carriesFiles(event)) return
      event.preventDefault()
      event.dataTransfer.dropEffect = 'copy'
    },
    onDragLeave: () => {
      dragDepth.current = Math.max(0, dragDepth.current - 1)
      if (dragDepth.current === 0) setIsDragging(false)
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault()
      dragDepth.current = 0
      setIsDragging(false)
      if (event.dataTransfer.files.length > 0) onFilesDropped(event.dataTransfer.files)
    },
  }

  return { isDragging, dropHandlers }
}
