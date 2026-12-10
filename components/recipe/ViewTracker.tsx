'use client'

import { useEffect, useRef } from 'react'

// Suma una vista desde el navegador. Antes se hacía al renderizar la página en el
// servidor, lo que obligaba a generarla de nuevo en cada visita (sin caché).
export default function ViewTracker({ recipeId }: { recipeId: string }) {
  const sent = useRef(false)

  useEffect(() => {
    if (sent.current) return
    sent.current = true
    fetch(`/api/recipes/${encodeURIComponent(recipeId)}/view`, { method: 'POST', keepalive: true }).catch(() => {})
  }, [recipeId])

  return null
}
