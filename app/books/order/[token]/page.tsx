import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Clock, CheckCircle2, XCircle, Download, ArrowLeft, BookOpen } from 'lucide-react'
import { createAdminClient } from '@/lib/supabase/admin'
import { MAX_ORDER_DOWNLOADS, UUID_RE, formatIQD } from '@/lib/books'
import CopyLinkButton from './CopyLinkButton'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Your book order',
  robots: { index: false, follow: false },
}

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>
  searchParams: Promise<{ limit?: string }>
}) {
  const { token } = await params
  const { limit } = await searchParams
  if (!UUID_RE.test(token)) notFound()

  const supabase = createAdminClient()
  const { data: order } = await supabase
    .from('book_orders')
    .select('book_id, book_title, amount_iqd, payment_method, status, download_count, created_at')
    .eq('token', token)
    .maybeSingle()
  if (!order) notFound()

  const { data: book } = order.book_id
    ? await supabase.from('books').select('title_ku, cover_url, author').eq('id', order.book_id).maybeSingle()
    : { data: null }

  const left = Math.max(0, MAX_ORDER_DOWNLOADS - order.download_count)
  const limitReached = limit === '1' || left === 0

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-16"
      style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 50%, #f1f5f9 100%)' }}>
      <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/60 overflow-hidden">

        <div className="flex gap-4 p-6 border-b border-slate-100">
          <div className="w-20 h-28 rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center flex-shrink-0">
            {book?.cover_url
              ? <img src={book.cover_url} alt="" className="w-full h-full object-cover" />
              : <BookOpen className="w-8 h-8 text-slate-300" />}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Order · داواکاری</p>
            <h1 className="text-lg font-black leading-tight mt-1" style={{ color: '#1e3a8a' }}>{order.book_title}</h1>
            {book?.title_ku && <p className="font-ku text-sm text-slate-500 mt-0.5" dir="rtl">{book.title_ku}</p>}
            {book?.author && <p className="text-xs text-slate-400 mt-1">{book.author}</p>}
            <p className="text-sm font-bold text-yellow-600 mt-2">{formatIQD(order.amount_iqd)}
              <span className="text-xs font-medium text-slate-400"> · {order.payment_method}</span>
            </p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {order.status === 'pending' && (
            <StatusBox color="#d97706" bg="#fffbeb" icon={<Clock className="w-5 h-5" />}
              en="We are checking your payment. This page will unlock the download as soon as it is confirmed."
              ku="پارەدانەکەت پشکنین دەکرێت. دوای پشتڕاستکردنەوە، لێرە دەتوانیت کتێبەکە دابگریت." />
          )}
          {order.status === 'rejected' && (
            <StatusBox color="#dc2626" bg="#fef2f2" icon={<XCircle className="w-5 h-5" />}
              en="We could not confirm this payment. Please contact us."
              ku="نەمانتوانی پارەدانەکە پشتڕاست بکەینەوە. تکایە پەیوەندیمان پێوە بکە." />
          )}
          {order.status === 'paid' && (
            <>
              <StatusBox color="#059669" bg="#ecfdf5" icon={<CheckCircle2 className="w-5 h-5" />}
                en="Payment confirmed. Thank you!"
                ku="پارەدان پشتڕاستکرایەوە. سوپاس!" />
              {limitReached ? (
                <p className="text-sm text-center text-slate-500">
                  Download limit reached. Please contact us to reset it.
                  <span className="block font-ku mt-1" dir="rtl">سنووری داگرتن تەواو بوو، پەیوەندیمان پێوە بکە.</span>
                </p>
              ) : (
                <a href={`/api/orders/${token}/download`}
                  className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl text-sm font-bold shadow-lg shadow-yellow-400/30"
                  style={{ background: 'linear-gradient(135deg, #facc15, #eab308)', color: '#1e3a8a' }}>
                  <Download className="w-4 h-4" /> Download PDF · <span className="font-ku">داگرتن</span>
                  <span className="text-xs font-medium opacity-70">({left} left)</span>
                </a>
              )}
            </>
          )}

          <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
            <p className="text-xs text-slate-500">
              Save this page&apos;s link — it is your key to the book.
              <span className="block font-ku mt-1" dir="rtl">ئەم لینکە هەڵبگرە، کلیلی کتێبەکەتە.</span>
            </p>
            <CopyLinkButton />
          </div>

          <Link href="/#books" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#1e3a8a]">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to books
          </Link>
        </div>
      </div>
    </main>
  )
}

function StatusBox({ color, bg, icon, en, ku }: { color: string; bg: string; icon: React.ReactNode; en: string; ku: string }) {
  return (
    <div className="flex gap-3 rounded-xl p-4 border" style={{ background: bg, borderColor: `${color}33`, color }}>
      <div className="flex-shrink-0 mt-0.5">{icon}</div>
      <div className="text-sm font-medium">
        <p>{en}</p>
        <p className="font-ku mt-1" dir="rtl">{ku}</p>
      </div>
    </div>
  )
}
