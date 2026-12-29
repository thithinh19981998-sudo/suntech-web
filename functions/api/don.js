const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
export const sach=(s,n)=>typeof s==='string'?s.replace(/[\p{Cc}\p{Cf}\s]+/gu,' ').trim().slice(0,n):'';
export const soDt=s=>{const t=sach(s,20).replace(/[\s.\-()]/g,'');return/^(0|\+?84)\d{9}$/.test(t)?t.replace(/^\+?84/,'0'):''};
const tien=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'.')+' ₫';
const tg=(e,m,d)=>fetch(`https://api.telegram.org/bot${e.TELEGRAM_BOT_TOKEN}/${m}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d),signal:AbortSignal.timeout(8000)}).then(r=>r.json());
/** Mỗi địa chỉ mạng tối đa 6 lần gửi trong 10 phút. Bộ đếm nằm trong cache của Cloudflare, tự hết hạn. */
async function quaNhieu(request){try{const c=caches.default,ip=request.headers.get('cf-connecting-ip')??'';const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('suntech'+ip)))].map(x=>x.toString(16).padStart(2,'0')).join('');const k=new Request(new URL('/_dem/'+h,request.url));const n=+(await (await c.match(k))?.text()??0);if(n>=6)return true;await c.put(k,new Response(String(n+1),{headers:{'cache-control':'max-age=600'}}));return false}catch{return true}}
// Server prices always come from the deployed catalog and the matching option table.
const options={"SVT-109":[{"id":"ask","label":"Cần tư vấn phiên bản"},{"id":"gold","label":"Vàng · 6 mắt","photo":0},{"id":"silver","label":"Bạc · 4 mắt","photo":2}],"SVT-112":[{"id":"ask","label":"Chưa rõ cỡ · Cần tư vấn"},{"id":"24","label":"Thân khoá cỡ 24"},{"id":"30","label":"Thân khoá cỡ 30"},{"id":"large","label":"Thân khoá loại lớn","price":5250000}]};
const ready=(request,env)=>new URL(request.url).origin==='https://khoathongminhsuntech.com' &&
 env.SUNTECH_ORDERS==='enabled' && !!env.TELEGRAM_BOT_TOKEN && /^-?\d+$/.test(env.TELEGRAM_CHAT_ID||'');
export function onRequestGet({request,env}){return J({enabled:ready(request,env)})}
export function buildOrder(b,catalog){
 if(!Array.isArray(b?.hang)||!b.hang.length||b.hang.length>44||!/^ST[A-Z0-9]{8}$/.test(b.ma))return null;
 const name=sach(b.ten,80),phone=soDt(b.sdt);
 if(name.length<2||!phone)return null;
 const lines=['ĐƠN HÀNG SUNTECH #'+b.ma,''];let total=0;
 const seen=new Set();
 for(const item of b.hang){
  const p=catalog.find(x=>x.c===item?.c);
  if(!p||!Number.isInteger(item.q)||item.q<1||item.q>99)return null;
  const variants=options[p.c],v=variants?.find(x=>x.id===(item.v||'ask'));
  const key=p.c+':'+(v?.id||'');
  if((variants&&!v)||(!variants&&item.v)||seen.has(key))return null;
  seen.add(key);
  const price=v?.price??(p.r&&item.q<p.r.min?p.r.retail:p.p);
  const amount=price*item.q;total+=amount;
  lines.push(p.c+' · '+p.t.replace(p.c,'').trim()+(v?' · '+v.label:'')+' × '+item.q+' = '+tien(amount)+(p.nl?' (chưa gồm công lắp)':'')+(p.nb?' (chưa gồm thân khoá)':''));
 }
 lines.push('Tạm tính: '+tien(total),'Khách: '+name,'SĐT: '+phone);
 if(sach(b.dc,160))lines.push('Địa chỉ: '+sach(b.dc,160));
 if(sach(b.gc,500))lines.push('Ghi chú: '+sach(b.gc,500));
 return {total,text:lines.join('\n')};
}
export async function onRequestPost({request,env}){
 if(!ready(request,env))return J({ok:false},503);
 if(request.headers.get('origin')!==new URL(request.url).origin||request.headers.get('content-type')?.split(';')[0]!=='application/json')return J({ok:false},403);
 if(Number(request.headers.get('content-length')||0)>12000)return J({ok:false},413);
 let b;
 try{const body=await request.text();if(body.length>8000)return J({ok:false},413);b=JSON.parse(body)}catch{return J({ok:false},400)}
 if(b?.consent!==true||b.website)return J({ok:false},400);
 if(await quaNhieu(request))return J({ok:false},429);
 try{
  const asset=await env.ASSETS.fetch(new URL('/data/san-pham.json',request.url));
  if(!asset.ok)return J({ok:false},503);
  const order=buildOrder(b,await asset.json());
  if(!order||order.text.length>4000)return J({ok:false},400);
  if(order.total!==b.total)return J({ok:false},409);
  const result=await tg(env,'sendMessage',{chat_id:env.TELEGRAM_CHAT_ID,text:order.text,link_preview_options:{is_disabled:true}});
  return result.ok===true&&result.result?.message_id?J({ok:true,ma:b.ma}):J({ok:false},502);
 }catch{return J({ok:false},502)}
}
