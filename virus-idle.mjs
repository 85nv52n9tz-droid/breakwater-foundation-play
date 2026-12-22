import {idleAtlas} from './virus-idle-atlas.mjs?v=clock-clean-2';

/** Hold a single visible selection; retire it before requesting another. */
export function createVirusIdle(mount) {
  let target = null, source = '', stop = null, rate = 1;
  return {
    update(nextTarget, nextSource, nextRate = 1) {
      if(target===nextTarget&&source===nextSource&&rate===nextRate)return;
      stop?.();
      target=nextTarget;source=nextSource;rate=nextRate;
      stop=target&&source?mount(target,source,rate):null;
    }
  };
}

export function makeIdleClock(durations) {
  let total=0;
  const ends=durations.map(ms=>total+=ms);
  return {total, frame(elapsed){
    const step=elapsed%total;
    return ends.findIndex(end=>step<end);
  }};
}

export function mountVirusIdle(poster, source, rate = 1) {
  const doc=poster.ownerDocument, win=doc.defaultView??globalThis;
  const card=poster.parentElement;
  const canvas=doc.createElement('canvas'), sheet=doc.createElement('img');
  const [width,height,columns,durations]=source.data;
  const context=canvas.getContext?.('2d');
  if(!context)return ()=>{};
  const clock=makeIdleClock(durations);
  const still=poster.getAttribute('src');
  let disposed=false, raf=0, start=null, last=-1;
  canvas.className='lab-choice-art lab-choice-motion';
  canvas.width=width;canvas.height=height;
  canvas.setAttribute('aria-hidden','true');
  sheet.alt='';
  const dispose=()=>{
    disposed=true;
    if(raf)win.cancelAnimationFrame(raf);
    canvas.remove();poster.removeAttribute('data-idle-covered');
    sheet.removeAttribute('src');
  };
  function tick(timestamp){
    raf=0;
    if(disposed)return;
    if(poster.getAttribute('src')!==still){dispose();return;}
    start??=timestamp;
    const elapsed=(timestamp-start)*rate;
    const frame=clock.frame(elapsed);
    if(frame!==last){
      context.clearRect(0,0,width,height);
      context.drawImage(sheet,(frame%columns)*width,Math.floor(frame/columns)*height,width,height,0,0,width,height);
      if(last<0){
        canvas.setAttribute('data-idle-ready','');
        poster.setAttribute('data-idle-covered','');
      }
      last=frame;
    }
    raf=win.requestAnimationFrame(tick);
  }
  sheet.addEventListener('load',()=>{
    if(disposed||sheet.naturalWidth!==width*columns||sheet.naturalHeight!==height*Math.ceil(durations.length/columns))return;
    raf=win.requestAnimationFrame(tick);
  },{once:true});
  sheet.addEventListener('error',()=>{if(!disposed){dispose();}},{once:true});
  card.insertBefore(canvas,poster.nextSibling);
  sheet.src=source.url;
  return dispose;
}

const names=['glass-worm','bastion-trojan','relay-rootkit'];
export function virusIdleSource(strain,tier) {
  return names[strain]&&Number.isInteger(tier)&&tier>=0&&tier<3
    ? sources[names[strain]+'-t'+(tier+1)]??null : null;
}
const sources=Object.fromEntries(Object.entries(idleAtlas).map(([name,data])=>[name,Object.freeze({data,url:'assets/lab/idle-atlas/'+name+'-clock-clean-2.webp'})]));
