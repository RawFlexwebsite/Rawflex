'use client'
import React, { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import { productLoaderFor } from '@/lib/cloudinaryImage'
import { productHref, sizeFromVariant, sizeOrder, type Style } from '@/lib/catalog'

type Product = {
  id:string; slug?:string; name:string; price:number; oldPrice?:number|null; image_url:string; styles:Style[];
  category_name:string; badge?:string; colors:{name:string;hex:string}[];
  variants:{name:string;stock:number;price:number}[]; published:number
}
type Category = {id:Style;name:string}
function handleImageError(event: React.SyntheticEvent<HTMLImageElement>) {
  const img=event.currentTarget
  if (!img.src.endsWith('/image.png')) {img.onerror=null;img.src='/image.png'}
}
const money=(value:number)=>'₹'+value.toLocaleString('en-IN')

export default function ShopGrid({initialProducts,categories,selectedCategory}:{
  initialProducts:Product[]; categories:Category[]; selectedCategory:string
}) {
  const [style,setStyle]=useState(selectedCategory)
  const router=useRouter()
  useEffect(()=>setStyle(selectedCategory),[selectedCategory])
  const changeStyle=(value:string)=>{
    setStyle(value)
    const params = new URLSearchParams(window.location.search)
    params.delete('category')
    if(value) params.set('style',value); else params.delete('style')
    router.replace('/shop'+(params.size?'?'+params.toString():''),{scroll:false})
  }
  const [size,setSize]=useState('')
  const [color,setColor]=useState('')
  const [sort,setSort]=useState('featured')
  const [mobileOpen,setMobileOpen]=useState(false)
  const prices=initialProducts.flatMap(p=>p.variants.filter(v=>v.stock>0 && Number.isFinite(v.price)).map(v=>v.price).concat(p.price)).filter(Number.isFinite)
  const min=Math.floor(Math.min(...prices, ...(!prices.length?[0]:[]))/100)*100
  const max=Math.max(min+100,Math.ceil(Math.max(...prices, ...(!prices.length?[1500]:[]))/100)*100)
  const [maxPrice,setMaxPrice]=useState(max)
  const sizes=Array.from(new Set(initialProducts.flatMap(p=>p.variants.filter(v=>v.stock>0).map(v=>sizeFromVariant(v.name)).filter((s):s is string=>!!s)))).sort(sizeOrder)
  const colors=Array.from(new Map(initialProducts.flatMap(p=>p.colors).map(c=>[c.name.toLowerCase(),c])).values())
  const hasMatchingVariant=(p:Product) => {
    if (color && !p.colors.some(c=>c.name.toLowerCase()===color)) return false
    if (!size && !color && maxPrice===max) return p.price<=maxPrice
    if (!p.variants.length) return !size && p.price<=maxPrice
    return p.variants.some(v=>{
      if (v.stock<=0 || v.price>maxPrice || (size && sizeFromVariant(v.name)!==size)) return false
      if (!color) return true
      const namedColors=p.colors.map(c=>c.name.toLowerCase()).sort((a,b)=>b.length-a.length)
      const variant=v.name.toLowerCase().trim()
      const scoped=namedColors.find(c=>variant===c || [' ','-','/','|',':'].some(sep=>variant.startsWith(c+sep)))
      return !scoped || scoped===color
    })
  }
  const filtered=initialProducts.filter(p=>(!style||p.styles.includes(style as Style))&&hasMatchingVariant(p))
  if(sort==='low') filtered.sort((a,b)=>a.price-b.price)
  if(sort==='high') filtered.sort((a,b)=>b.price-a.price)
  if(sort==='new') filtered.sort((a,b)=>b.published-a.published)
  const clear=()=>{changeStyle('');setSize('');setColor('');setMaxPrice(max);setSort('featured')}
  const active=Boolean(style||size||color||maxPrice!==max)
  const filters=(
    <div className="space-y-6">
      <div className="flex justify-between items-center"><h2 className="font-display font-semibold text-lg text-white">Filters</h2><button type="button" onClick={clear} className="text-sm text-[#D4A82C]">Clear all</button></div>
      <fieldset className="space-y-3"><legend className="text-white font-semibold mb-3">Style</legend>
        {[{id:'',name:'All Styles'},...categories].map(c=><label className="flex gap-2 items-center text-white/80 text-sm cursor-pointer" key={c.id}><input type="radio" name="style" value={c.id} checked={style===c.id} onChange={()=>changeStyle(c.id)} className="accent-[#D4A82C]"/>{c.name}</label>)}
      </fieldset>
      {sizes.length>0&&<fieldset><legend className="text-white font-semibold mb-3">Available size</legend><div className="flex flex-wrap gap-2">{sizes.map(s=><button type="button" key={s} aria-pressed={size===s} onClick={()=>setSize(size===s?'':s)} className={`px-3 py-2 border rounded text-sm ${size===s?'bg-[#D4A82C] text-black border-[#D4A82C]':'border-white/20 text-white'}`}>{s}</button>)}</div></fieldset>}
      {colors.length>0&&<fieldset className="space-y-2"><legend className="text-white font-semibold mb-3">Colour</legend>{colors.map(c=><label key={c.name} className="flex items-center gap-2 text-white/80 text-sm"><input type="radio" name="color" checked={color===c.name.toLowerCase()} onChange={()=>setColor(c.name.toLowerCase())} className="accent-[#D4A82C]"/><span className="w-4 h-4 rounded-full border border-white/30" style={{backgroundColor:c.hex}}/>{c.name}</label>)}{color&&<button type="button" onClick={()=>setColor('')} className="text-sm text-[#D4A82C]">Any colour</button>}</fieldset>}
      <div><label className="text-white font-semibold block mb-2" htmlFor="max-price">Max price: {money(maxPrice)}</label><input id="max-price" type="range" min={min} max={max} value={maxPrice} step={1} onChange={e=>setMaxPrice(Number(e.target.value))} className="w-full accent-[#D4A82C]"/><div className="flex justify-between text-xs text-white/60"><span>{money(min)}</span><span>{money(max)}</span></div></div>
    </div>
  )
  return <div className="grid lg:grid-cols-[220px_1fr] gap-6 lg:gap-8">
    <aside className="hidden lg:block self-start sticky top-[130px] rounded-md border border-white/10 bg-[#151515] p-5">{!mobileOpen&&filters}</aside>
    {mobileOpen&&<div className="fixed inset-0 z-[100000] bg-black/75 lg:hidden" onClick={()=>setMobileOpen(false)}><div role="dialog" aria-modal="true" aria-label="Product filters" className="h-full w-[86%] max-w-sm bg-[#151515] p-5 overflow-y-auto" onClick={e=>e.stopPropagation()}><div className="flex justify-end mb-3"><button type="button" onClick={()=>setMobileOpen(false)} className="text-white px-3 py-2 border border-white/20 rounded">Close</button></div>{filters}<button type="button" onClick={()=>setMobileOpen(false)} className="mt-6 w-full py-3 rounded bg-[#D4A82C] text-black font-bold">Show {filtered.length} products</button></div></div>}
    <section className="min-w-0">
      <div className="flex flex-wrap gap-3 items-center justify-between pb-4 mb-5 border-b border-white/10">
        <p className="text-white/75 text-sm" aria-live="polite">{filtered.length} {filtered.length===1?'product':'products'}{active?' · Filtered':''}</p>
        <div className="flex gap-2 items-center"><button type="button" onClick={()=>setMobileOpen(true)} className="lg:hidden border border-white/20 rounded px-3 py-2 text-white text-sm">Filters</button><select aria-label="Sort products" value={sort} onChange={e=>setSort(e.target.value)} className="bg-[#151515] border border-white/20 rounded px-2 py-2 text-white text-sm"><option value="featured">Featured</option><option value="new">Newest</option><option value="low">Price: Low to High</option><option value="high">Price: High to Low</option></select></div>
      </div>
      {filtered.length===0?<div className="text-center py-16 text-white/70"><p>No products match your selection.</p><button type="button" onClick={clear} className="mt-3 text-[#D4A82C]">Clear filters</button><Link href="/shop" className="block mt-3 underline">Shop all tees</Link></div>:
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-5">
          {filtered.map((p,index)=><article key={p.id} className="group overflow-hidden rounded-md bg-[#151515] border border-white/10">
            <Link href={productHref(p)} className="relative block aspect-[3/4] overflow-hidden bg-[#222]">
              <Image src={p.image_url} alt={p.name} fill loader={productLoaderFor(p.image_url)} sizes="(min-width:1280px) 20vw,(min-width:768px) 33vw,50vw" priority={index<4} onError={handleImageError} className="object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"/>
              {p.badge&&<span className="absolute top-2 left-2 bg-[#D4A82C] text-black text-[10px] font-bold uppercase px-2 py-1">{p.badge}</span>}
            </Link>
            <div className="p-3 space-y-2">
              <Link href={productHref(p)} className="block min-h-[2.5rem] text-sm font-semibold text-white line-clamp-2">{p.name}</Link>
              {p.colors.length>0&&<div className="flex gap-1.5 flex-wrap">{p.colors.slice(0,5).map(c=><span key={c.name} title={c.name} className="w-3 h-3 rounded-full border border-white/35" style={{backgroundColor:c.hex}}/>)}</div>}
              <p className="flex flex-wrap gap-2 items-baseline text-white font-bold">{money(p.price)}{p.oldPrice&&p.oldPrice>p.price?<span className="text-white/45 line-through text-xs font-normal">{money(p.oldPrice)}</span>:null}</p>
              <Link href={productHref(p)} className="block border border-white/25 hover:border-[#D4A82C] text-white text-center text-xs md:text-sm rounded py-2.5 font-semibold">Choose size</Link>
            </div>
          </article>)}
        </div>
      }
    </section>
  </div>
}
