'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  ShoppingBag, Phone, CreditCard, Hash, MessageSquare, RefreshCw, Trash2,
  CheckCircle2, XCircle, Clock, Copy, Check, RotateCcw, Download,
} from 'lucide-react'
import { MAX_ORDER_DOWNLOADS, formatIQD, whatsappNumber, type BookOrder } from '@/lib/books'

const STATUS = {
  pending:  { label: 'Pending',  color: '#d97706', bg: '#fffbeb', Icon: Clock },
  paid:     { label: 'Paid',     color: '#10b981', bg: '#f0fdf4', Icon: CheckCircle2 },
  rejected: { label: 'Rejected', color: '#dc2626', bg: '#fef2f2', Icon: XCircle },
} as const

export default function BookOrdersPage() {
  const [orders, setOrders] = useState<BookOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | BookOrder['status']>('pending')
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const supabase = createClient()

  async function load() {
    const { data } = await supabase.from('book_orders').select('*').order('created_at', { ascending: false })
    setOrders((data as BookOrder[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    load()
    const channel = supabase
      .channel('admin-book-orders-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'book_orders' }, load)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function update(id: string, values: Partial<BookOrder>) {
    setOrders(prev => prev.map(o => o.id === id ? { ...o, ...values } : o))
    await supabase.from('book_orders').update(values).eq('id', id)
  }

  async function remove(id: string) {
    setOrders(prev => prev.filter(o => o.id !== id))
    await supabase.from('book_orders').delete().eq('id', id)
    setConfirmDelete(null)
  }

  const orderLink = (o: BookOrder) => `${window.location.origin}/books/order/${o.token}`

  function whatsappHref(o: BookOrder) {
    const text = o.status === 'paid'
      ? `Hello ${o.full_name}, your payment for "${o.book_title}" is confirmed. Download your book here:\n${orderLink(o)}`
      : `Hello ${o.full_name}, about your order for "${o.book_title}":\n${orderLink(o)}`
    return `https://wa.me/${whatsappNumber(o.phone)}?text=${encodeURIComponent(text)}`
  }

  async function copyLink(o: BookOrder) {
    await navigator.clipboard.writeText(orderLink(o))
    setCopied(o.id)
    setTimeout(() => setCopied(null), 2000)
  }

  const visible = filter === 'all' ? orders : orders.filter(o => o.status === filter)
  const count = (s: 'all' | BookOrder['status']) => s === 'all' ? orders.length : orders.filter(o => o.status === s).length
  const revenue = orders.filter(o => o.status === 'paid').reduce((sum, o) => sum + o.amount_iqd, 0)

  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Book Orders</h1>
          <p className="text-sm text-slate-500 mt-0.5">Check the payment in your FIB / FastPay / ZainCash / Qi app, then approve · Revenue: <b>{formatIQD(revenue)}</b></p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div className="flex gap-2 mb-6">
        {(['pending', 'paid', 'rejected', 'all'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border"
            style={filter === f ? { background: '#1e3a8a', color: '#fff', borderColor: '#1e3a8a' } : { background: '#fff', color: '#64748b', borderColor: '#e2e8f0' }}>
            {f === 'all' ? 'All' : STATUS[f].label}
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold" style={{ background: filter === f ? 'rgba(255,255,255,0.2)' : '#f1f5f9' }}>{count(f)}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-slate-400"><RefreshCw className="w-5 h-5 animate-spin mr-2" /> Loading…</div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-slate-400">
          <ShoppingBag className="w-10 h-10 mb-3 opacity-40" />
          <p className="text-sm">No {filter === 'all' ? '' : filter} orders</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map(o => {
            const s = STATUS[o.status]
            return (
              <div key={o.id} className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-slate-300 transition-colors">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1 flex-wrap">
                      <h3 className="font-bold text-slate-900">{o.full_name}</h3>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border"
                        style={{ color: s.color, background: s.bg, borderColor: `${s.color}40` }}>
                        <s.Icon className="w-3 h-3" /> {s.label}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">
                      <b>{o.book_title}</b> · <span className="text-yellow-600 font-bold">{formatIQD(o.amount_iqd)}</span>
                    </p>
                    <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-500 mt-2">
                      <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> {o.phone}</span>
                      <span className="flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5 text-slate-400" /> {o.payment_method}</span>
                      <span className="flex items-center gap-1.5 font-mono"><Hash className="w-3.5 h-3.5 text-slate-400" /> {o.transaction_id}</span>
                      {o.status === 'paid' && (
                        <span className="flex items-center gap-1.5"><Download className="w-3.5 h-3.5 text-slate-400" /> {o.download_count}/{MAX_ORDER_DOWNLOADS} downloads</span>
                      )}
                    </div>
                    {o.note && (
                      <div className="mt-3 flex items-start gap-2 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <MessageSquare className="w-3.5 h-3.5 text-slate-400 mt-0.5" />
                        <p className="text-xs text-slate-600">{o.note}</p>
                      </div>
                    )}
                  </div>

                  <div className="text-right flex-shrink-0">
                    <p className="text-xs text-slate-400">{new Date(o.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                    <p className="text-[11px] text-slate-300">{new Date(o.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-100">
                  {o.status !== 'paid' && (
                    <button onClick={() => update(o.id, { status: 'paid', paid_at: new Date().toISOString() })}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve payment
                    </button>
                  )}
                  {o.status === 'pending' && (
                    <button onClick={() => update(o.id, { status: 'rejected' })}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-600 border border-red-100 hover:bg-red-100">
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  )}
                  {o.status === 'paid' && (
                    <button onClick={() => update(o.id, { status: 'pending', paid_at: null })}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                      <RotateCcw className="w-3.5 h-3.5" /> Undo approval
                    </button>
                  )}
                  {o.status === 'paid' && o.download_count > 0 && (
                    <button onClick={() => update(o.id, { download_count: 0 })}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                      <RotateCcw className="w-3.5 h-3.5" /> Reset downloads
                    </button>
                  )}
                  <a href={whatsappHref(o)} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100">
                    <MessageSquare className="w-3.5 h-3.5" /> WhatsApp buyer
                  </a>
                  <button onClick={() => copyLink(o)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                    {copied === o.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Copy order link
                  </button>

                  <div className="ml-auto">
                    {confirmDelete === o.id ? (
                      <div className="flex gap-1">
                        <button onClick={() => remove(o.id)} className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-red-500 text-white">Delete</button>
                        <button onClick={() => setConfirmDelete(null)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">Cancel</button>
                      </div>
                    ) : (
                      <button onClick={() => setConfirmDelete(o.id)} className="p-2 rounded-xl text-slate-300 hover:text-red-400 hover:bg-red-50" aria-label="Delete order">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
