// Pide al servidor vaciar la caché de recetas (ver app/api/revalidate/route.ts).
// Llamar después de crear, editar o borrar una receta.
export async function revalidateRecipes() {
  try {
    await fetch('/api/revalidate', { method: 'POST' })
  } catch {
    // Si falla, la caché se renueva sola en 60 s
  }
}
