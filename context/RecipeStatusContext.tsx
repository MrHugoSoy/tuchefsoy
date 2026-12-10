'use client'

import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'

// Carga en grupo si el usuario dio like o guardó cada receta de una lista.
// Antes cada tarjeta hacía sus 2 consultas: 60 por cada 30 recetas.
// Ahora son 2 consultas por grupo de recetas.

interface RecipeStatusValue {
  ready: (recipeId: string) => boolean
  isLiked: (recipeId: string) => boolean
  isSaved: (recipeId: string) => boolean
}

const RecipeStatusContext = createContext<RecipeStatusValue | null>(null)

export function RecipeStatusProvider({ recipeIds, children }: { recipeIds: string[]; children: React.ReactNode }) {
  const { user } = useAuth()
  const [liked, setLiked] = useState<Set<string>>(() => new Set())
  const [saved, setSaved] = useState<Set<string>>(() => new Set())
  const [loaded, setLoaded] = useState<Set<string>>(() => new Set())
  const requested = useRef<Set<string>>(new Set())
  const userId = user?.id ?? null

  // Si cambia el usuario (login / logout), se vuelve a empezar
  useEffect(() => {
    requested.current = new Set()
    setLiked(new Set())
    setSaved(new Set())
    setLoaded(new Set())
  }, [userId])

  const idsKey = recipeIds.join(',')

  useEffect(() => {
    if (!userId) return
    const pending = recipeIds.filter((id) => !requested.current.has(id))
    if (pending.length === 0) return
    pending.forEach((id) => requested.current.add(id))

    const supabase = createClient()
    let cancelled = false

    Promise.all([
      supabase.from('recipe_likes').select('recipe_id').eq('user_id', userId).in('recipe_id', pending),
      supabase.from('recipe_favorites').select('recipe_id').eq('user_id', userId).in('recipe_id', pending),
    ]).then(([likes, favs]) => {
      if (cancelled) return
      if (likes.data?.length) {
        setLiked((prev) => new Set([...prev, ...likes.data.map((r) => String(r.recipe_id))]))
      }
      if (favs.data?.length) {
        setSaved((prev) => new Set([...prev, ...favs.data.map((r) => String(r.recipe_id))]))
      }
      setLoaded((prev) => new Set([...prev, ...pending]))
    })

    return () => {
      cancelled = true
      // Si se cancela antes de responder, que se pueda volver a pedir
      pending.forEach((id) => requested.current.delete(id))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, idsKey])

  const value = useMemo<RecipeStatusValue>(
    () => ({
      ready: (id) => loaded.has(id),
      isLiked: (id) => liked.has(id),
      isSaved: (id) => saved.has(id),
    }),
    [liked, saved, loaded]
  )

  return <RecipeStatusContext.Provider value={value}>{children}</RecipeStatusContext.Provider>
}

// null cuando el componente no está dentro de un RecipeStatusProvider
export function useRecipeStatus() {
  return useContext(RecipeStatusContext)
}
