import { notFound, permanentRedirect } from 'next/navigation'
import type { Metadata } from 'next'
import RecipeView from '@/components/recipe/RecipeView'
import { getRecipeById, getRelatedRecipes } from '@/lib/recipes'

// Ruta antigua por id. Si la receta tiene slug, redirige a /receta/[slug];
// si no, muestra la misma vista. Estática, se regenera como máximo cada 60 s.
export const revalidate = 60

export async function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const recipe = await getRecipeById(id)
  if (!recipe) return { title: 'Receta no encontrada — TuChefSoy' }
  const title = `${recipe.title} — TuChefSoy`
  const description = recipe.description ?? `Receta de ${recipe.category} en TuChefSoy`
  return {
    title, description,
    alternates: { canonical: recipe.slug ? `https://tuchefsoy.com/receta/${recipe.slug}` : `https://tuchefsoy.com/recipe/${id}` },
    openGraph: { title, description, type: 'article', siteName: 'TuChefSoy', ...(recipe.image_url && { images: [{ url: recipe.image_url, width: 1200, height: 630, alt: recipe.title }] }) },
    twitter: { card: 'summary_large_image', title, description, ...(recipe.image_url && { images: [recipe.image_url] }) },
  }
}

export default async function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const recipe = await getRecipeById(id)
  if (!recipe) notFound()
  if (recipe.slug) permanentRedirect(`/receta/${recipe.slug}`)

  const related = await getRelatedRecipes(recipe.category, String(recipe.id))
  return <RecipeView recipe={recipe} related={related} />
}
