// Cloudflare Pages Function: nhận đơn hàng, lịch hẹn, yêu cầu tư vấn rồi báo qua Telegram. Không lưu dữ liệu khách, không ghi log nội dung.
// Hai biến đặt trong Cloudflare, không để trong mã nguồn: TELEGRAM_BOT_TOKEN (Secret), TELEGRAM_CHAT_ID (nhiều người nhận thì cách nhau dấu phẩy).
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const TEN={don:'ĐƠN HÀNG MỚI',lich:'LỊCH HẸN LẮP MỚI','tu-van':'YÊU CẦU TƯ VẤN MỚI'};
/** Bỏ ký tự điều khiển, gộp khoảng trắng, cắt độ dài: khách không giả được thêm dòng trong tin báo. */
export const sach=(s,n)=>typeof s==='string'?s.replace(/[\p{Cc}\p{Cf}\s]+/gu,' ').trim().slice(0,n):'';
export const soDt=s=>{const t=sach(s,20).replace(/[\s.\-()]/g,'');return/^(0|\+?84)\d{9}$/.test(t)?t.replace(/^\+?84/,'0'):''};
const tien=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'.')+' ₫';
export function soan(b,sp){if(!Object.hasOwn(TEN,b.loai))return null;const L=TEN[b.loai];const ten=sach(b.ten,80),sdt=soDt(b.sdt);if(!ten||!sdt)return null;const ma=/^ST[A-Z0-9]{4,8}$/.test(b.ma)?b.ma:'';const o=[L+(ma?' #'+ma:''),''];
 if(b.loai==='don'){if(!Array.isArray(b.hang)||!b.hang.length||b.hang.length>30)return null;let t=0,i=0;for(const h of b.hang){const p=sp.find(x=>x.c===h?.c),q=h?.q;if(!p||!Number.isInteger(q)||q<1||q>99)return null;const g=(p.r&&q<p.r.min?p.r.retail:p.p)*q;t+=g;o.push(`${++i}. ${p.t} x${q}: ${tien(g)}${p.nl?' (chưa gồm công lắp)':''}${p.nb?' (chưa gồm thân khoá)':''}`)}o.push(`Tạm tính: ${tien(t)}`,'')}
 const ngay=/^\d{4}-\d{2}-\d{2}$/.test(b.ngay)?b.ngay.split('-').reverse().join('/'):'';
 o.push(`Khách: ${ten}`,`SĐT: ${sdt}`);for(const [k,v] of [['Địa chỉ',sach(b.dc,160)],['Loại cửa',sach(b.cua,60)],['Khu vực',sach(b.khu,40)],['Muốn lắp',ngay&&[ngay,sach(b.gio,20)].filter(Boolean).join(', ')],['Ghi chú',sach(b.note,500)]])if(v)o.push(`${k}: ${v}`);
 return o.join('\n')}
const tg=(e,m,d)=>fetch(`https://api.telegram.org/bot${e.TELEGRAM_BOT_TOKEN}/${m}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d),signal:AbortSignal.timeout(8000)}).then(r=>r.json());
/** Mỗi địa chỉ mạng tối đa 6 lần gửi trong 10 phút. Bộ đếm nằm trong cache của Cloudflare, tự hết hạn. */
async function quaNhieu(request){try{const c=caches.default,ip=request.headers.get('cf-connecting-ip')??'';const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('suntech'+ip)))].map(x=>x.toString(16).padStart(2,'0')).join('');const k=new Request(new URL('/_dem/'+h,request.url));const n=+(await (await c.match(k))?.text()??0);if(n>=6)return true;await c.put(k,new Response(String(n+1),{headers:{'cache-control':'max-age=600'}}));return false}catch{return false}}
export async function onRequestPost({request,env}){
 if(!env.TELEGRAM_BOT_TOKEN||!env.TELEGRAM_CHAT_ID)return J({ok:false,loi:'chua-cai'},503);
 let goc='';try{goc=new URL(request.headers.get('origin')??'').host}catch{/* thiếu Origin */}
 if(goc!==new URL(request.url).host||!/^application\/json/.test(request.headers.get('content-type')??''))return J({ok:false,loi:'nguon'},403);
 let b;try{const t=await request.text();if(t.length>6000)return J({ok:false,loi:'dai'},413);b=JSON.parse(t)}catch{return J({ok:false,loi:'du-lieu'},400)}
 if(!b||typeof b!=='object')return J({ok:false,loi:'du-lieu'},400);
 // Ô bẫy: người thật không thấy ô này nên luôn để trống. Máy điền vào thì trả lời như thường nhưng không báo.
 if(b.website)return J({ok:true});
 let sp=[];if(b.loai==='don'){try{sp=await (await env.ASSETS.fetch(new URL('/data/san-pham.json',request.url))).json()}catch{return J({ok:false,loi:'gia'},502)}}
 const text=soan(b,sp);if(!text)return J({ok:false,loi:'du-lieu'},400);
 if(await quaNhieu(request))return J({ok:false,loi:'qua-nhieu'},429);
 const kq=await Promise.allSettled(env.TELEGRAM_CHAT_ID.split(',').map(id=>tg(env,'sendMessage',{chat_id:id.trim(),text,link_preview_options:{is_disabled:true}})));
 return kq.some(r=>r.status==='fulfilled'&&r.value?.ok)?J({ok:true}):J({ok:false,loi:'telegram'},502)}
/** Lúc cài đặt, khi chưa có TELEGRAM_CHAT_ID: bot nhắn lại mã cuộc chat cho người vừa nhắn cho nó. Cài xong thì phần này tự tắt. */
export async function onRequestGet({env}){if(!env.TELEGRAM_BOT_TOKEN||env.TELEGRAM_CHAT_ID)return J({ok:false},404);
 try{const u=await tg(env,'getUpdates',{});if(!u.ok)return J({ok:false,loi:'token'},502);const ids=[...new Set((u.result??[]).map(x=>x.message?.chat).filter(c=>c?.type==='private').map(c=>c.id))].slice(0,5);for(const id of ids)await tg(env,'sendMessage',{chat_id:id,text:`TELEGRAM_CHAT_ID của bạn là: ${id}`});return J({ok:true,so:ids.length})}catch{return J({ok:false,loi:'mang'},502)}}
