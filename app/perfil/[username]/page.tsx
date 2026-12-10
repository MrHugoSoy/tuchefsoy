import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
import { RECIPE_CARD_SELECT } from '@/lib/recipes'
import RecipeCard from '@/components/recipe/RecipeCard'
import { RecipeStatusProvider } from '@/context/RecipeStatusContext'
import EditProfileButton from '@/components/profile/EditProfileButton'
import FollowButton from '@/components/profile/FollowButton'
import type { Recipe, Profile } from '@/types'
import type { Metadata } from 'next'

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params
  const supabase = await createClient()
  const { data: profile } = await supabase
    .from('profiles')
    .select('username, full_name, bio, avatar_url')
    .eq('username', decodeURIComponent(username))
    .single()

  if (!profile) return { title: 'Perfil no encontrado' }

  const displayName = profile.full_name ?? profile.username
  const title = `${displayName} (@${profile.username})`
  const description = profile.bio ?? `Descubre las recetas de ${displayName} en TuChefSoy.`

  return {
    title,
    description,
    openGraph: {
      title: `${title} — TuChefSoy`,
      description,
      ...(profile.avatar_url && { images: [{ url: profile.avatar_url, width: 400, height: 400, alt: displayName }] }),
    },
    twitter: {
      card: 'summary',
      title: `${title} — TuChefSoy`,
      description,
      ...(profile.avatar_url && { images: [profile.avatar_url] }),
    },
  }
}

function memberSince(date: string) {
  const d = new Date(date)
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
  return `${months[d.getMonth()]} ${d.getFullYear()}`
}

