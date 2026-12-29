import { useCallback, useState } from 'react'

/**
 * Works in a row (see DS v1.1 section 50) - chains those that wait for a rank
 * or a rating one by one in the bar of the board, instead of
 * making the user choose each cover by hand. Shared by the ratings of
 * Collection and a custom Tier List: only the mutation differs, the
 * queue mechanics are identical.
 * <p>
 * The queue is a SNAPSHOT taken at the start, never the live list:
 * each ranking invalidates the board query, so `unranked` shrinks
 * under our feet - relying on it would skip every other item. The index
 * advances alone, the queue no longer moves until the exit.
 */
export function useQuickRank<T extends { entityId: string }>() {
  // The queue and the position in it, in one state: the screen reads the
  // snapshot as it is, never a ref during a render.
  const [run, setRun] = useState<{ queue: T[]; index: number } | null>(null)

  const start = useCallback((unranked: T[]) => {
    if (unranked.length === 0) return
    setRun({ queue: [...unranked], index: 0 })
  }, [])

  const stop = useCallback(() => setRun(null), [])

  /** Moves to the next item, and exits by itself at the end of the queue -
   * "done" and "abandoned" look alike on purpose from the point of view
   * of the caller: in both cases there is nothing left to show. */
  const next = useCallback(() => {
    setRun((current) => {
      if (current === null) return null
      const following = current.index + 1
      return following >= current.queue.length ? null : { queue: current.queue, index: following }
    })
  }, [])

  /** A work was just ranked: the next one if it was the one asked, else it only leaves the queue. */
  const ranked = useCallback((entityId: string) => {
    setRun((current) => {
      const at = current?.queue.findIndex((entry) => entry.entityId === entityId) ?? -1
      if (current === null || at < current.index) return current
      if (at === current.index) return at + 1 >= current.queue.length ? null : { queue: current.queue, index: at + 1 }
      return { queue: current.queue.filter((entry) => entry.entityId !== entityId), index: current.index }
    })
  }, [])

  const isActive = run !== null
  const current = run ? (run.queue[run.index] ?? null) : null

  return {
    isActive,
    current,
    // 1-indexed: it is a counter shown to the user ("3 / 12"), not an index.
    progress: run ? { current: run.index + 1, total: run.queue.length } : null,
    start,
    stop,
    next,
    ranked,
  }
}
