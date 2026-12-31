import Header from '@/components/Header'
import Footer from '@/components/Footer'
import ShopGrid from './_components/ShopGrid'
import { getStorefrontCatalog, getBestSellerIds } from '@/lib/storefrontCatalog'
import { AUDIENCES, STYLES, matchesAudience, resolveStyle } from '@/lib/catalog'

type SearchParams = { category?: string; style?: string; audience?: string; search?: string; featured?: string; drop?: string }

function heading(params: SearchParams, style: string) {
  if (params.search) return 'Search Results'
  if (params.drop === 'latest') return 'New Drops'
  if (params.drop === 'best') return 'Best Sellers'
  if (params.featured === 'true') return 'Featured Tees'
  const audience = params.audience === 'men' ? "Men’s" : params.audience === 'women' ? "Women’s" : ''
  return [audience, STYLES.find(s => s.id === style)?.name || 'Oversized Tees'].filter(Boolean).join(' ')
}
export async function generateMetadata({searchParams}: {searchParams: Promise<SearchParams>}) {
  const params = await searchParams
  const style = STYLES.find(s => s.id === params.style)
  return {title: heading(params, style?.id || '') + ' | RAWFLEX', description: style?.description || 'Shop RAWFLEX premium oversized T-shirts.', robots: params.search ? {index:false,follow:true} : undefined}
}

export default async function ShopPage({searchParams}: {searchParams: Promise<SearchParams>}) {
  const params = await searchParams
  const {products, categories, styles} = await getStorefrontCatalog()
  const selectedStyle = resolveStyle(params.style || '', params.category || '', categories)
  const audience = AUDIENCES.includes(params.audience as any) ? params.audience! : ''
  const search = (params.search || '').trim().toLowerCase()
  let results = products.filter(p => matchesAudience(p.audience,audience) && (!search || [p.name,p.category_name,...p.colors.map(c=>c.name)].join(' ').toLowerCase().includes(search)))
  if (params.drop === 'latest') results = results.slice(0,12)
  if (params.drop === 'best') {
    const rank = await getBestSellerIds()
    results = results.filter(p=>rank.includes(p.id)).sort((a,b)=>rank.indexOf(a.id)-rank.indexOf(b.id))
  }
  if (params.featured === 'true') results = results.filter(p=>p.is_featured)
  const title = heading(params,selectedStyle)
  return (
    <>
      <Header/>
      <main className="min-h-screen bg-[#090909] pt-[108px] md:pt-[120px]">
        <section className="border-b border-white/10 px-5 py-9 md:py-12 text-center">
          <h1 className="font-display text-3xl md:text-5xl font-bold text-white">{title}</h1>
          <p className="mt-3 text-white/65 text-sm md:text-base">
            {search ? 'Results for “' + params.search + '”' : STYLES.find(s=>s.id===selectedStyle)?.description || 'Premium oversized T-shirts by RAWFLEX.'}
          </p>
        </section>
        <div className="max-w-wrap mx-auto px-4 md:px-8 py-8 md:py-12">
          <ShopGrid key={JSON.stringify([params.audience,params.drop,params.featured,params.search])} initialProducts={results} categories={styles} selectedCategory={selectedStyle}/>
        </div>
      </main>
      <Footer/>
    </>
  )
}
