/* Mount-only Hangar tab for the new private full-game VICE integration.
   Replay art is the approved Codex cinematic, not a map-facing simulation. */
;(function (w, d) {
  'use strict';
  const thisScript = d.currentScript;
  const packageURL = thisScript && thisScript.src ? thisScript.src : d.baseURI;
  const active = new WeakMap();
  let counter = 0;
  const surfaces = Object.freeze({
    shield: {label:'Shield', name:'Shield emitter housing', text:'Inspect the brass-fitted emitter housing near the nose. Shield capacity and upgrades are not connected in this bay.', x:77, y:64},
    hull: {label:'Hull', name:'Armour panels & canopy seal', text:'Inspect the blue armour seams and canopy gasket above the forward fuselage. This inspection does not repair or modify the ship.', x:49, y:60},
    weapons: {label:'Weapons', name:'Starboard wing rail', text:'Inspect the starboard retention rail on the near wing. Weapon loadout stays unchanged.', x:65, y:71},
    systems: {label:'Systems', name:'Reactor & diagnostic conduits', text:'Inspect the rear systems and diagnostic lines. System readings are visual only in this bay.', x:31, y:66}
  });
  const fmt = value => {
    const n = !Number.isFinite(value) || value < 0 ? 0 : Math.floor(value);
    return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  };
  function node(tag, attr, content) {
    const el = d.createElement(tag);
    for (const [k,v] of Object.entries(attr || {})) {
      if (k === 'class') el.className = v;
      else el.setAttribute(k,v);
    }
    if (content != null) el.textContent = content;
    return el;
  }
  w.viceMountBreakwaterHangar = function viceMountBreakwaterHangar(mount, options) {
    if (!mount || typeof mount.appendChild !== 'function') throw new TypeError('A Hangar tab container is required.');
    if (active.has(mount)) active.get(mount)();
    options = options || {};
    const base = options.assetBase ? new URL(options.assetBase, d.baseURI) : new URL('hangar-assets/', packageURL);
    const url = name => new URL(name, base).href;
    const k = ++counter, id = 'bw-hangar-' + k;
    const query = typeof w.matchMedia === 'function' ? w.matchMedia('(prefers-reduced-motion: reduce)') : null;
    let disposed = false, pendingAutoplay = false, generation = 0, phase = 'docked', selected = null, seenError = false, resetOnMetadata=false;
    const listeners = [];
    const listen = (element, name, fn) => {
      element.addEventListener(name,fn);
      listeners.push(() => element.removeEventListener(name,fn));
    };
    const section = node('section',{class:'vbh vbh--fullscreen', 'aria-labelledby':id+'-title','data-state':'docked'});
    const header = node('div',{class:'vbh__header'});
    const titling = node('div');
    titling.append(node('p',{class:'vbh__kicker'},'VICE / BREAKWATER BAY 01'),
      node('h2',{class:'vbh__title',id:id+'-title'},'Weathered Hangar'));
    const back = node('button',{class:'vbh__back',type:'button','aria-label':'Return from Hangar'},'‹ Back');
    listen(back,'click',()=>{
      if(disposed)return;
      if(typeof options.onBack==='function'){options.onBack();return;}
      mount.dispatchEvent(new CustomEvent('vice:hangar-back',{bubbles:true,cancelable:true}));
    });
    header.append(back,titling,node('span',{class:'vbh__badge'},'REDWING'));
    const backdrop = node('div',{class:'vbh__backdrop','aria-hidden':'true'});
    backdrop.append(node('img',{src:url(options.posterFile||'redwing-docked.jpg'),alt:'',decoding:'async'}));
    const stage = node('div',{class:'vbh__stage'});
    const scene = node('div',{class:'vbh__scene'});
    const poster = node('img',{class:'vbh__poster',src:url(options.posterFile||'redwing-docked.jpg'),width:'540',height:'675',alt:'Blue-and-brass Redwing docked in the weathered Breakwater Hangar',decoding:'async'});
    const media = node('video',{class:'vbh__media',preload:'metadata',muted:'',playsinline:'','aria-label':'Redwing arrival replay'});
    media.muted = true;
    media.defaultMuted = true;
    media.playsInline = true;
    media.hidden = false;
    const source = node('source',{src:url(options.mediaFile||'redwing-arrival.mp4'),type:'video/mp4'});
    media.append(source);
    const pins = node('div',{class:'vbh__pins','aria-label':'Docked Redwing hotspots'});
    const controls = node('div',{class:'vbh__controls'});
    const status = node('p',{class:'vbh__status','aria-live':'polite',id:id+'-status'},'Docked · bay sealed');
    const headline = node('div',{class:'vbh__headline'});
    headline.append(status,node('span',{class:'vbh__tag'},'Arrival replay'));
    const actions = node('div',{class:'vbh__actions'});
    const replay = node('button',{class:'vbh__primary',type:'button'},'Replay arrival');
    const pause = node('button',{class:'vbh__button',type:'button',hidden:''},'Pause');
    actions.append(replay,pause);
    const scrubbing = node('div',{class:'vbh__scrub'});
    const seek = node('input',{class:'vbh__seek',type:'range',min:'0',max:'12',step:'0.05',value:'12','aria-label':'Arrival timeline'});
    seek.disabled = true;
    const timer = node('span',{class:'vbh__timer','aria-hidden':'true'},'0:12 / 0:12');
    scrubbing.append(seek,timer);
    controls.append(headline,actions,scrubbing);
    const panel = node('div',{class:'vbh__inspection'});
    const group = node('div',{class:'vbh__inspect-actions',role:'group','aria-label':'Redwing inspection controls'});
    const description = node('p',{class:'vbh__description','aria-live':'polite',id:id+'-details'},'Select a ship area to inspect the docked Redwing.');
    const each = [];
    let i = 0;
    for (const [key,point] of Object.entries(surfaces)) {
      const pin = node('button',{class:'vbh__pin',type:'button','aria-label':'Inspect '+point.label,'aria-pressed':'false',title:point.label,'aria-controls':id+'-details'},String(++i).padStart(2,'0'));
      pin.style.setProperty('--pin-x',point.x+'%');pin.style.setProperty('--pin-y',point.y+'%');
      const text = node('button',{class:'vbh__button',type:'button','aria-pressed':'false','aria-controls':id+'-details'},point.label);
      each.push([key,pin,text]);pins.append(pin);group.append(text);
      listen(pin,'click',()=>inspect(key));listen(text,'click',()=>inspect(key));
    }
    panel.append(group,description);
    const foot = node('p',{class:'vbh__foot'},'Cinematic replay and ship inspection. Does not change deployments, traffic or ship stats.');
    scene.append(media,poster,pins);stage.append(scene);
    const dockPanel = node('div',{class:'vbh__dock'});dockPanel.append(controls,panel,foot);
    section.append(backdrop,header,stage,dockPanel);mount.appendChild(section);

    function setState(next, message) {
      phase = next;
      section.dataset.state=phase;
      if (message && status.textContent!==message) status.textContent=message;
      const docked = phase==='docked'||phase==='inspection'||phase==='error';
      poster.hidden=!docked;
      // Keep the video in the in-view layout even under the docked still: Safari
      // suppresses otherwise eligible muted autoplay when its media box is display:none.
      media.setAttribute('aria-hidden',String(docked));
      pins.hidden=!docked;
      pause.hidden=docked;
      pause.textContent=phase==='playing'?'Pause':'Continue';
    }
    function duration(){return Number.isFinite(media.duration)&&media.duration>0?media.duration:12;}
    function updateTime(value) {
      const n = Math.max(0,Math.min(duration(),Number(value)||0));
      seek.value=String(n);
      seek.setAttribute('aria-valuetext',fmt(n)+' of '+fmt(duration()));
      timer.textContent=fmt(n)+' / '+fmt(duration());
    }
    function clear() {
      selected = null;
      each.forEach(([,pin,t])=>{pin.setAttribute('aria-pressed','false');t.setAttribute('aria-pressed','false');});
      description.textContent='Select a ship area to inspect the docked Redwing.';
    }
    function inspect(key) {
      const point = surfaces[key];
      if (!point||disposed) return;
      pendingAutoplay=false;
      generation++;
      if (!media.paused) media.pause();
      setState('inspection','Docked · inspection');
      if (media.readyState>=1) {try{media.currentTime=Math.max(0,duration()-.055);}catch{}}
      updateTime(duration());
      selected=key;
      each.forEach(([name,pin,t])=>{pin.setAttribute('aria-pressed',String(key===name));t.setAttribute('aria-pressed',String(key===name));});
      description.replaceChildren(node('strong',{},point.name+'. '),d.createTextNode(point.text));
    }
    function stopAutomatic() {
      if (!query?.matches || !pendingAutoplay) return;
      pendingAutoplay=false;generation++;
      if (!media.paused)media.pause();
      setState('docked','Docked · bay sealed');
      updateTime(duration());
    }
    function play(fromStart, autoplay) {
      if (disposed || (autoplay && query?.matches)) return;
      if (seenError) {seenError=false;media.load();}
      const attempt=++generation;
      pendingAutoplay=!!autoplay;
      if(fromStart) {
        clear();
        resetOnMetadata=media.readyState<1;
        try{media.currentTime=0;}catch{resetOnMetadata=true;}
        updateTime(0);
      }
      if (!autoplay) setState('playing','Arrival underway');
      // Start directly in the click activation, never behind an awaited load/seek.
      // If WebKit cannot accept a seek before metadata, time zero is applied there.
      let promise;
      try { promise=media.play(); }
      catch { setState('paused','Tap Continue to play the arrival');return; }
      if (promise && typeof promise.catch==='function') promise.catch(()=>{
        if(disposed||attempt!==generation||seenError) return;
        pendingAutoplay=false;
        if (autoplay) {setState('docked','Docked · bay sealed');updateTime(duration());}
        else setState('paused','Tap Continue to play the arrival');
      });
    }
    function dock(message) {
      pendingAutoplay=false;
      setState('docked',message||'Docked · bay sealed');
      updateTime(duration());
    }
    listen(media,'loadedmetadata',()=>{
      if(resetOnMetadata){resetOnMetadata=false;try{media.currentTime=0;}catch{}}
      seek.max=String(duration());
      seek.disabled=false;
      updateTime(phase==='docked'||phase==='inspection'?duration():media.currentTime);
    });
    listen(media,'playing',()=>{
      if (pendingAutoplay&&query?.matches){stopAutomatic();return;}
      if (!disposed) setState('playing','Arrival underway');
    });
    listen(media,'timeupdate',()=>{
      if (phase==='playing'||phase==='paused'||phase==='scrub') updateTime(media.currentTime);
    });
    listen(media,'ended',()=>{if(media.ended||media.currentTime>=duration()-.08)dock();});
    const playbackError=()=>{
      if (disposed)return;
      seenError=true;pendingAutoplay=false;seek.disabled=true;
      setState('error','Replay unavailable · docked inspection still works');
    };
    listen(media,'error',playbackError);
    listen(source,'error',playbackError);
    listen(replay,'click',()=>play(true,false));
    listen(pause,'click',()=>{
      pendingAutoplay=false;
      if (!media.paused && phase==='playing') {generation++;media.pause();setState('paused','Arrival paused');}
      else play(false,false);
    });
    listen(media,'click',()=>{if (phase!=='docked'&&phase!=='inspection'&&phase!=='error') pause.click();});
    listen(seek,'input',()=>{
      if (media.readyState<1||disposed)return;
      const t=Number(seek.value);
      if(!Number.isFinite(t))return;
      pendingAutoplay=false;generation++;
      if (!media.paused)media.pause();
      clear();
      try{media.currentTime=Math.max(0,Math.min(duration()-.012,t));}catch{}
      if(t>=duration()-.035) dock();
      else {setState('scrub','Timeline paused');updateTime(t);}
    });
    if (query?.addEventListener) listen(query,'change',stopAutomatic);
    else if(query?.addListener){query.addListener(stopAutomatic);listeners.push(()=>query.removeListener(stopAutomatic));}
    setState('docked','Docked · bay sealed');
    updateTime(duration());
    const shouldAutoplay=options.autoplay!==false&&!query?.matches;
    if(shouldAutoplay){
      pendingAutoplay=true;
      // Wait for the media node to occupy the viewport, not for the entire file.
      const frame=typeof w.requestAnimationFrame==='function'?w.requestAnimationFrame.bind(w):fn=>Promise.resolve().then(fn);
      frame(()=>{if(!disposed&&!query?.matches&&pendingAutoplay&&!selected)play(true,true);});
    }

    function cleanup() {
      if(disposed)return;
      disposed=true;generation++;pendingAutoplay=false;
      for(const fn of listeners.reverse())fn();
      if(!media.paused)media.pause();
      source.removeAttribute('src');media.removeAttribute('src');
      try{media.load();}catch{}
      section.remove();
      active.delete(mount);
    }
    active.set(mount,cleanup);
    return cleanup;
  };
})(window,document);
