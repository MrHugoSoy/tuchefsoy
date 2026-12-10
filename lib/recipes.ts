import { unstable_cache } from 'next/cache'
import { createClient } from '@supabase/supabase-js'
import type { Recipe } from '@/types'

// Solo las columnas que muestra RecipeCard. Pedir `*` trae ingredientes y pasos
// de cada receta, ~4 veces más datos de los que el feed usa.
export const RECIPE_CARD_SELECT =
  'id, slug, title, description, image_url, youtube_url, prep_time, cook_time, difficulty, category, likes_count, views_count, author_id, created_at, author:profiles(id, username, full_name, avatar_url)'

const RELATED_SELECT =
  'id, slug, title, image_url, youtube_url, prep_time, cook_time, difficulty, category, likes_count, author:profiles(username, full_name, avatar_url)'

const RECIPE_DETAIL_SELECT = '*, author:profiles(id, username, full_name, avatar_url)'

export const FEED_PAGE_SIZE = 30

// Etiqueta de caché de todo el contenido público de recetas.
// Se invalida desde /api/revalidate al crear, editar o borrar una receta.
export const RECIPES_TAG = 'recipes'
const REVALIDATE_SECONDS = 60

const SORTS: Record<string, { column: string; ascending: boolean }> = {
  recientes: { column: 'created_at', ascending: false },
  likes: { column: 'likes_count', ascending: false },
  vistas: { column: 'views_count', ascending: false },
}

// Cliente sin cookies para datos públicos: lo que devuelve es igual para todos
// los visitantes, así que se puede cachear.
export function publicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
  )
}

const cacheOptions = { revalidate: REVALIDATE_SECONDS, tags: [RECIPES_TAG] }

export const getFeedRecipes = unstable_cache(
  async (category: string, q: string, sort: string, offset: number): Promise<Recipe[]> => {
    const { column, ascending } = SORTS[sort] ?? SORTS.recientes
    let query = publicClient()
      .from('recipes')
      .select(RECIPE_CARD_SELECT)
      .order(column, { ascending })
      .range(offset, offset + FEED_PAGE_SIZE - 1)

    if (category !== 'Todo') query = query.eq('category', category)
    if (q) query = query.ilike('title', `%${q}%`)

    const { data, error } = await query
    if (error) throw new Error(error.message)
    return (data ?? []) as unknown as Recipe[]
  },
  ['feed-recipes'],
  cacheOptions
)

export const getCategoryRecipes = unstable_cache(
  async (category: string): Promise<Recipe[]> => {
    const { data, error } = await publicClient()
      .from('recipes')
      .select(RECIPE_CARD_SELECT)
      .eq('category', category)
      .order('likes_count', { ascending: false })
      .limit(60)
    if (error) throw new Error(error.message)
    return (data ?? []) as unknown as Recipe[]
  },
  ['category-recipes'],
  cacheOptions
)

export const getRecipeBySlug = unstable_cache(
  async (slug: string): Promise<Recipe | null> => {
    const { data } = await publicClient()
      .from('recipes')
      .select(RECIPE_DETAIL_SELECT)
      .eq('slug', slug)
      .maybeSingle()
    return (data as unknown as Recipe | null) ?? null
  },
  ['recipe-by-slug'],
  cacheOptions
)

export const getRecipeById = unstable_cache(
  async (id: string): Promise<Recipe | null> => {
    const { data } = await publicClient()
      .from('recipes')
      .select(RECIPE_DETAIL_SELECT)
      .eq('id', id)
      .maybeSingle()
    return (data as unknown as Recipe | null) ?? null
  },
  ['recipe-by-id'],
  cacheOptions
)

export const getRelatedRecipes = unstable_cache(
  async (category: string, excludeId: string): Promise<Recipe[]> => {
    const { data } = await publicClient()
      .from('recipes')
      .select(RELATED_SELECT)
      .eq('category', category)
      .neq('id', excludeId)
      .order('likes_count', { ascending: false })
      .limit(4)
    return (data ?? []) as unknown as Recipe[]
  },
  ['related-recipes'],
  cacheOptions
)
