import test from 'node:test'
import assert from 'node:assert/strict'
import {styleForCategory,productStyles,productAudience,matchesAudience,resolveStyle,productHref,sizeOrder,parseColors,publishedTimestamp,catalogStyleOrder} from '../lib/catalog.ts'

const gym = {id:'gym-collection',name:"MEN'S GYM COLLECTION"}
const graphics = {id:'new-drops',name:'GRAPHICS',slug:'graphics'}
test('legacy IDs do not override visible category names',()=>{
  assert.equal(styleForCategory(graphics),'graphic')
  assert.equal(resolveStyle('', 'new-drops', [graphics]),'graphic')
  assert.equal(resolveStyle('gym','new-drops',[graphics]),'gym')
  assert.equal(resolveStyle('', 'oversized-tees', []),'')
})
test('collections overlap without duplicate product records',()=>{
  assert.deepEqual(productStyles({name:'Acid Wash Tee', collection_keys:['graphic','gym']},gym),['gym','graphic','acid-wash'])
  assert.deepEqual(productStyles({collection_keys:['acid-wash']},graphics),['graphic','acid-wash'])
})
test('audience only uses explicit assignment or explicit audience category',()=>{
  assert.equal(productAudience({},gym),'men')
  assert.equal(productAudience({},graphics),null)
  assert.equal(productAudience({audience:'women'},gym),'women')
  assert.equal(matchesAudience('unisex','women'),true)
  assert.equal(matchesAudience(null,'men'),false)
})
test('canonical links, sizes and color handling',()=>{
  assert.equal(productHref({id:'p6',slug:'rawflex-signature'}),'/shop/rawflex-signature')
  assert.deepEqual(['XL','Black - M','S','L','XXL'].sort(sizeOrder),['S','Black - M','L','XL','XXL'])
  assert.deepEqual(parseColors('[{"name":"Black","hex":"#000000"}]'),[{name:'Black',hex:'#000000'}])
  assert.deepEqual(parseColors('[broken'),[])
})
test('first publication and admin collection ordering',()=>{
  assert.equal(publishedTimestamp({published_at:'2026-10-01',created_at:'2025-01-01'}),Date.parse('2026-10-01'))
  assert.equal(catalogStyleOrder([{...graphics,storefront_order:0}])[0].id,'graphic')
})

import {normalizeHomeSections,parseSizeMeasurements} from '../lib/catalog.ts'
test('homepage order remains complete and deduplicated',()=>{
 assert.deepEqual(normalizeHomeSections(['latest','latest','unknown']),['latest','collections','audience','featured','brand'])
})
test('size table requires explicit valid measurements',()=>{
 assert.deepEqual(parseSizeMeasurements('M,44,29.5\nS,42,28.5'),[{size:'S',chest:42,length:28.5},{size:'M',chest:44,length:29.5}])
 assert.throws(()=>parseSizeMeasurements('M,-1,29'))
 assert.throws(()=>parseSizeMeasurements('M,44,29\nM,44,29'))
})
