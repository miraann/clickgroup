import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { UUID_RE, pdfFileName } from '@/lib/books'

// Free books only: redirects to a 60-second signed link for the PDF.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID_RE.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const supabase = createAdminClient()
  const { data: book } = await supabase
    .from('books')
    .select('id, title_en, pdf_path, is_free, active, download_count')
    .eq('id', id)
    .maybeSingle()

  if (!book || !book.active || !book.pdf_path) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  if (!book.is_free) {
    return NextResponse.json({ error: 'This book must be purchased' }, { status: 403 })
  }

  const { data: signed, error } = await supabase.storage
    .from('book-files')
    .createSignedUrl(book.pdf_path, 60, { download: pdfFileName(book.title_en) })
  if (error || !signed) return NextResponse.json({ error: 'File unavailable' }, { status: 500 })

  await supabase.from('books').update({ download_count: book.download_count + 1 }).eq('id', book.id)

  return NextResponse.redirect(signed.signedUrl, 302)
}
