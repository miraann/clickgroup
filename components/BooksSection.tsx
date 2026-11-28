'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BookOpen, Download, ShoppingCart, X, Copy, Check, Loader2, AlertCircle, ArrowRight, FileText } from 'lucide-react'
import { formatIQD, type PublicBook, type PaymentMethod } from '@/lib/books'

type PublicMethod = Omit<PaymentMethod, 'active' | 'order_index'>

export default function BooksSection({
  books,
  paymentMethods,
  whatsappUrl,
}: {
  books: PublicBook[]
  paymentMethods: PublicMethod[]
  whatsappUrl?: string
}) {
  const [buying, setBuying] = useState<PublicBook | null>(null)

  return (
    <section id="books" className="relative py-20 lg:py-28 overflow-hidden bg-white">
      <div className="absolute top-0 left-0 right-0 h-px"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(250,204,21,0.4), transparent)' }} />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.7 }}
          className="text-center mb-12"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-yellow-500 mb-6"
            style={{ background: 'rgba(250,204,21,0.09)', border: '1px solid rgba(250,204,21,0.22)' }}>
            <span className="font-ku">کتێبەکان</span>
            <span className="text-amber-500/40">·</span>
            <span>PDF Books</span>
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black mb-4 leading-tight" style={{ color: '#1e3a8a' }}>
            <span>Books & </span>
            <span style={{ backgroundImage: 'linear-gradient(135deg, #facc15, #eab308)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Guides
            </span>
          </h2>
          <p className="text-slate-600 text-base sm:text-lg max-w-2xl mx-auto">
            Download free books instantly, or buy premium titles with FIB, FastPay, ZainCash or Qi Card.
          </p>
        </motion.div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {books.map((book, i) => (
            <motion.article
              key={book.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: Math.min(i, 6) * 0.06 }}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-yellow-300 hover:shadow-xl hover:shadow-yellow-400/10 transition-all"
            >
              <div className="relative aspect-[3/4] bg-slate-100 overflow-hidden">
                {book.cover_url
                  ? <img src={book.cover_url} alt={book.title_en} className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
                  : <div className="w-full h-full flex items-center justify-center"><BookOpen className="w-12 h-12 text-slate-300" /></div>}
                <span className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold shadow ${
                  book.is_free ? 'bg-emerald-500 text-white' : 'bg-white text-[#1e3a8a]'
                }`}>
                  {book.is_free ? <>FREE · <span className="font-ku">بەخۆڕایی</span></> : formatIQD(book.price_iqd)}
                </span>
              </div>

              <div className="flex-1 flex flex-col p-5">
                <h3 className="font-bold text-slate-900 leading-snug">{book.title_en}</h3>
                {book.title_ku && <p className="font-ku text-sm text-slate-500 mt-0.5" dir="rtl">{book.title_ku}</p>}
                {(book.author || book.pages) && (
                  <p className="text-xs text-slate-400 mt-1.5 flex items-center gap-1.5">
                    <FileText className="w-3 h-3" />
                    {[book.author, book.pages ? `${book.pages} pages` : null].filter(Boolean).join(' · ')}
                  </p>
                )}
                {book.desc_en && <p className="text-sm text-slate-600 mt-3 line-clamp-3">{book.desc_en}</p>}

                <div className="mt-auto pt-5">
                  {book.is_free ? (
                    <a href={`/api/books/${book.id}/download`}
                      className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-600 text-white transition-colors">
                      <Download className="w-4 h-4" /> Download · <span className="font-ku">داگرتن</span>
                    </a>
                  ) : (
                    <button onClick={() => setBuying(book)}
                      className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-bold shadow-lg shadow-yellow-400/20 hover:shadow-yellow-400/40 transition-shadow"
                      style={{ background: 'linear-gradient(135deg, #facc15, #eab308)', color: '#1e3a8a' }}>
                      <ShoppingCart className="w-4 h-4" /> Buy · <span className="font-ku">کڕین</span>
                    </button>
                  )}
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {buying && (
          <CheckoutModal book={buying} methods={paymentMethods} whatsappUrl={whatsappUrl} onClose={() => setBuying(null)} />
        )}
      </AnimatePresence>
    </section>
  )
}

// ── Checkout ─────────────────────────────────────────────────

function CheckoutModal({ book, methods, whatsappUrl, onClose }: {
  book: PublicBook
  methods: PublicMethod[]
  whatsappUrl?: string
  onClose: () => void
}) {
  const [methodId, setMethodId] = useState(methods[0]?.id ?? '')
  const [form, setForm] = useState({ full_name: '', phone: '', transaction_id: '', note: '' })
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const method = methods.find(m => m.id === methodId)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      const res = await fetch('/api/books/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ book_id: book.id, payment_method_id: methodId, ...form }),
      })
      const json = await res.json()
      if (!res.ok) setError(json.error ?? 'Something went wrong')
      else setToken(json.token)
    } catch {
      setError('Network error — please try again')
    }
    setSending(false)
  }

  async function copy(text: string) {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const orderUrl = token ? `${window.location.origin}/books/order/${token}` : ''

  return (
    <motion.div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
        className="relative w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl"
      >
        <div className="sticky top-0 bg-white flex items-center justify-between px-6 py-4 border-b border-slate-100 z-10">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Buy · کڕین</p>
            <h3 className="font-bold text-slate-900 truncate">{book.title_en}</h3>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 text-slate-400" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        {token ? (
          <div className="p-6 space-y-4">
            <div className="flex gap-3 rounded-xl p-4 bg-emerald-50 border border-emerald-100 text-emerald-700">
              <Check className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div className="text-sm font-medium">
                <p>Order received! We will confirm your payment soon.</p>
                <p className="font-ku mt-1" dir="rtl">داواکارییەکەت وەرگیرا! بەم زووانە پارەدانەکەت پشتڕاست دەکەینەوە.</p>
              </div>
            </div>
            <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-4">
              <p className="text-xs font-semibold text-yellow-800">
                Save this link — your download appears here after confirmation:
              </p>
              <p className="text-xs font-ku text-yellow-800 mt-1" dir="rtl">ئەم لینکە هەڵبگرە — دوای پشتڕاستکردنەوە کتێبەکە لێرە دادەگریت:</p>
              <div className="mt-3 flex gap-2">
                <input readOnly value={orderUrl} className="flex-1 min-w-0 px-3 py-2 rounded-lg text-xs font-mono bg-white border border-yellow-200 text-slate-700" />
                <button onClick={() => copy(orderUrl)} className="px-3 rounded-lg bg-white border border-yellow-200 text-yellow-700">
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <a href={orderUrl}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-bold"
              style={{ background: 'linear-gradient(135deg, #facc15, #eab308)', color: '#1e3a8a' }}>
              Open my order <ArrowRight className="w-4 h-4" />
            </a>
            {whatsappUrl && (
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer"
                className="block text-center text-xs font-semibold text-emerald-600 hover:underline">
                Send your receipt on WhatsApp for faster confirmation
              </a>
            )}
          </div>
        ) : methods.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Online payment is not available yet. Please contact us to buy this book.
            {whatsappUrl && (
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer"
                className="mt-4 flex items-center justify-center w-full py-3 rounded-xl text-sm font-bold bg-emerald-500 text-white">
                WhatsApp
              </a>
            )}
          </div>
        ) : (
          <form onSubmit={submit} className="p-6 space-y-5">
            {/* Step 1 */}
            <div>
              <StepTitle n={1} en="Choose how to pay" ku="شێوازی پارەدان هەڵبژێرە" />
              <div className="grid grid-cols-2 gap-2">
                {methods.map(m => (
                  <button type="button" key={m.id} onClick={() => setMethodId(m.id)}
                    className={`px-3 py-3 rounded-xl text-sm font-semibold border text-left transition-all ${
                      m.id === methodId ? 'border-yellow-400 bg-yellow-50 text-[#1e3a8a] shadow-sm' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}>
                    {m.name_en}
                    {m.name_ku && <span className="block text-[11px] font-ku font-normal text-slate-400" dir="rtl">{m.name_ku}</span>}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2 */}
            {method && (
              <div>
                <StepTitle n={2} en="Send the payment" ku="پارەکە بنێرە" />
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                  <Row label="Amount · بڕ" value={formatIQD(book.price_iqd)} strong />
                  {method.account_name && <Row label="Name · ناو" value={method.account_name} />}
                  {method.account_number && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500">Account / Number · ژمارە</span>
                      <button type="button" onClick={() => copy(method.account_number)}
                        className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#1e3a8a] hover:text-yellow-600">
                        {method.account_number}
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  )}
                  {method.instructions_en && <p className="text-xs text-slate-600 pt-1">{method.instructions_en}</p>}
                  {method.instructions_ku && <p className="text-xs text-slate-600 font-ku" dir="rtl">{method.instructions_ku}</p>}
                </div>
              </div>
            )}

            {/* Step 3 */}
            <div>
              <StepTitle n={3} en="Tell us about your payment" ku="زانیاری پارەدانەکەت بنووسە" />
              <div className="space-y-2.5">
                <TextInput placeholder="Full name · ناوی تەواو" value={form.full_name} onChange={v => setForm({ ...form, full_name: v })} required />
                <TextInput placeholder="Phone · ژمارەی مۆبایل (07xx…)" value={form.phone} onChange={v => setForm({ ...form, phone: v })} type="tel" required />
                <TextInput placeholder="Transaction ID · ژمارەی مامەڵە" value={form.transaction_id} onChange={v => setForm({ ...form, transaction_id: v })} required />
                <textarea placeholder="Note (optional) · تێبینی" value={form.note} maxLength={500} rows={2}
                  onChange={e => setForm({ ...form, note: e.target.value })}
                  className="w-full px-3.5 py-3 rounded-xl text-sm bg-slate-50 border border-slate-200 focus:outline-none focus:border-yellow-400 focus:bg-white resize-none" />
              </div>
            </div>

            {error && (
              <p className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
              </p>
            )}

            <button type="submit" disabled={sending}
              className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl text-sm font-bold disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #facc15, #eab308)', color: '#1e3a8a' }}>
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              I have paid — submit order · <span className="font-ku">ناردن</span>
            </button>
          </form>
        )}
      </motion.div>
    </motion.div>
  )
}

function StepTitle({ n, en, ku }: { n: number; en: string; ku: string }) {
  return (
    <div className="flex items-center gap-2 mb-2.5">
      <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black bg-[#1e3a8a] text-white">{n}</span>
      <span className="text-sm font-bold text-slate-800">{en}</span>
      <span className="text-xs text-slate-400 font-ku" dir="rtl">{ku}</span>
    </div>
  )
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-slate-500">{label}</span>
      <span className={strong ? 'text-base font-black text-yellow-600' : 'text-sm font-semibold text-slate-800'}>{value}</span>
    </div>
  )
}

function TextInput({ value, onChange, placeholder, type = 'text', required = false }: {
  value: string; onChange: (v: string) => void; placeholder: string; type?: string; required?: boolean
}) {
  return (
    <input type={type} value={value} required={required} placeholder={placeholder} maxLength={120}
      onChange={e => onChange(e.target.value)}
      className="w-full px-3.5 py-3 rounded-xl text-sm bg-slate-50 border border-slate-200 focus:outline-none focus:border-yellow-400 focus:bg-white" />
  )
}