export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>
  searchParams: Promise<{ tab?: string }>
}) {
  const { username } = await params
  const { tab } = await searchParams
  const activeTab = tab === 'favoritos' ? 'favoritos' : 'recetas'
  const decodedUsername = decodeURIComponent(username)
  const supabase = await createClient()

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('username', decodedUsername)
    .single()

  if (error || !profile) notFound()

  const p = profile as Profile

  // Consultas independientes en paralelo en lugar de una tras otra
  const [{ data: { user } }, { data: recipesData }, { count: followersCount }, { count: followingCount }] =
    await Promise.all([
      supabase.auth.getUser(),
      supabase
        .from('recipes')
        .select(RECIPE_CARD_SELECT)
        .eq('author_id', p.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('user_follows')
        .select('id', { count: 'exact', head: true })
        .eq('following_id', p.id),
      supabase
        .from('user_follows')
        .select('id', { count: 'exact', head: true })
        .eq('follower_id', p.id),
    ])

  const isOwn = user?.id === p.id
  const recipes: Recipe[] = (recipesData as unknown as Recipe[] | null) ?? []

  // Favoritos (solo en el perfil propio) y si el usuario actual sigue este perfil
  const [favorites, initialFollowing] = await Promise.all([
    isOwn
      ? supabase
          .from('recipe_favorites')
          .select(`recipe:recipes(${RECIPE_CARD_SELECT})`)
          .eq('user_id', p.id)
          .order('created_at', { ascending: false })
          .then(({ data }) => ((data?.map((f) => f.recipe) ?? []) as unknown as Recipe[]))
      : Promise.resolve([] as Recipe[]),
    user && !isOwn
      ? supabase
          .from('user_follows')
          .select('id')
          .eq('follower_id', user.id)
          .eq('following_id', p.id)
          .maybeSingle()
          .then(({ data }) => !!data)
      : Promise.resolve(false),
  ])

  const totalLikes = recipes.reduce((sum, r) => sum + r.likes_count, 0)
  const totalRecipes = recipes.length
  const displayList = activeTab === 'favoritos' ? favorites : recipes

  return (
    <div className="max-w-[1400px] mx-auto px-4 py-10">

      {/* Profile header */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 mb-10 pb-10 border-b border-border">

        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden bg-[#f7f7f7] border-2 border-border shrink-0">
          {p.avatar_url ? (
            <Image src={p.avatar_url} alt={p.username} width={112} height={112} className="object-cover w-full h-full" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-3xl font-semibold text-brand bg-[#fff5ee]">
              {p.username[0].toUpperCase()}
            </div>
          )}
        </div>

        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-2">
            <h1 className="text-2xl font-semibold text-[#111]">{p.full_name ?? p.username}</h1>
            {isOwn
              ? <EditProfileButton profile={p} />
              : <FollowButton targetUserId={p.id} initialFollowing={initialFollowing} followerUsername={user?.user_metadata?.user_name as string ?? undefined} />
            }
          </div>

          <p className="text-sm text-muted mb-4">@{p.username}</p>

          {p.bio && (
            <p className="text-sm text-[#555] leading-relaxed mb-4 max-w-lg">{p.bio}</p>
          )}

          {/* Stats */}
          <div className="flex items-center justify-center sm:justify-start gap-6 flex-wrap">
            <div className="text-center">
              <span className="block text-lg font-semibold text-[#111]">{totalRecipes}</span>
              <span className="text-xs text-muted">{totalRecipes === 1 ? 'Receta' : 'Recetas'}</span>
            </div>
            <div className="w-px h-8 bg-border" />
            <div className="text-center">
              <span className="block text-lg font-semibold text-[#111]">{followersCount ?? 0}</span>
              <span className="text-xs text-muted">Seguidores</span>
            </div>
            <div className="w-px h-8 bg-border" />
            <div className="text-center">
              <span className="block text-lg font-semibold text-[#111]">{followingCount ?? 0}</span>
              <span className="text-xs text-muted">Siguiendo</span>
            </div>
            <div className="w-px h-8 bg-border" />
            <div className="text-center">
              <span className="block text-lg font-semibold text-[#111]">{totalLikes}</span>
              <span className="text-xs text-muted">{totalLikes === 1 ? 'Like' : 'Likes'}</span>
            </div>
            <div className="w-px h-8 bg-border" />
            <div className="text-center">
              <span className="block text-sm font-semibold text-[#111]">
                {memberSince(p.created_at)}
              </span>
              <span className="text-xs text-muted">Miembro desde</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 mb-8 border-b border-border">
        <Link
          href={`/perfil/${p.username}`}
          className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors -mb-px ${
            activeTab === 'recetas'
              ? 'border-brand text-brand'
              : 'border-transparent text-muted hover:text-[#111]'
          }`}
        >
          Recetas
          <span className="ml-2 text-xs bg-[#f0f0f0] px-1.5 py-0.5 rounded-full">{totalRecipes}</span>
        </Link>
        {isOwn && (
          <Link
            href={`/perfil/${p.username}?tab=favoritos`}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors -mb-px ${
              activeTab === 'favoritos'
                ? 'border-brand text-brand'
                : 'border-transparent text-muted hover:text-[#111]'
            }`}
          >
            Guardados
            <span className="ml-2 text-xs bg-[#f0f0f0] px-1.5 py-0.5 rounded-full">{favorites.length}</span>
          </Link>
        )}

        <div className="ml-auto">
          {isOwn && (
            <Link
              href="/create"
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-brand hover:bg-brand-hover rounded-full transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Nueva receta
            </Link>
          )}
        </div>
      </div>

      {/* Content */}
      {displayList.length > 0 ? (
        <RecipeStatusProvider recipeIds={displayList.map((r) => String(r.id))}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {displayList.map((recipe, index) => (
              <RecipeCard key={recipe.id} recipe={recipe} priority={index < 4} />
            ))}
          </div>
        </RecipeStatusProvider>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-full bg-[#fff5ee] flex items-center justify-center mb-4">
            {activeTab === 'favoritos' ? (
              <svg className="w-8 h-8 text-brand" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
            ) : (
              <svg className="w-8 h-8 text-brand" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            )}
          </div>
          <h3 className="text-lg font-semibold mb-1">
            {activeTab === 'favoritos' ? 'Sin recetas guardadas' : isOwn ? 'Aún no tienes recetas' : 'Sin recetas aún'}
          </h3>
          <p className="text-sm text-muted mb-4">
            {activeTab === 'favoritos'
              ? 'Guarda recetas que te gusten para verlas aquí.'
              : isOwn ? 'Comparte tu primera receta con la comunidad.' : 'Este usuario aún no ha compartido recetas.'}
          </p>
          {isOwn && activeTab === 'recetas' && (
            <Link href="/create" className="px-6 py-2.5 text-sm font-medium text-white bg-brand hover:bg-brand-hover rounded-full transition-colors">
              Subir mi primera receta
            </Link>
          )}
        </div>
      )}
    </div>
  )
}