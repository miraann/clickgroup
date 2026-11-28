import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Package, Home, Layers, Tag, Inbox, BookOpen, ShoppingBag, CreditCard } from 'lucide-react'
import SignOutButton from '../_components/SignOutButton'

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/admin/login')

  const { data: settings } = await supabase
    .from('site_settings')
    .select('logo_url')
    .eq('id', 1)
    .single()
  const logoUrl = settings?.logo_url || '/logo.jpg'

  return (
    <div className="flex min-h-screen bg-slate-50">

      {/* ── Sidebar ── */}
      <aside className="fixed inset-y-0 left-0 w-60 bg-white border-r border-slate-200 flex flex-col z-40">

        {/* Logo */}
        <div className="px-5 py-5 border-b border-slate-100">
          <Link href="/admin/products" className="flex items-center gap-2.5">
            <img
              src={logoUrl}
              alt="Miran Barzanji"
              className="w-8 h-8 rounded-full object-cover ring-2 ring-yellow-400/60"
            />
            <div className="flex flex-col leading-none">
              <span className="font-black text-base" style={{ color: '#1e3a8a' }}>
                Miran <span className="text-yellow-500">Barzanji</span>
              </span>
              <span className="text-[9px] font-semibold tracking-[0.2em] uppercase text-slate-400">
                Admin
              </span>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] px-3 mb-2">
            Content
          </p>
          <Link
            href="/admin/home"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-yellow-50 hover:text-yellow-700 transition-colors group"
          >
            <Home className="w-4 h-4 text-slate-400 group-hover:text-yellow-500 transition-colors" />
            Home
          </Link>
          <Link
            href="/admin/products"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-yellow-50 hover:text-yellow-700 transition-colors group"
          >
            <Package className="w-4 h-4 text-slate-400 group-hover:text-yellow-500 transition-colors" />
            Products
          </Link>
          <Link
            href="/admin/slides"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-yellow-50 hover:text-yellow-700 transition-colors group"
          >
            <Layers className="w-4 h-4 text-slate-400 group-hover:text-yellow-500 transition-colors" />
            Slides
          </Link>
          <Link
            href="/admin/business-types"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-yellow-50 hover:text-yellow-700 transition-colors group"
          >
            <Tag className="w-4 h-4 text-slate-400 group-hover:text-yellow-500 transition-colors" />
            Business Types
          </Link>

          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] px-3 mb-2 mt-4">
            CRM
          </p>
          <Link
            href="/admin/leads"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-yellow-50 hover:text-yellow-700 transition-colors group"
          >
            <Inbox className="w-4 h-4 text-slate-400 group-hover:text-yellow-500 transition-colors" />
            Leads
          </Link>

          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] px-3 mb-2 mt-4">
            Book Shop
          </p>
          <Link
            href="/admin/books"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-yellow-50 hover:text-yellow-700 transition-colors group"
          >
            <BookOpen className="w-4 h-4 text-slate-400 group-hover:text-yellow-500 transition-colors" />
            Books
          </Link>
          <Link
            href="/admin/book-orders"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-yellow-50 hover:text-yellow-700 transition-colors group"
          >
            <ShoppingBag className="w-4 h-4 text-slate-400 group-hover:text-yellow-500 transition-colors" />
            Book Orders
          </Link>
          <Link
            href="/admin/payment-methods"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-yellow-50 hover:text-yellow-700 transition-colors group"
          >
            <CreditCard className="w-4 h-4 text-slate-400 group-hover:text-yellow-500 transition-colors" />
            Payment Methods
          </Link>
        </nav>

        {/* User footer */}
        <div className="px-3 pb-4 border-t border-slate-100 pt-3">
          <div className="px-3 py-2 mb-1">
            <p className="text-xs font-semibold text-slate-800 truncate">{user.email}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Administrator</p>
          </div>
          <SignOutButton />
        </div>
      </aside>

      {/* ── Main content ── */}
      <main className="flex-1 ml-60 p-8 min-h-screen">
        {children}
      </main>
    </div>
  )
}
