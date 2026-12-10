import { publicClient } from '@/lib/recipes'
import type { MetadataRoute } from 'next'

// Se genera como máximo una vez por hora en lugar de en cada petición
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = publicClient()

  // Get all recipes
  const { data: recipes } = await supabase
    .from('recipes')
    .select('slug, updated_at')
    .not('slug', 'is', null)
    .order('updated_at', { ascending: false })

  // Get all profiles
  const { data: profiles } = await supabase
    .from('profiles')
    .select('username, created_at')

  const baseUrl = 'https://tuchefsoy.com'

  const CATEGORIES = ['desayunos', 'comidas', 'cenas', 'postres', 'bebidas', 'vegano', 'sin-gluten', 'snacks']

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/chef-ia`,
      lastModified: new Date('2026-04-01'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    ...CATEGORIES.map((slug) => ({
      url: `${baseUrl}/categoria/${slug}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.8,
    })),
    {
      url: `${baseUrl}/privacidad`,
      lastModified: new Date('2026-04-01'),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terminos`,
      lastModified: new Date('2026-04-01'),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/contacto`,
      lastModified: new Date('2026-04-01'),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ]

  // Recipe pages
  const recipePages: MetadataRoute.Sitemap = (recipes ?? []).map((recipe) => ({
    url: `${baseUrl}/receta/${recipe.slug}`,
    lastModified: new Date(recipe.updated_at),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  // Profile pages
  const profilePages: MetadataRoute.Sitemap = (profiles ?? []).map((profile) => ({
    url: `${baseUrl}/perfil/${profile.username}`,
    lastModified: new Date(profile.created_at),
    changeFrequency: 'weekly' as const,
    priority: 0.5,
  }))

  return [...staticPages, ...recipePages, ...profilePages]
}
