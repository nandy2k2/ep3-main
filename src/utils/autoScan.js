// Compare small, brightness-normalized frames; no camera images leave the browser.
export function scanFrame(imageData){
 const pixels=imageData.data,out=new Float32Array(pixels.length/4);let mean=0;
 for(let i=0;i<out.length;i++){const j=i*4;out[i]=(pixels[j]*.299+pixels[j+1]*.587+pixels[j+2]*.114)/255;mean+=out[i];}
 mean/=out.length;for(let i=0;i<out.length;i++)out[i]-=mean;return out;
}
export function frameDifference(a,b){if(!a||!b||a.length!==b.length)return 1;let sum=0;for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i]);return sum/a.length;}
export function createPageTurnDetector({settleMs=900,stableThreshold=.012,changeThreshold=.025}={}){
 let previous=null,baseline=null,stableSince=null,changed=false;
 return {
  observe(frame,now){
   const moving=previous&&frameDifference(previous,frame)>stableThreshold;
   if(stableSince===null||moving)stableSince=now;
   if(baseline&&frameDifference(baseline,frame)>changeThreshold)changed=true;
   previous=frame;
   return now-stableSince>=settleMs&&(!baseline||(changed&&frameDifference(baseline,frame)>changeThreshold));
  },
  commit(frame,now){baseline=new Float32Array(frame);previous=frame;changed=false;stableSince=now;}
 };
}
export function reorderScanPages(pages,fromId,toId){
 const from=pages.findIndex(p=>p.id===fromId),to=pages.findIndex(p=>p.id===toId);
 if(from<0||to<0||from===to)return pages;
 const next=[...pages],removed=next.splice(from,1)[0];next.splice(to,0,removed);return next;
}
