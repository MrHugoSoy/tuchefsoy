'use client'

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { RecipeStatusProvider } from '@/context/RecipeStatusContext'
import RecipeCard from '@/components/recipe/RecipeCard'
import RecipeCardSkeleton from '@/components/recipe/RecipeCardSkeleton'
import InFeedAd from '@/components/ads/InFeedAd'
import type { Recipe } from '@/types'

interface RecipeFeedProps {
  initialRecipes: Recipe[]
  category: string
  q: string
  sort: string
}

const PAGE_SIZE = 30

export default function RecipeFeed({ initialRecipes, category, q, sort }: RecipeFeedProps) {
  const [recipes, setRecipes] = useState<Recipe[]>(initialRecipes)
  const [offset, setOffset] = useState(initialRecipes.length)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(initialRecipes.length < PAGE_SIZE)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const loadMore = useCallback(async () => {
    if (loading || done) return
    setLoading(true)

    try {
      const params = new URLSearchParams({ category, q, sort, offset: String(offset) })
      const res = await fetch(`/api/recipes?${params}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setRecipes((prev) => [...prev, ...data.recipes])
      setOffset((prev) => prev + data.recipes.length)
      if (!data.hasMore) setDone(true)
    } catch {
      // silently fail — user puede volver a hacer scroll
    } finally {
      setLoading(false)
    }
  }, [loading, done, category, q, sort, offset])

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return

    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) loadMore() },
      { rootMargin: '300px' }
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [loadMore])

  const recipeIds = useMemo(() => recipes.map((r) => String(r.id)), [recipes])

  return (
    <RecipeStatusProvider recipeIds={recipeIds}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {recipes.flatMap((recipe, index) => {
          const card = <RecipeCard key={recipe.id} recipe={recipe} priority={index < 4} />
          if ((index + 1) % 8 === 0) {
            return [card, <InFeedAd key={`ad-${index}`} />]
          }
          return [card]
        })}
        {loading && Array.from({ length: 4 }).map((_, i) => (
          <RecipeCardSkeleton key={`sk-${i}`} />
        ))}
      </div>

      {!done && <div ref={sentinelRef} className="h-4 mt-5" />}

      {done && recipes.length > 0 && (
        <p className="text-center text-sm text-muted mt-10 pb-4">
          Ya viste todas las recetas ✓
        </p>
      )}
    </RecipeStatusProvider>
  )
}
