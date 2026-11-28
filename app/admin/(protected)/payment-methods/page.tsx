'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Plus, Trash2, Eye, EyeOff, Check, Loader2, CreditCard } from 'lucide-react'
import type { PaymentMethod } from '@/lib/books'
import { Field, Input, Textarea, Toast, primaryButtonStyle } from '../../_components/form'

export default function PaymentMethodsPage() {
  const [methods, setMethods] = useState<PaymentMethod[]>([])
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)
  const supabase = createClient()

  async function load() {
    const { data } = await supabase.from('payment_methods').select('*').order('order_index', { ascending: true })
    setMethods((data as PaymentMethod[]) ?? [])
    setLoading(false)
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [])

  function showToast(msg: string, ok = true) {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 3000)
  }

  function edit(id: string, values: Partial<PaymentMethod>) {
    setMethods(prev => prev.map(m => m.id === id ? { ...m, ...values } : m))
  }

  async function save(m: PaymentMethod) {
    if (m.active && !m.account_number.trim()) return showToast('Add the account number before switching it on', false)
    setSavingId(m.id)
    const { id, ...values } = m
    const { error } = await supabase.from('payment_methods').update(values).eq('id', id)
    setSavingId(null)
    showToast(error ? 'Failed to save: ' + error.message : 'Saved!', !error)
  }

  async function add() {
    const { error } = await supabase.from('payment_methods').insert({ name_en: 'New method', active: false, order_index: methods.length + 1 })
    if (error) showToast('Failed to add: ' + error.message, false)
    load()
  }

  async function remove(id: string) {
    await supabase.from('payment_methods').delete().eq('id', id)
    setConfirmDelete(null)
    load()
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payment Methods</h1>
          <p className="text-sm text-slate-500 mt-0.5">Where buyers send money for paid books. Only active methods are shown.</p>
        </div>
        <button onClick={add} className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold" style={primaryButtonStyle}>
          <Plus className="w-4 h-4" /> Add method
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-32"><Loader2 className="w-6 h-6 animate-spin text-yellow-500" /></div>
      ) : methods.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <CreditCard className="w-8 h-8 mx-auto mb-3 opacity-50" />
          <p className="text-sm">No payment methods yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {methods.map(m => (
            <div key={m.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Name (English)"><Input value={m.name_en} onChange={v => edit(m.id, { name_en: v })} placeholder="FIB" /></Field>
                <Field label="Name (Kurdish)"><Input value={m.name_ku} onChange={v => edit(m.id, { name_ku: v })} placeholder="ناو" rtl /></Field>
                <Field label="Account holder name"><Input value={m.account_name} onChange={v => edit(m.id, { account_name: v })} placeholder="Miran Barzanji" /></Field>
                <Field label="Account / phone / card number"><Input value={m.account_number} onChange={v => edit(m.id, { account_number: v })} placeholder="0750 000 0000" mono /></Field>
                <Field label="Instructions (English)"><Textarea rows={2} value={m.instructions_en} onChange={v => edit(m.id, { instructions_en: v })} placeholder="Send the exact amount, then copy the transaction ID." /></Field>
                <Field label="Instructions (Kurdish)"><Textarea rows={2} value={m.instructions_ku} onChange={v => edit(m.id, { instructions_ku: v })} placeholder="ڕێنمایی…" rtl /></Field>
              </div>
              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100">
                <button onClick={() => edit(m.id, { active: !m.active })}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                    m.active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}>
                  {m.active ? <><Eye className="w-3 h-3" /> Active</> : <><EyeOff className="w-3 h-3" /> Hidden</>}
                </button>
                <div className="w-24">
                  <Input type="number" value={String(m.order_index)} onChange={v => edit(m.id, { order_index: parseInt(v) || 0 })} />
                </div>
                <span className="text-[11px] text-slate-400">order</span>
                <div className="ml-auto flex gap-2">
                  {confirmDelete === m.id ? (
                    <>
                      <button onClick={() => remove(m.id)} className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-red-500 text-white">Delete</button>
                      <button onClick={() => setConfirmDelete(null)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">Cancel</button>
                    </>
                  ) : (
                    <button onClick={() => setConfirmDelete(m.id)} className="p-2 rounded-xl text-slate-300 hover:text-red-400 hover:bg-red-50" aria-label="Delete method">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <button onClick={() => save(m)} disabled={savingId === m.id}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold disabled:opacity-60" style={primaryButtonStyle}>
                    {savingId === m.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Toast toast={toast} />
    </div>
  )
}
