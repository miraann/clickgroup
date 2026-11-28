import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { MAX_ORDER_DOWNLOADS, UUID_RE, pdfFileName } from '@/lib/books'

// Paid books: only for an approved order, up to MAX_ORDER_DOWNLOADS times.
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!UUID_RE.test(token)) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const supabase = createAdminClient()
  const { data: order } = await supabase
    .from('book_orders')
    .select('id, status, download_count, book_id')
    .eq('token', token)
    .maybeSingle()

  if (!order || !order.book_id) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const back = new URL(`/books/order/${token}`, req.url)
  if (order.status !== 'paid') return NextResponse.redirect(back, 303)
  if (order.download_count >= MAX_ORDER_DOWNLOADS) {
    back.searchParams.set('limit', '1')
    return NextResponse.redirect(back, 303)
  }

  const { data: book } = await supabase
    .from('books')
    .select('id, title_en, pdf_path, download_count')
    .eq('id', order.book_id)
    .maybeSingle()
  if (!book?.pdf_path) return NextResponse.json({ error: 'File unavailable' }, { status: 404 })

  const { data: signed, error } = await supabase.storage
    .from('book-files')
    .createSignedUrl(book.pdf_path, 60, { download: pdfFileName(book.title_en) })
  if (error || !signed) return NextResponse.json({ error: 'File unavailable' }, { status: 500 })

  await Promise.all([
    supabase.from('book_orders').update({ download_count: order.download_count + 1 }).eq('id', order.id),
    supabase.from('books').update({ download_count: book.download_count + 1 }).eq('id', book.id),
  ])

  return NextResponse.redirect(signed.signedUrl, 302)
}
