import { NextRequest, NextResponse } from 'next/server'
import { getFeedRecipes, FEED_PAGE_SIZE } from '@/lib/recipes'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category') || 'Todo'
  const q = (searchParams.get('q') || '').trim()
  const sort = searchParams.get('sort') || 'recientes'
  const offset = Math.max(0, parseInt(searchParams.get('offset') || '0', 10) || 0)

  try {
    const recipes = await getFeedRecipes(category, q, sort, offset)
    return NextResponse.json({ recipes, hasMore: recipes.length === FEED_PAGE_SIZE })
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 })
  }
}
