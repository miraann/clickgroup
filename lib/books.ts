export type Book = {
  id: string
  title_en: string
  title_ku: string
  author: string
  desc_en: string
  desc_ku: string
  cover_url: string | null
  pdf_path: string | null
  pages: number | null
  price_iqd: number
  is_free: boolean
  active: boolean
  order_index: number
  download_count: number
  created_at: string
}

// What the public homepage receives — no storage paths or counters.
export type PublicBook = Pick<
  Book,
  'id' | 'title_en' | 'title_ku' | 'author' | 'desc_en' | 'desc_ku' | 'cover_url' | 'pages' | 'price_iqd' | 'is_free'
>

export type PaymentMethod = {
  id: string
  name_en: string
  name_ku: string
  account_name: string
  account_number: string
  instructions_en: string
  instructions_ku: string
  active: boolean
  order_index: number
}

export type BookOrder = {
  id: string
  token: string
  book_id: string | null
  book_title: string
  amount_iqd: number
  full_name: string
  phone: string
  payment_method: string
  transaction_id: string
  note: string | null
  status: 'pending' | 'paid' | 'rejected'
  download_count: number
  paid_at: string | null
  created_at: string
}

// How many times a buyer can download a paid book from one order.
// The admin can reset the counter from Admin → Book Orders.
export const MAX_ORDER_DOWNLOADS = 10

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function formatIQD(n: number) {
  return `${n.toLocaleString('en-US')} IQD`
}

// A safe file name for the downloaded PDF.
export function pdfFileName(title: string) {
  const base = title.trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '-').slice(0, 80)
  return `${base || 'book'}.pdf`
}

// Iraqi phone → wa.me number (07xx… → 9647xx…).
export function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('00')) return digits.slice(2)
  if (digits.startsWith('0')) return '964' + digits.slice(1)
  return digits
}
