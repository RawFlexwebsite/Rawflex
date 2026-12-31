import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { styleHref,type Style } from '@/lib/catalog'
type Category = {id:Style;name:string;image_url:string;description?:string;count:number}
export default function Categories({categories=[]}:{categories?:Category[]}) {
  if (!categories.length) return null
  return <section id="categories" className="bg-[#090909] py-10 md:py-16">
    <div className="max-w-wrap mx-auto px-4 md:px-8">
      <div className="flex items-center justify-between mb-5 md:mb-7">
        <h2 className="font-display font-bold text-2xl md:text-4xl uppercase text-white">Shop by Style</h2>
        <Link href="/shop" className="text-[#D4A82C] text-xs md:text-sm font-semibold">View all →</Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-5">
        {categories.slice(0,4).map(cat=><Link key={cat.id} href={styleHref(cat.id)} className="group relative block aspect-[4/5] overflow-hidden rounded-md border border-white/10 bg-[#151515]">
          <Image src={cat.image_url} alt={cat.name} fill sizes="(min-width:768px) 25vw,50vw" className="object-cover object-center group-hover:scale-105 transition-transform duration-300"/>
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent"/>
          <div className="absolute inset-x-0 bottom-0 flex justify-between items-center px-3 py-4 md:p-5">
            <h3 className="font-display font-bold text-white text-sm md:text-xl">{cat.name}</h3><ArrowUpRight className="w-5 h-5 text-[#D4A82C] shrink-0"/>
          </div>
        </Link>)}
      </div>
    </div>
  </section>
}
