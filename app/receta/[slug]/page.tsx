import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import RecipeView from '@/components/recipe/RecipeView'
import { getRecipeBySlug, getRelatedRecipes } from '@/lib/recipes'

// Página estática que se regenera como máximo cada 60 s (o al editar la receta).
// Las recetas se generan la primera vez que alguien las visita.
export const revalidate = 60

export async function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const recipe = await getRecipeBySlug(slug)
  if (!recipe) return { title: 'Receta no encontrada — TuChefSoy' }
  const title = `${recipe.title} — TuChefSoy`
  const description = recipe.description ?? `Receta de ${recipe.category} en TuChefSoy`
  return {
    title, description,
    alternates: { canonical: `https://tuchefsoy.com/receta/${slug}` },
    openGraph: { title, description, type: 'article', siteName: 'TuChefSoy', ...(recipe.image_url && { images: [{ url: recipe.image_url, width: 1200, height: 630, alt: recipe.title }] }) },
    twitter: { card: 'summary_large_image', title, description, ...(recipe.image_url && { images: [recipe.image_url] }) },
  }
}

export default async function RecipeSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const recipe = await getRecipeBySlug(slug)
  if (!recipe) notFound()

  const related = await getRelatedRecipes(recipe.category, String(recipe.id))
  return <RecipeView recipe={recipe} related={related} />
}
