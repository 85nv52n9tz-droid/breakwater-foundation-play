// Touch / mouse navigation must not inherit keyboard-style button outlines.
// Keep keyboard and assistive-tech activation unchanged.
(() => {
 const root=document.documentElement, set=value=>{root.dataset.inputMode=value;};
 for(const event of ['pointerdown','touchstart','mousedown']) document.addEventListener(event,()=>set('pointer'),{capture:true,passive:true});
 document.addEventListener('keydown',e=>{
  if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&(/^(Tab|Enter|Escape|Arrow| )/.test(e.key)))set('keyboard');
 },true);
})();
