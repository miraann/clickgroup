import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { UUID_RE } from '@/lib/books'

function str(v: unknown, max: number) {
  return typeof v === 'string' ? v.trim().slice(0, max) : ''
}

// Creates a pending order for a paid book. Returns the secret token for the
// buyer's order page. The price is taken from the database, never the client.
export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const bookId        = str(body.book_id, 64)
  const methodId      = str(body.payment_method_id, 64)
  const fullName      = str(body.full_name, 120)
  const phone         = str(body.phone, 30)
  const transactionId = str(body.transaction_id, 120)
  const note          = str(body.note, 500)

  if (!UUID_RE.test(bookId) || !UUID_RE.test(methodId)) {
    return NextResponse.json({ error: 'Invalid book or payment method' }, { status: 400 })
  }
  if (fullName.length < 2 || !/^[+\d\s-]{7,30}$/.test(phone) || transactionId.length < 3) {
    return NextResponse.json({ error: 'Please fill in your name, phone and transaction ID' }, { status: 400 })
  }

  const supabase = createAdminClient()

  const [{ data: book }, { data: method }] = await Promise.all([
    supabase.from('books').select('id, title_en, price_iqd, is_free, active').eq('id', bookId).maybeSingle(),
    supabase.from('payment_methods').select('name_en, active').eq('id', methodId).maybeSingle(),
  ])

  if (!book || !book.active || book.is_free) {
    return NextResponse.json({ error: 'Book not available for purchase' }, { status: 404 })
  }
  if (!method || !method.active) {
    return NextResponse.json({ error: 'Payment method not available' }, { status: 400 })
  }

  const { data: order, error } = await supabase
    .from('book_orders')
    .insert({
      book_id: book.id,
      book_title: book.title_en,
      amount_iqd: book.price_iqd,
      full_name: fullName,
      phone,
      payment_method: method.name_en,
      transaction_id: transactionId,
      note: note || null,
    })
    .select('token')
    .single()

  if (error || !order) return NextResponse.json({ error: 'Could not save the order' }, { status: 500 })

  return NextResponse.json({ token: order.token })
}
