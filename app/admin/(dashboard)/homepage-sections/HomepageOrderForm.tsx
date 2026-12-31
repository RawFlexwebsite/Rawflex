'use client'
import {useState,useActionState,useTransition} from 'react'
import {HOME_SECTIONS} from '@/lib/catalog'
import {saveHomepageOrder} from '@/actions/admin/homepage'
export default function HomepageOrderForm({initialOrder}:{initialOrder:string[]}) {
  const [order,setOrder]=useState(initialOrder)
  const [state,action]=useActionState(saveHomepageOrder,{})
  const [pending,startTransition]=useTransition()
  function move(index:number,delta:number) {
    setOrder(prev=>{const next=[...prev];const target=index+delta;if(target<0||target>=next.length)return prev;[next[index],next[target]]=[next[target],next[index]];return next})
  }
  return <form action={data=>startTransition(()=>action(data))} className="bg-panel rounded-xl border border-cream-line p-5 space-y-4">
    <input type="hidden" name="order" value={JSON.stringify(order)}/>
    {order.map((id,index)=><div className="flex items-center justify-between border border-cream-line rounded p-3 text-ink" key={id}><span>{HOME_SECTIONS.find(s=>s.id===id)?.name}</span><div className="flex gap-2"><button type="button" aria-label="Move up" disabled={index===0} onClick={()=>move(index,-1)} className="border rounded px-3 py-1 disabled:opacity-30">↑</button><button type="button" aria-label="Move down" disabled={index===order.length-1} onClick={()=>move(index,1)} className="border rounded px-3 py-1 disabled:opacity-30">↓</button></div></div>)}
    {state.error&&<p role="alert" className="text-red-500">{state.error}</p>}
    {state.success&&<p role="status" className="text-green-500">Homepage order saved.</p>}
    <button type="submit" disabled={pending} className="admin-primary-action px-4 py-2 rounded">{pending?'Saving…':'Save section order'}</button>
  </form>
}
