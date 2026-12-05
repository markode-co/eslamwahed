import { createClient } from '@/lib/supabase/server';
import type { Product } from '@/lib/types';

export async function getProducts({limit=8,term,category}:{limit?:number;term?:string;category?:string}={}): Promise<Product[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  let categoryIds:string[]|undefined;
  if(category){const result=await supabase.from('categories').select('id').eq('slug',category).eq('active',true).maybeSingle();const categoryId=result.data?.id;if(!categoryId)return [];const children=await supabase.from('categories').select('id').eq('parent_id',categoryId).eq('active',true);categoryIds=[categoryId,...(children.data??[]).map(item=>item.id)];}
  let query=supabase.from('products').select('id,name_ar,slug,short_description,price,compare_at_price,stock,image_url,images,is_featured,is_new,category:categories(name_ar,slug),brand:brands(name,slug)').eq('status','active').order('created_at',{ascending:false}).limit(limit);
  if(categoryIds)query=query.in('category_id',categoryIds);
  if(term)query=query.ilike('name_ar',`%${term.replace(/[%_\\]/g,'\\$&')}%`);
  const { data, error } = await query;
  if (error) { console.error('Product query failed:', error.message); return []; }
  return (data ?? []) as unknown as Product[];
}

export async function getCategories() {
  const supabase=await createClient();
  if(!supabase)return [];
  const {data,error}=await supabase.from('categories').select('id,name_ar,slug,position,image_url').eq('active',true).is('parent_id',null).order('position').limit(12);
  if(error){console.error('Category query failed:',error.message);return [];}
  return data??[];
}
