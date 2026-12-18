export const fullCrop={x:0,y:0,width:1,height:1};
export function clampCrop(crop){
  const value=(n,fallback)=>Number.isFinite(Number(n))?Number(n):fallback;
  const x=Math.max(0,Math.min(.95,value(crop?.x,0))),y=Math.max(0,Math.min(.95,value(crop?.y,0)));
  return {x,y,width:Math.max(.05,Math.min(1-x,value(crop?.width,1))),height:Math.max(.05,Math.min(1-y,value(crop?.height,1)))};
}
export function scanFilename(value,now=new Date()){
  const name=Array.from(String(value || '').trim().replace(/\.pdf$/i,'').replace(/[<>:"/\\|?*]/g,'_')).map(char=>char.charCodeAt(0)<32?'_':char).join('').slice(0,140).replace(/[. ]+$/,'');
  return `${name || `Scan-${now.toISOString().replace(/[:.]/g,'-')}`}.pdf`;
}
export function fitScanPage(width,height,pageWidth,pageHeight,margin=3){
  const scale=Math.min((pageWidth-margin*2)/width,(pageHeight-margin*2)/height);
  return {x:(pageWidth-width*scale)/2,y:(pageHeight-height*scale)/2,width:width*scale,height:height*scale};
}
export const canvasBlob=canvas=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Unable to create page image')),'image/jpeg',.94));
async function imageFromBlob(blob){
  const url=URL.createObjectURL(blob);
  try{return await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Unable to read this image'));image.src=url;});}
  finally{URL.revokeObjectURL(url);}
}
export async function rotatedScanCanvas(blob,rotation=0,maxSize=2600){
  const image=await imageFromBlob(blob),angle=((rotation%360)+360)%360,swap=angle===90||angle===270;
  const scale=Math.min(1,maxSize/Math.max(image.naturalWidth,image.naturalHeight));
  const width=Math.max(1,Math.round(image.naturalWidth*scale)),height=Math.max(1,Math.round(image.naturalHeight*scale));
  const canvas=document.createElement('canvas');canvas.width=swap?height:width;canvas.height=swap?width:height;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas is unavailable');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(angle*Math.PI/180);ctx.drawImage(image,-width/2,-height/2,width,height);
  return canvas;
}
export async function renderScanPage(source,edit){
  const rotated=await rotatedScanCanvas(source,edit.rotation),crop=clampCrop(edit.crop);
  const x=Math.round(crop.x*rotated.width),y=Math.round(crop.y*rotated.height);
  const width=Math.max(1,Math.min(rotated.width-x,Math.round(crop.width*rotated.width))),height=Math.max(1,Math.min(rotated.height-y,Math.round(crop.height*rotated.height)));
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas is unavailable');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.filter=edit.mode==='grayscale'?'grayscale(1)':'none';ctx.drawImage(rotated,x,y,width,height,0,0,width,height);
  return {blob:await canvasBlob(canvas),width,height};
}
export async function scanSource(blob){
  const canvas=await rotatedScanCanvas(blob,0),source=await canvasBlob(canvas),sourceUrl=URL.createObjectURL(source);
  return {id:crypto.randomUUID(),source,sourceUrl,blob:source,previewUrl:sourceUrl,width:canvas.width,height:canvas.height,edit:{rotation:0,crop:{...fullCrop},mode:'colour'}};
}
export function releaseScanPage(page){
  if(page.previewUrl && page.previewUrl!==page.sourceUrl)URL.revokeObjectURL(page.previewUrl);
  if(page.sourceUrl)URL.revokeObjectURL(page.sourceUrl);
}
export async function createScanPdf(pages,filename,pageSize='a4',onProgress=()=>{}){
  if(!pages.length)throw Error('Add at least one page');
  const {jsPDF}=await import('jspdf');let pdf;
  for(let index=0;index<pages.length;index++){
    const page=pages[index],orientation=page.width>page.height?'landscape':'portrait';
    if(!pdf)pdf=new jsPDF({unit:'mm',format:pageSize,orientation,compress:true});else pdf.addPage(pageSize,orientation);
    const fit=fitScanPage(page.width,page.height,pdf.internal.pageSize.getWidth(),pdf.internal.pageSize.getHeight());
    const bytes=new Uint8Array(await page.blob.arrayBuffer());pdf.addImage(bytes,'JPEG',fit.x,fit.y,fit.width,fit.height,undefined,'FAST');onProgress(Math.round((index+1)/pages.length*100));
    await new Promise(resolve=>setTimeout(resolve,0));
  }
  pdf.setProperties({title:filename,creator:'Document scanner'});return pdf.output('blob');
}
