/* Approved current Breakwater refit. Before is restricted to the historical comparison frame. No save keys touched. */
(function(){
 let before=false;
 try {
  let w=window, isComparison=false, selected;
  for(;;){
    const loc=new URL(w.location.href);
    if(selected===undefined&&loc.searchParams.has('ui'))selected=loc.searchParams.get('ui');
    if(w!==window&&loc.pathname.endsWith('/review.html'))isComparison=true;
    if(w===w.parent)break;
    w=w.parent;
  }
  before=isComparison&&selected==='before';
 }catch(e){before=false;}
 if(before)return;
 const root=new URL('.',document.currentScript.src);
 document.documentElement.classList.add('current-refit');
 for(const f of ['steel.css','station.css','field.css','economy-v23.css']){
  const link=document.createElement('link');link.rel='stylesheet';link.href=new URL(f,root).href;document.head.append(link);
 }
})();
