import { useEffect, useState } from 'react'
import type { RefObject } from 'react'

const PAGE_ROTATE_MS = 6000

/**
 * 列表超出可视高度时按行分页并自动轮播，避免大屏出现滚动条。
 * 行高从隐藏的探针行实测（尺寸随视口缩放，不能写死像素），容器高度用 ResizeObserver 跟随。
 */
export function usePagedRows<T>(
  rows: T[],
  containerRef: RefObject<HTMLElement>,
  probeRef: RefObject<HTMLElement>
) {
  const [rowsPerPage, setRowsPerPage] = useState(1)
  const [page, setPage] = useState(0)

  useEffect(() => {
    const container = containerRef.current
    const probe = probeRef.current
    if (!container || !probe) return

    const measure = () => {
      const rowHeight = probe.offsetHeight
      if (rowHeight <= 0) return
      const gap = Number.parseFloat(window.getComputedStyle(container).rowGap || '0') || 0
      const available = container.clientHeight
      if (available <= 0) return
      setRowsPerPage(Math.max(1, Math.floor((available + gap) / (rowHeight + gap))))
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    observer.observe(probe)
    return () => observer.disconnect()
  }, [containerRef, probeRef])

  const pageCount = Math.max(1, Math.ceil(rows.length / rowsPerPage))

  useEffect(() => {
    setPage(0)
  }, [rows.length, rowsPerPage])

  useEffect(() => {
    if (pageCount <= 1) return
    const timer = window.setInterval(() => {
      setPage((current) => (current + 1) % pageCount)
    }, PAGE_ROTATE_MS)
    return () => window.clearInterval(timer)
  }, [pageCount])

  const start = page * rowsPerPage
  return {
    visibleRows: rows.slice(start, start + rowsPerPage),
    page,
    pageCount
  }
}
