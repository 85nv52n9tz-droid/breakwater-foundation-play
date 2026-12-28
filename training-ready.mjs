export const trainingReady=(job,now=Date.now())=>!!job&&Number.isFinite(job.end)&&job.end<=now&&job.qty>0;
export function syncCommandReadyLabel(link){
 if(!link)return;
 const labels=['HQ Command'];if(link.dataset.researchReady==='true')labels.push('Research complete');if(link.dataset.virusReady==='true')labels.push('Virus training complete');
 link.setAttribute('aria-label',labels.join(' · '));
}
export function syncTrainingReady(root,job,now=Date.now()){
 const ready=trainingReady(job,now),hq=root.querySelector('[data-key="hq"]'),virus=root.querySelector('[data-command="viruses"]');
 if(hq&&hq.dataset.virusReady!==String(ready)){hq.dataset.virusReady=String(ready);syncCommandReadyLabel(hq);}
 if(virus&&virus.dataset.virusReady!==String(ready)){virus.dataset.virusReady=String(ready);if(ready)virus.setAttribute('aria-label','Viruses · Training complete');else virus.removeAttribute('aria-label');}
 return ready;
}
