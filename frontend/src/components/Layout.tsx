import { Outlet, NavLink } from 'react-router-dom'
import { Home, BookOpen, CalendarDays } from 'lucide-react'

export default function Layout() {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center gap-1 px-4 py-2 text-xs font-medium rounded-xl transition-all ${
      isActive
        ? 'text-brand-600 bg-brand-50'
        : 'text-gray-500 hover:text-brand-500'
    }`

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b border-orange-100 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center gap-2">
          <span className="text-2xl">🍳</span>
          <h1 className="text-lg font-bold text-brand-700">Kitchen Daily</h1>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6">
        <Outlet />
      </main>

      <nav className="sticky bottom-0 z-10 bg-white/90 backdrop-blur border-t border-orange-100">
        <div className="max-w-5xl mx-auto flex justify-around py-2">
          <NavLink to="/" end className={linkClass}>
            <Home size={20} />
            Home
          </NavLink>
          <NavLink to="/plan" className={linkClass}>
            <CalendarDays size={20} />
            Plan
          </NavLink>
          <NavLink to="/recipes" className={linkClass}>
            <BookOpen size={20} />
            Recipes
          </NavLink>
        </div>
      </nav>
    </div>
  )
}
