import { NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { createClient } from '@/lib/supabase-server'
import { RECIPES_TAG } from '@/lib/recipes'

// Vacía la caché de recetas después de crear, editar o borrar una, para que el
// cambio se vea de inmediato y no hasta 60 s después. Solo usuarios con sesión.
export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ ok: false }, { status: 401 })

  revalidateTag(RECIPES_TAG, { expire: 0 })
  return NextResponse.json({ ok: true })
}
