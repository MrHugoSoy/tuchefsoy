import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'

// Suma una vista a la receta. Mismo cálculo y mismos permisos que tenía la
// página antes de cachearse (leer el contador y guardar +1).
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: recipe } = await supabase.from('recipes').select('views_count').eq('id', id).maybeSingle()
  if (!recipe) return NextResponse.json({ ok: false }, { status: 404 })

  await supabase.from('recipes').update({ views_count: (recipe.views_count ?? 0) + 1 }).eq('id', id)
  return NextResponse.json({ ok: true })
}
