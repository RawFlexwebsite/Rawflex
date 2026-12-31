// Storefront concepts are independent of historical category IDs.
export const STYLES = [
  { id: 'gym', name: 'Gym Tees', description: 'Gym-inspired oversized designs.' },
  { id: 'streetwear', name: 'Streetwear', description: 'Relaxed silhouettes for everyday street style.' },
  { id: 'graphic', name: 'Graphic Tees', description: 'Statement artwork and bold prints.' },
  { id: 'acid-wash', name: 'Acid Wash', description: 'Oversized tees with washed finishes.' },
] as const
export type Style = typeof STYLES[number]['id']
export const AUDIENCES = ['men', 'women', 'unisex'] as const
export type Audience = typeof AUDIENCES[number]
export type CatalogCategory = { id: string; slug?: string; name: string; image_url?: string | null; description?: string | null; is_active?: boolean; storefront_style?: string | null; storefront_order?: number | null }
export type CatalogProduct = { category_id?: string | null; collection_keys?: string[] | null; audience?: string | null; name?: string; published_at?: string | null; created_at?: string | null }

export function isStyle(value: unknown): value is Style {
  return STYLES.some(style => style.id === value)
}
export function isAudience(value: unknown): value is Audience {
  return AUDIENCES.some(audience => audience === value)
}
const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
export function styleForCategory(category?: CatalogCategory | null): Style | null {
  if (!category) return null
  if (isStyle(category.storefront_style)) return category.storefront_style
  // The visible name wins. Some legacy IDs (new-drops, best-sellers) were reused.
  const name = normalize(category.name)
  if (/gym|5 am|5am|beast mode|rep club|rep queen/.test(name)) return 'gym'
  if (/acid wash|washed/.test(name)) return 'acid-wash'
  if (/streetwear|street wear|urban|minimal/.test(name)) return 'streetwear'
  if (/graphic|anime|marvel|retro|90s|nostalgia|bike|biker|limited|oversize|new drop|best seller/.test(name)) return 'graphic'
  return null
}
export function productStyles(product: CatalogProduct, category?: CatalogCategory | null): Style[] {
  const primary = styleForCategory(category)
  const explicit = (product.collection_keys || []).filter(isStyle)
  // An explicitly acid-wash named product can also be in the gym collection.
  const finish = /\bacid[ -]wash\b/i.test(product.name || '') ? ['acid-wash' as const] : []
  return Array.from(new Set([...(primary ? [primary] : []), ...explicit, ...finish]))
}
export function productAudience(product: CatalogProduct, category?: CatalogCategory | null): Audience | null {
  if (isAudience(product.audience)) return product.audience
  const name = normalize(category?.name || '')
  if (/\b(women|womens|women s|female)\b/.test(name)) return 'women'
  if (/\b(men|mens|men s|male)\b/.test(name)) return 'men'
  if (/\bunisex\b/.test(name)) return 'unisex'
  return null
}
export function matchesAudience(value: Audience | null, filter: string) {
  return !filter || value === filter || value === 'unisex'
}
export function productHref(product: { id: string; slug?: string | null }) {
  return '/shop/' + encodeURIComponent(product.slug || product.id)
}
export function styleHref(style: Style) { return '/shop?style=' + style }
export function publishedTimestamp(product: CatalogProduct) {
  return Date.parse(product.published_at || product.created_at || '') || 0
}
export function sizeFromVariant(name: string) {
  const match = name.trim().match(/(?:^|[\s/|:-])(XXXS|XXS|XS|S|M|L|XL|XXL|XXXL|[2-9]XL)$/i)
  if (!match) return null
  const size = match[1].toUpperCase()
  return size === '2XL' ? 'XXL' : size === '3XL' ? 'XXXL' : size
}
const sizes = ['XXXS','XXS','XS','S','M','L','XL','XXL','XXXL','4XL','5XL','6XL','7XL','8XL','9XL']
export function sizeOrder(a: string, b: string) {
  const i = sizes.indexOf(sizeFromVariant(a) || a.toUpperCase())
  const j = sizes.indexOf(sizeFromVariant(b) || b.toUpperCase())
  return (i < 0 ? 100 : i) - (j < 0 ? 100 : j) || a.localeCompare(b)
}
export function parseColors(value?: string | null): { name: string; hex: string }[] {
  if (!value) return []
  if (value.trim().startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(value)
      if (Array.isArray(parsed)) return parsed.filter(c => typeof c?.name === 'string' && c.name.trim()).map(c => ({
        name: c.name.trim(), hex: /^#[0-9a-f]{3,8}$/i.test(c.hex || '') ? c.hex : '#808080'
      }))
    } catch { return [] }
  }
  return value.split(',').map(name => ({name: name.trim(), hex: '#808080'})).filter(c => c.name)
}
export function resolveStyle(style: string, legacyCategory: string, categories: CatalogCategory[]): Style | '' {
  if (isStyle(style)) return style
  // Oversized is the store's main product type, not a two-product collection.
  if (!legacyCategory || legacyCategory === 'oversized-tees') return ''
  const category = categories.find(c => c.id === legacyCategory || c.slug === legacyCategory)
  return styleForCategory(category) || ''
}
export function catalogStyleOrder(categories: CatalogCategory[]) {
  return [...STYLES].sort((a,b) => {
    const order = (key: Style) => Math.min(...categories.filter(c => styleForCategory(c) === key && typeof c.storefront_order === 'number').map(c => c.storefront_order as number), 10000)
    return order(a.id) - order(b.id)
  })
}

export const HOME_SECTIONS = [
  {id:'collections',name:'Shop by Style'},
  {id:'latest',name:'New Drops'},
  {id:'audience',name:'Shop Men / Women'},
  {id:'featured',name:'Best Sellers / Featured + Lookbook'},
  {id:'brand',name:'Oversized Campaign'},
] as const
export function normalizeHomeSections(input: unknown): string[] {
  const defaults: string[] = HOME_SECTIONS.map(section=>section.id)
  if (!Array.isArray(input)) return defaults
  return Array.from(new Set([...input.filter(id=>defaults.includes(id)), ...defaults]))
}

export type SizeMeasurement = {size:string; chest:number; length:number}
export function parseSizeMeasurements(input: string): SizeMeasurement[] {
  if (!input.trim()) return []
  const lines=input.trim().split(/\r?\n/).filter(line=>line.trim())
  if (lines.length>20) throw new Error('Enter at most 20 sizes.')
  const rows=lines.map(line=>{
    const [size,chest,length,...extra]=line.split(',').map(s=>s.trim())
    const c=Number(chest), l=Number(length)
    if(extra.length||!size||size.length>10||!Number.isFinite(c)||!Number.isFinite(l)||c<=0||l<=0||c>200||l>200) throw new Error('Use Size, Chest (in), Length (in) on each line.')
    return {size:size.toUpperCase(),chest:c,length:l}
  })
  if(new Set(rows.map(r=>r.size)).size!==rows.length) throw new Error('Each size must appear once.')
  return rows.sort((a,b)=>sizeOrder(a.size,b.size))
}
