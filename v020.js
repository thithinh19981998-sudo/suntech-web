(()=>{
const strip=document.querySelector('[data-strip]'),controls=document.querySelector('.v-controls'),thumbs=[...document.querySelectorAll('[data-th]')];
if(!strip||!controls||thumbs.length<2)return;
const text=controls.querySelector('span'),bar=thumbs[0].closest('ul');
let current=0;
function jump(step){thumbs[(current+step+thumbs.length)%thumbs.length].click()}
controls.querySelector('[data-prev]').onclick=()=>jump(-1);
controls.querySelector('[data-next]').onclick=()=>jump(1);
strip.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();jump(e.key==='ArrowLeft'?-1:1)}});
strip.addEventListener('scroll',()=>{
const n=Math.round(strip.scrollLeft/strip.clientWidth);
if(n===current||!thumbs[n])return;
current=n;text.textContent=(n+1)+' / '+thumbs.length;
let rect=thumbs[n].getBoundingClientRect(),box=bar.getBoundingClientRect();
if(rect.left<box.left||rect.right>box.right)bar.scrollLeft+=rect.left-box.left-(box.width-rect.width)/2;
},{passive:true});
controls.hidden=false;
})();
