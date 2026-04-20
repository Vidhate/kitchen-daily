import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { recipesApi } from '../../api/client'
import { Recipe } from '../../types'
import { Search, Sparkles, Clock, X, Loader2, Trash2, Star, UtensilsCrossed } from 'lucide-react'

const DIFFICULTY_COLOR = { EASY: 'text-green-600 bg-green-50', MEDIUM: 'text-yellow-600 bg-yellow-50', HARD: 'text-red-600 bg-red-50' }

function RecipeCard({ recipe, onDelete }: { recipe: Recipe; onDelete: (id: string) => void }) {
  const queryClient = useQueryClient()
  const [showDetail, setShowDetail] = useState(false)

  const favMutation = useMutation({
    mutationFn: () => recipesApi.feedback(recipe.id, { isFavorited: true }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recipes'] }),
  })

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        onClick={() => setShowDetail(true)}
      >
        <div className="p-4">
          <div className="flex items-start justify-between gap-2 mb-2">
            <h3 className="font-semibold text-gray-900 text-sm leading-tight flex-1">{recipe.name}</h3>
            {recipe.isEatingOut && <span className="text-lg">🍽️</span>}
            {recipe.sourceType === 'AI_GENERATED' && !recipe.isEatingOut && (
              <Sparkles size={14} className="text-purple-400 flex-shrink-0 mt-0.5" />
            )}
          </div>
          {recipe.cuisineType && <p className="text-xs text-brand-600 font-medium mb-2">{recipe.cuisineType}</p>}
          {recipe.description && <p className="text-xs text-gray-500 leading-relaxed line-clamp-2 mb-3">{recipe.description}</p>}
          <div className="flex flex-wrap gap-2 text-xs text-gray-500">
            {recipe.totalTimeMinutes != null && <span className="flex items-center gap-1"><Clock size={11} />{recipe.totalTimeMinutes}m</span>}
            {recipe.difficulty && (
              <span className={`px-2 py-0.5 rounded-full font-medium text-xs ${DIFFICULTY_COLOR[recipe.difficulty]}`}>
                {recipe.difficulty.toLowerCase()}
              </span>
            )}
          </div>
          {recipe.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {recipe.tags.slice(0, 3).map(t => (
                <span key={t} className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{t}</span>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* Detail modal */}
      <AnimatePresence>
        {showDetail && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4"
            onClick={() => setShowDetail(false)}
          >
            <motion.div
              initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-lg max-h-[80vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-gray-900">{recipe.name}</h2>
                    {recipe.cuisineType && <p className="text-sm text-brand-600 font-medium">{recipe.cuisineType}</p>}
                  </div>
                  <button onClick={() => setShowDetail(false)} className="p-1 hover:bg-gray-100 rounded-lg">
                    <X size={20} />
                  </button>
                </div>

                {recipe.description && <p className="text-sm text-gray-600 leading-relaxed">{recipe.description}</p>}

                <div className="flex gap-3 text-sm">
                  {recipe.totalTimeMinutes != null && <span className="flex items-center gap-1 text-gray-500"><Clock size={14} />{recipe.totalTimeMinutes} min</span>}
                  {recipe.servings && <span className="text-gray-500">👤 {recipe.servings} servings</span>}
                  {recipe.difficulty && <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${DIFFICULTY_COLOR[recipe.difficulty]}`}>{recipe.difficulty}</span>}
                </div>

                {recipe.ingredients.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2 text-sm">Ingredients</h3>
                    <ul className="space-y-1">
                      {recipe.ingredients.map(ing => (
                        <li key={ing.id} className="flex items-center gap-2 text-sm text-gray-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-400 flex-shrink-0" />
                          <span>
                            {ing.quantity && ing.unit ? `${ing.quantity} ${ing.unit} ` : ''}
                            {ing.name}
                            {ing.notes && <span className="text-gray-400"> ({ing.notes})</span>}
                            {ing.isOptional && <span className="text-gray-400 text-xs"> optional</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {recipe.instructions && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2 text-sm">Instructions</h3>
                    <div className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">{recipe.instructions}</div>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => { favMutation.mutate(); setShowDetail(false) }}
                    className="flex-1 py-2.5 border border-brand-200 text-brand-600 font-semibold rounded-xl hover:bg-brand-50 transition flex items-center justify-center gap-2"
                  >
                    <Star size={16} /> Favourite
                  </button>
                  <button
                    onClick={() => { onDelete(recipe.id); setShowDetail(false) }}
                    className="py-2.5 px-4 border border-red-200 text-red-500 font-semibold rounded-xl hover:bg-red-50 transition"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

function GenerateModal({ onClose }: { onClose: () => void }) {
  const [dishName, setDishName] = useState('')
  const queryClient = useQueryClient()

  const { mutate, isPending, isSuccess, data: generated } = useMutation({
    mutationFn: () => recipesApi.generate(dishName),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recipes'] }),
  })

  if (isSuccess && generated) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-purple-500" />
          <h3 className="font-bold text-gray-900">Recipe generated!</h3>
        </div>
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
          <h4 className="font-semibold text-gray-900">{generated.name}</h4>
          <p className="text-sm text-gray-600 mt-1">{generated.description}</p>
          <div className="flex gap-3 mt-2 text-xs text-gray-500">
            {generated.totalTimeMinutes && <span>⏱ {generated.totalTimeMinutes}min</span>}
            {generated.difficulty && <span>👨‍🍳 {generated.difficulty.toLowerCase()}</span>}
            <span>🥘 {generated.ingredients?.length ?? 0} ingredients</span>
          </div>
        </div>
        <button onClick={onClose} className="w-full py-2.5 bg-brand-500 text-white font-semibold rounded-xl hover:bg-brand-600 transition">
          Done
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-bold text-gray-900 text-lg">Generate with AI ✨</h3>
        <p className="text-sm text-gray-500 mt-1">Type a dish name and we'll build a full recipe</p>
      </div>
      <input
        type="text"
        value={dishName}
        onChange={e => setDishName(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && !isPending && dishName.trim() && mutate()}
        placeholder="e.g. Mushroom Biryani"
        autoFocus
        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-300 outline-none text-sm transition"
      />
      <div className="flex gap-2">
        <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 text-gray-600 font-semibold rounded-xl hover:bg-gray-50 transition">Cancel</button>
        <button
          onClick={() => mutate()}
          disabled={!dishName.trim() || isPending}
          className="flex-1 py-2.5 bg-brand-500 text-white font-semibold rounded-xl hover:bg-brand-600 disabled:opacity-40 transition flex items-center justify-center gap-2"
        >
          {isPending ? <><Loader2 size={16} className="animate-spin" />Generating…</> : <>Generate</>}
        </button>
      </div>
    </div>
  )
}

export default function RecipesPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [showGenerate, setShowGenerate] = useState(false)

  const { data: recipes = [], isLoading } = useQuery<Recipe[]>({
    queryKey: ['recipes'],
    queryFn: () => recipesApi.list(),
  })

  const deleteMutation = useMutation({
    mutationFn: recipesApi.delete,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recipes'] }),
  })

  const filtered = recipes.filter(r =>
    !r.isEatingOut && r.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Recipes</h2>
          <p className="text-sm text-gray-500">{recipes.filter(r => !r.isEatingOut).length} in your kitchen</p>
        </div>
        <button
          onClick={() => setShowGenerate(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-brand-500 text-white font-semibold rounded-xl hover:bg-brand-600 transition text-sm"
        >
          <Sparkles size={16} /> Generate
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search recipes…"
          className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-300 outline-none text-sm transition"
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="animate-spin text-brand-400" size={32} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <UtensilsCrossed size={48} className="mx-auto mb-3 text-gray-200" />
          <p className="font-medium">No recipes yet</p>
          <p className="text-sm mt-1">Generate one with AI or add your favourites</p>
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <AnimatePresence>
            {filtered.map(recipe => (
              <RecipeCard key={recipe.id} recipe={recipe} onDelete={id => deleteMutation.mutate(id)} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Generate modal */}
      <AnimatePresence>
        {showGenerate && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4"
            onClick={() => setShowGenerate(false)}
          >
            <motion.div
              initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-md p-6"
              onClick={e => e.stopPropagation()}
            >
              <GenerateModal onClose={() => setShowGenerate(false)} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
