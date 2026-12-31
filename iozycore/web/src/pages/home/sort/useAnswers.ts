import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { dismissIdea, fetchCloseWorks, takeIdeaBack } from '@/common/api/home'
import { addToWishlist, removeFromWishlist } from '@/common/api/wishlist'
import { undoAcquired } from '@/common/hooks/useJeLAi'
import { registerWork, wishOf } from '@/common/hooks/useRegister'
import { invaliderApresEnvie, invaliderApresPossession } from '@/common/lib/invalidations'
import { identifiantsSource } from '@/common/lib/sourceDetails'
import { cardOf, type Answer, type Answered, type Card } from './deck'

type Undo = () => Promise<unknown>

/**
 * The answers given to the cards. The card leaves at once and the answer is
 * written behind it, one at a time and in order: leaving the page in the middle
 * keeps everything already answered. A refused answer brings its card back.
 */
export function useAnswers(onBack: (card: Card) => void) {
  const queryClient = useQueryClient()
  const [answers, setAnswers] = useState<Answered[]>([])
  const [found, setFound] = useState<Card[]>([])
  const [error, setError] = useState<string | null>(null)
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const saved = useRef(new Map<string, Promise<Undo>>())
  const written = useRef(false)

  const refresh = useCallback(() => {
    if (!written.current) return
    written.current = false
    invaliderApresPossession(queryClient)
    invaliderApresEnvie(queryClient)
  }, [queryClient])
  // Read again once, on the way out: after each card it would load the whole collection every second.
  useEffect(() => () => void queue.current.then(refresh), [refresh])

  async function save({ card, answer }: Answered): Promise<Undo> {
    if (answer === 'no') {
      await dismissIdea(card.title)
      return () => takeIdeaBack(card.title)
    }
    if (answer === 'want') {
      const wish = await addToWishlist(wishOf(card))
      return () => removeFromWishlist(wish.id)
    }
    // A series starts at its first volume; the others are asked once, at the end.
    const acquired = await registerWork(card, 1, queryClient)
    return async () => {
      if (acquired.length === 0) throw new Error('ses exemplaires n’ont pas pu être relus')
      await undoAcquired(acquired)
    }
  }

  function answer(card: Card, given: Answer) {
    setError(null)
    setAnswers((all) => [...all, { card, answer: given }])
    written.current = true
    const job = queue.current.then(() => save({ card, answer: given }))
    saved.current.set(card.key, job)
    queue.current = job.catch((failure: Error) => {
      // Taken back meanwhile: nothing was written, nothing to say.
      if (saved.current.get(card.key) !== job) return
      saved.current.delete(card.key)
      setAnswers((all) => all.filter((a) => a.card.key !== card.key))
      setError(`${card.title} n’a pas été enregistré : ${failure.message}`)
      onBack(card)
    })
    if (given !== 'no' && card.id !== null) {
      // Without them the deck still knows its own links.
      fetchCloseWorks({ entityTypeId: card.type.id, title: card.title, sourceIds: identifiantsSource(card.attributes) })
        .then((close) =>
          setFound((all) => [...all, ...close.filter((work) => work.imageUrl).map((work) => cardOf({ title: work.title, type: card.type, cover: work.imageUrl, attributes: work.attributes }, [card.id!]))]),
        )
        .catch(() => {})
    }
  }

  function takeBack(card: Card) {
    const given = answers.find((a) => a.card.key === card.key)
    const job = saved.current.get(card.key)
    if (!given || !job) return
    setError(null)
    setAnswers((all) => all.filter((a) => a !== given))
    saved.current.delete(card.key)
    onBack(card)
    queue.current = queue.current.then(async () => {
      // Refused meanwhile: nothing was written, and the refusal was said.
      const undo = await job.catch(() => null)
      try {
        await undo?.()
      } catch (failure) {
        setError(`${card.title} n’a pas été retiré : ${(failure as Error).message}`)
      }
    })
  }

  return { answers, found, error, answer, takeBack, settled: () => queue.current, refresh }
}
