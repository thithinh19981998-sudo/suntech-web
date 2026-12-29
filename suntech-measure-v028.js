(()=>{
 'use strict';
 const demo=location.hostname==='preview-v028.khoathongminhsuntech.pages.dev';
 const live=location.hostname==='khoathongminhsuntech.com';
 const container=''; // Supply the verified public GTM ID before release. Use a separate, sanitized data layer.
 const key='sun28events', choice='sun28choice';
 if(!demo&&!(live&&/^GTM-[A-Z0-9]{5,}$/.test(container)))return;
 const labels={page_view:'Xem trang',view_item_list:'Xem danh sách',select_item:'Chọn sản phẩm',view_item:'Xem chi tiết',compare_product:'Chọn so sánh',search:'Tìm kiếm',advisor_result:'Xem tư vấn',add_to_cart:'Thêm vào giỏ',begin_checkout:'Soạn đơn',click_phone:'Bấm gọi',click_zalo:'Bấm Zalo'};
 const read=(store,k,fallback)=>{try{return JSON.parse(store.getItem(k))??fallback}catch{return fallback}};
 const write=(store,k,v)=>{try{store.setItem(k,JSON.stringify(v))}catch{}};
 let events=demo?read(sessionStorage,key,[]):[],active=demo;
 if(!Array.isArray(events))events=[];
 const host=document.createElement('aside');
 document.body.append(host);
 const ui=host.attachShadow({mode:'open'});
 ui.innerHTML=`<style>
 :host{font:14px/1.45 system-ui;color:#142937}
 *{box-sizing:border-box}button{font:inherit;font-weight:600;color:inherit;background:#edf2f5;border:0;border-radius:12px;cursor:pointer;padding:10px 14px;min-height:44px}
 button:focus-visible{outline:3px solid #36acc7}
 .open,section{position:fixed;z-index:2147483600;right:14px;bottom:calc(86px + env(safe-area-inset-bottom));box-shadow:0 5px 30px #12334530}
 .open,.yes{background:#12384a;color:white}.open{border-radius:32px;font-size:13px;max-width:90vw}
 section{background:white;border-radius:18px;border:1px solid #d7e3e9;padding:18px;width:min(366px,calc(100vw - 28px));max-height:calc(100dvh - 120px);overflow:auto}
 h2{font-size:19px;line-height:1.2;margin:4px 0 10px}p{margin:8px 0 14px;color:#435967}
 small{font-size:11px;font-weight:700;color:#096957;letter-spacing:1px}
 nav,li{display:flex;justify-content:space-between;align-items:center;gap:8px}
 ol{margin:12px 0;padding:0;list-style:none}li{border-top:1px solid #e6eef2;padding:9px 0;font-size:13px}
 span{font-variant-numeric:tabular-nums;font-size:12px;color:#536b7a;text-align:right}
 [hidden]{display:none!important}</style>
 <button class="open" aria-expanded="false"></button>
 <section hidden aria-label="Đo lường SUNTECH"><small>SUNTECH · ${demo?'THỬ NGHIỆM':'QUYỀN RIÊNG TƯ'}</small>
 <h2>${demo?'Thao tác đã ghi nhận':'Cho phép đo lường?'}</h2>
 <p>${demo?'Chỉ lưu trong tab này. Cuộc gọi và Zalo được mô phỏng. Không gửi dữ liệu cho Google hoặc Meta.':'Nếu đồng ý, Google và Meta có thể sử dụng cookie để đo lượt xem, tương tác và hiệu quả quảng cáo. Bạn có thể đổi lựa chọn bất cứ lúc nào.'}</p>
 <ol></ol><nav><button class="no">${demo?'Xoá lịch sử':'Từ chối'}</button><button class="yes">${demo?'Đóng':'Đồng ý'}</button></nav></section>`;
 const q=s=>ui.querySelector(s),toggle=q('.open'),panel=q('section');
 function open(v){panel.hidden=!v;toggle.hidden=v;toggle.setAttribute('aria-expanded',String(v));if(v)q('.yes').focus();else toggle.focus({preventScroll:true})}
 function render(){
  toggle.textContent=demo?'Thử nghiệm · '+events.length:'Quyền riêng tư';
  if(!demo)return;
  q('ol').replaceChildren(...events.slice(-12).reverse().map(x=>{
   const li=document.createElement('li'),detail=document.createElement('span');
   li.textContent=labels[x.event];detail.textContent=[x.items?.[0]?.item_id,x.value?x.value.toLocaleString('vi-VN')+' ₫':'',x.time].filter(Boolean).join(' · ');
   li.append(detail);return li;
  }));
 }
 toggle.onclick=()=>open(true);
 ui.addEventListener('keydown',e=>{if(e.key==='Escape')open(false)});
 q('.no').onclick=()=>{
  if(demo){events=[];write(sessionStorage,key,events);render();return}
  write(localStorage,choice,false);open(false);if(active)location.reload();
 };
 q('.yes').onclick=()=>{open(false);if(!demo&&!active){write(localStorage,choice,true);start()}};
 function emit(raw){
  if(!active||!raw||!Object.hasOwn(labels,raw.event))return;
  const clean={event:raw.event};
  for(const k of ['value','matched','to_check','search_results'])if(Number.isSafeInteger(raw[k])&&raw[k]>=0)clean[k]=raw[k];
  if(raw.currency==='VND')clean.currency='VND';
  if(Array.isArray(raw.items))clean.items=raw.items.filter(x=>/^(SVT|SDT|SPK)-[0-9]{1,4}$/.test(x?.item_id)).map(x=>{
   const item={item_id:x.item_id};for(const k of ['price','quantity'])if(Number.isSafeInteger(x[k])&&x[k]>0)item[k]=x[k];return item;
  });
  if(demo){
   clean.time=new Date().toTimeString().slice(0,8);events.push(clean);events=events.slice(-100);write(sessionStorage,key,events);render();
   if(['click_phone','click_zalo'].includes(clean.event))open(true);
  }else{
   window.sunLayer.push({ecommerce:null});
   const {items,value,currency,...other}=clean;
   window.sunLayer.push({...other,event:'sun_'+raw.event,...(items?{ecommerce:{items,value,currency}}:{})});
  }
 }
 function start(){
  if(!demo){
   active=true;window.sunLayer=[{'gtm.start':Date.now(),event:'gtm.js'}];
   const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id='+container+'&l=sunLayer';document.head.append(s);
  }
  emit({event:'page_view'});
 }
 render();
 if(demo||read(localStorage,choice,null)===true)start();
 else if(read(localStorage,choice,null)===null)open(true);
 const layer=window.dataLayer??=[];
 layer.forEach(emit);
 const push=layer.push;
 layer.push=function(...batch){const n=push.apply(this,batch);batch.forEach(emit);return n};
 document.addEventListener('click',e=>{
  const link=e.target.closest?.('a[href]');if(!link)return;
  const type=link.protocol==='tel:'?'click_phone':link.hostname==='zalo.me'?'click_zalo':'';
  if(!type)return;
  if(demo){e.preventDefault();e.stopImmediatePropagation();emit({event:type})}
  else if(!link.hasAttribute('data-ev')&&!link.hasAttribute('data-send'))emit({event:type});
 },true);
})();
