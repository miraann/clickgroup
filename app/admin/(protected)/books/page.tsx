'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  Plus, Edit2, Trash2, Eye, EyeOff, X, Loader2, Check, BookOpen,
  Upload, ImageIcon, FileText, Gift, BadgeDollarSign, Download,
} from 'lucide-react'
import { formatIQD, type Book } from '@/lib/books'
import { Section, Field, Input, Textarea, Toast, primaryButtonStyle } from '../../_components/form'

type BookDraft = Omit<Book, 'id' | 'created_at' | 'download_count'> & { id?: string }

const BLANK: BookDraft = {
  title_en: '', title_ku: '', author: '',
  desc_en: '', desc_ku: '',
  cover_url: null, pdf_path: null, pages: null,
  price_iqd: 0, is_free: true,
  active: true, order_index: 0,
}

const MAX_PDF_MB = 50

function slugify(s: string) {
  return (s || 'book').toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').slice(0, 50) || 'book'
}

export default function BooksAdminPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [draft, setDraft] = useState<BookDraft | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)
  const supabase = createClient()

  const load = useCallback(async () => {
    const { data } = await supabase.from('books').select('*').order('order_index', { ascending: true })
    setBooks((data as Book[]) ?? [])
    setLoading(false)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load()
    const channel = supabase
      .channel('admin-books-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'books' }, load)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [load]) // eslint-disable-line

  function showToast(msg: string, ok = true) {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 3000)
  }

  async function handleSave() {
    if (!draft) return
    if (!draft.is_free && draft.price_iqd <= 0) return showToast('Set a price for a paid book', false)
    setSaving(true)
    const { id, ...data } = draft
    const { error } = id
      ? await supabase.from('books').update(data).eq('id', id)
      : await supabase.from('books').insert(data)
    setSaving(false)
    if (error) return showToast('Failed to save: ' + error.message, false)
    // A replaced PDF is no longer referenced — remove the old file from storage.
    const oldPath = id ? books.find(b => b.id === id)?.pdf_path : null
    if (oldPath && oldPath !== data.pdf_path) await supabase.storage.from('book-files').remove([oldPath])
    showToast(id ? 'Book saved!' : 'Book added!')
    setDraft(null)
    load()
  }

  async function handleDelete(book: Book) {
    const { error } = await supabase.from('books').delete().eq('id', book.id)
    if (error) showToast('Failed to delete', false)
    else {
      if (book.pdf_path) await supabase.storage.from('book-files').remove([book.pdf_path])
      showToast('Deleted')
      load()
    }
    setDeleteId(null)
  }

  async function patch(book: Book, values: Partial<Book>) {
    setBooks(prev => prev.map(b => b.id === book.id ? { ...b, ...values } : b))
    await supabase.from('books').update(values).eq('id', book.id)
  }

  async function previewPdf(path: string) {
    const { data } = await supabase.storage.from('book-files').createSignedUrl(path, 120)
    if (data) window.open(data.signedUrl, '_blank', 'noopener')
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Books</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {books.length} books · {books.filter(b => b.is_free).length} free · {books.filter(b => !b.is_free).length} paid
          </p>
        </div>
        <button onClick={() => setDraft({ ...BLANK, order_index: books.length })}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all hover:shadow-lg hover:shadow-yellow-400/20"
          style={primaryButtonStyle}>
          <Plus className="w-4 h-4" /> Add Book
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-32"><Loader2 className="w-6 h-6 animate-spin text-yellow-500" /></div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60">
                {['Book', 'Download option', 'PDF', 'Downloads', 'Status', ''].map((h, i) => (
                  <th key={i} className={`px-4 py-3.5 text-[11px] font-bold text-slate-400 uppercase tracking-widest ${i === 5 ? 'text-right' : 'text-left'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {books.map(book => (
                <tr key={book.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/40">
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-14 rounded-lg overflow-hidden bg-slate-100 flex items-center justify-center flex-shrink-0">
                        {book.cover_url ? <img src={book.cover_url} alt="" className="w-full h-full object-cover" /> : <BookOpen className="w-4 h-4 text-slate-300" />}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 text-sm">{book.title_en}</div>
                        {book.title_ku && <div className="text-xs text-slate-400 font-ku" dir="rtl">{book.title_ku}</div>}
                        {book.author && <div className="text-[11px] text-slate-400">{book.author}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    {book.is_free ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <Gift className="w-3 h-3" /> Free download
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-yellow-50 text-yellow-700 border border-yellow-200">
                        <BadgeDollarSign className="w-3 h-3" /> {formatIQD(book.price_iqd)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    {book.pdf_path ? (
                      <button onClick={() => previewPdf(book.pdf_path!)} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline">
                        <FileText className="w-3.5 h-3.5" /> Open
                      </button>
                    ) : <span className="text-xs font-semibold text-red-500">Missing</span>}
                  </td>
                  <td className="px-4 py-4">
                    <span className="inline-flex items-center gap-1 text-sm text-slate-600"><Download className="w-3.5 h-3.5 text-slate-400" />{book.download_count}</span>
                  </td>
                  <td className="px-4 py-4">
                    <button onClick={() => patch(book, { active: !book.active })}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        book.active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}>
                      {book.active ? <><Eye className="w-3 h-3" /> Active</> : <><EyeOff className="w-3 h-3" /> Hidden</>}
                    </button>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => setDraft({ ...book })}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200">
                        <Edit2 className="w-3 h-3" /> Edit
                      </button>
                      {deleteId === book.id ? (
                        <>
                          <button onClick={() => handleDelete(book)} className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-red-500 text-white">Confirm</button>
                          <button onClick={() => setDeleteId(null)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">Cancel</button>
                        </>
                      ) : (
                        <button onClick={() => setDeleteId(book.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-500 bg-red-50 hover:bg-red-100 border border-red-100">
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {books.length === 0 && (
            <div className="text-center py-20">
              <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-500">No books yet</p>
              <p className="text-xs text-slate-400 mt-1">Click &quot;Add Book&quot; to upload your first PDF</p>
            </div>
          )}
        </div>
      )}

      {draft && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/25 backdrop-blur-sm" onClick={() => setDraft(null)} />
          <div className="relative ml-auto w-full max-w-xl h-full bg-white shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">{draft.id ? 'Edit Book' : 'Add Book'}</h2>
              <button onClick={() => setDraft(null)} className="p-2 rounded-xl hover:bg-slate-100 text-slate-400"><X className="w-5 h-5" /></button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              <Section title="Download option">
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setDraft({ ...draft, is_free: true })}
                    className={`p-4 rounded-xl border text-left transition-all ${draft.is_free ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 hover:border-slate-300'}`}>
                    <Gift className={`w-5 h-5 mb-1.5 ${draft.is_free ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <div className="text-sm font-bold text-slate-900">Free download</div>
                    <div className="text-[11px] text-slate-500">Anyone can download instantly</div>
                  </button>
                  <button onClick={() => setDraft({ ...draft, is_free: false })}
                    className={`p-4 rounded-xl border text-left transition-all ${!draft.is_free ? 'border-yellow-400 bg-yellow-50' : 'border-slate-200 hover:border-slate-300'}`}>
                    <BadgeDollarSign className={`w-5 h-5 mb-1.5 ${!draft.is_free ? 'text-yellow-600' : 'text-slate-400'}`} />
                    <div className="text-sm font-bold text-slate-900">Paid</div>
                    <div className="text-[11px] text-slate-500">FIB, FastPay, ZainCash, Qi Card…</div>
                  </button>
                </div>
                {!draft.is_free && (
                  <Field label="Price (IQD)">
                    <Input type="number" value={String(draft.price_iqd || '')} placeholder="10000"
                      onChange={v => setDraft({ ...draft, price_iqd: Math.max(0, parseInt(v) || 0) })} />
                  </Field>
                )}
              </Section>

              <Section title="Files">
                <PdfUpload path={draft.pdf_path} title={draft.title_en} onChange={v => setDraft({ ...draft, pdf_path: v })} onError={m => showToast(m, false)} />
                <CoverUpload url={draft.cover_url} title={draft.title_en} onChange={v => setDraft({ ...draft, cover_url: v })} />
              </Section>

              <Section title="Title">
                <Field label="Title (English)"><Input value={draft.title_en} onChange={v => setDraft({ ...draft, title_en: v })} placeholder="Book title" /></Field>
                <Field label="Title (Kurdish)"><Input value={draft.title_ku} onChange={v => setDraft({ ...draft, title_ku: v })} placeholder="ناوی کتێب" rtl /></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Author"><Input value={draft.author} onChange={v => setDraft({ ...draft, author: v })} placeholder="Author name" /></Field>
                  <Field label="Pages"><Input type="number" value={draft.pages ? String(draft.pages) : ''} onChange={v => setDraft({ ...draft, pages: parseInt(v) || null })} placeholder="120" /></Field>
                </div>
              </Section>

              <Section title="Description">
                <Field label="Description (English)"><Textarea value={draft.desc_en} onChange={v => setDraft({ ...draft, desc_en: v })} placeholder="What is this book about?" /></Field>
                <Field label="Description (Kurdish)"><Textarea value={draft.desc_ku} onChange={v => setDraft({ ...draft, desc_ku: v })} placeholder="وەسفی کتێب…" rtl /></Field>
              </Section>

              <Section title="Settings">
                <div className="flex items-end gap-4">
                  <Field label="Display order" className="flex-1">
                    <Input type="number" value={String(draft.order_index)} onChange={v => setDraft({ ...draft, order_index: parseInt(v) || 0 })} />
                  </Field>
                  <button onClick={() => setDraft({ ...draft, active: !draft.active })}
                    className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border ${
                      draft.active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}>
                    {draft.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    {draft.active ? 'Active' : 'Hidden'}
                  </button>
                </div>
              </Section>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex gap-3">
              <button onClick={() => setDraft(null)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 border border-slate-200">Cancel</button>
              <button onClick={handleSave} disabled={saving || !draft.title_en || !draft.pdf_path}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold disabled:opacity-60" style={primaryButtonStyle}>
                {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : <><Check className="w-4 h-4" /> Save book</>}
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} />
    </div>
  )
}

// ── Uploads ──────────────────────────────────────────────────

function PdfUpload({ path, title, onChange, onError }: {
  path: string | null; title: string; onChange: (v: string | null) => void; onError: (m: string) => void
}) {
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.type !== 'application/pdf') return onError('Please choose a PDF file')
    if (file.size > MAX_PDF_MB * 1024 * 1024) return onError(`PDF is larger than ${MAX_PDF_MB} MB`)
    setUploading(true)
    const newPath = `${slugify(title)}-${Date.now()}.pdf`
    const { error } = await supabase.storage.from('book-files').upload(newPath, file, { contentType: 'application/pdf' })
    setUploading(false)
    if (error) return onError('Upload failed: ' + error.message)
    onChange(newPath)
  }

  return (
    <Field label="PDF file (private — never public)">
      <div className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50">
        <FileText className={`w-8 h-8 flex-shrink-0 ${path ? 'text-red-500' : 'text-slate-300'}`} />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-mono text-slate-600 truncate">{path ?? 'No PDF uploaded yet'}</p>
          <p className="text-[10px] text-slate-400">PDF only · max {MAX_PDF_MB} MB</p>
        </div>
        <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white hover:bg-yellow-50 text-slate-700 border border-slate-200 disabled:opacity-50">
          {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
          {uploading ? 'Uploading…' : path ? 'Replace' : 'Upload PDF'}
        </button>
        <input ref={fileRef} type="file" accept="application/pdf" className="hidden" onChange={handleFile} />
      </div>
    </Field>
  )
}

function CoverUpload({ url, title, onChange }: { url: string | null; title: string; onChange: (v: string | null) => void }) {
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    const ext = file.name.split('.').pop() ?? 'jpg'
    const path = `books/${slugify(title)}-${Date.now()}.${ext}`
    await supabase.storage.from('site-assets').upload(path, file, { upsert: true })
    onChange(supabase.storage.from('site-assets').getPublicUrl(path).data.publicUrl)
    setUploading(false)
  }

  return (
    <Field label="Cover image">
      <div className="flex items-start gap-3">
        <button type="button" onClick={() => fileRef.current?.click()}
          className="relative w-20 h-28 rounded-xl border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden bg-slate-50 hover:border-yellow-400 flex-shrink-0">
          {url ? <img src={url} alt="" className="w-full h-full object-cover" /> : <ImageIcon className="w-7 h-7 text-slate-300" />}
          {uploading && <div className="absolute inset-0 bg-white/80 flex items-center justify-center"><Loader2 className="w-5 h-5 text-yellow-500 animate-spin" /></div>}
        </button>
        <div className="flex flex-col gap-1.5 pt-1">
          <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-yellow-50 text-slate-700 border border-slate-200">
            <Upload className="w-3 h-3" /> {url ? 'Replace' : 'Upload cover'}
          </button>
          {url && (
            <button type="button" onClick={() => onChange(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-50 text-red-500 border border-red-200">
              <X className="w-3 h-3" /> Remove
            </button>
          )}
          <p className="text-[10px] text-slate-400">JPG / PNG / WebP · max 2 MB · portrait 600 × 800 px</p>
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      </div>
    </Field>
  )
}
