export async function onRequest({request,next}){
 const response=await next();
 if(request.method!=='GET'||!response.headers.get('content-type')?.includes('text/html')||response.status!==200)return response;
 return new HTMLRewriter().on('head',{element(e){
  e.append('<script defer src="/suntech-measure-v028.js"></script>',{html:true});
 }}).transform(response);
}
