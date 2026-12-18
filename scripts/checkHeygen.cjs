const {chromium}=require('playwright'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];let renders=0,created=false,saved=false;
 page.on('pageerror',e=>errors.push(e.message));
 const fixture=await page.evaluate(async()=>{
  const canvas=document.createElement('canvas');canvas.width=240;canvas.height=320;const ctx=canvas.getContext('2d'),stream=canvas.captureStream(10),recorder=new MediaRecorder(stream,{mimeType:'video/webm'}),chunks=[];let frame=0;
  const paint=()=>{ctx.fillStyle='#e7f3ef';ctx.fillRect(0,0,240,320);ctx.fillStyle='#187d72';ctx.fillRect(30,50,180,180);ctx.fillStyle='#fff';ctx.font='18px Arial';ctx.fillText('Video test fixture',45,265);ctx.fillRect(80,120,80,5+frame%15);frame++;};paint();const timer=setInterval(paint,80);
  return new Promise(resolve=>{recorder.ondataavailable=e=>chunks.push(e.data);recorder.onstop=async()=>{clearInterval(timer);stream.getTracks().forEach(t=>t.stop());resolve(Array.from(new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer())));};recorder.start();setTimeout(()=>recorder.stop(),800);});
 });
 await page.addInitScript(()=>sessionStorage.setItem('campusGlobal1Session',JSON.stringify({colid:30,name:'Demo Faculty',email:'demo@example.invalid',user:'demo@example.invalid',role:'Sysadmin',token:'preview'})));
 await page.route('**/__heygen_fixture.webm',r=>r.fulfill({contentType:'video/webm',body:Buffer.from(fixture)}));
 const document={_id:'000000000000000000000001',name:'Course notes.pdf'},message={_id:'000000000000000000000002',question:'What do plants use?',answer:'Plants use sunlight for photosynthesis.',sources:[{label:'Page 2',quote:'Plants use sunlight for photosynthesis.'}],provider:'Gemini',model:'gemini-2.5-flash',createdAt:'2026-12-15T08:00:00Z'};
 await page.route('**/api/**',async r=>{
  const p=new URL(r.request().url()).pathname;let data={data:[],rows:[],options:{}};
  if(p==='/api/v2/heygen-settings'){if(r.request().method()==='POST'){const body=r.request().postDataJSON();if(body.apikey!=='dummy-test-key')throw Error('Key save mismatch');saved=true;}data={hasKey:true,active:'Yes',voiceid:'voice1',voicename:'Demo voice',model:'heygen-avatar-6-turbo'};}
  else if(p.endsWith('/heygen-settings/voices'))data={voices:[{id:'voice1',name:'Demo voice',language:'en'}],next:''};
  else if(p.endsWith('/nep-avatar/options'))data={configs:[{_id:'aws',name:'Campus AWS'}],photo:'/logo512.png',ollama:[],documents:[document],providerModels:{Gemini:['gemini-2.5-flash'],Claude:['claude-sonnet-4-5'],OpenAI:['gpt-4.1-mini'],Ollama:[]},heygen:{available:true,voicename:'Demo voice'}};
  else if(p.endsWith('/messages'))data={messages:[]};
  else if(p.endsWith('/ask'))data={message};
  else if(p.endsWith('/video')){if(r.request().method()==='POST'){renders++;created=true;data={video:{status:'Processing',videoid:'render1'}};}else data={video:created?{status:'Completed',url:'http://127.0.0.1:3037/__heygen_fixture.webm',videoid:'render1'}:null};}
  await r.fulfill({json:data});
 });
 const base='http://127.0.0.1:3037';await page.goto(base+'/settings-heygen?embedded=1',{waitUntil:'domcontentloaded',timeout:120000});await page.getByLabel('Replace API key').waitFor({timeout:120000});await page.getByLabel('Replace API key').fill('dummy-test-key');await page.getByRole('button',{name:'Save configuration'}).click();await page.getByText('HeyGen configuration saved.',{exact:true}).waitFor();await page.getByRole('button',{name:'Load voices',exact:true}).click();await page.getByText('1 active voices loaded.',{exact:true}).waitFor();
 fs.mkdirSync('../output/heygen',{recursive:true});await page.screenshot({path:'../output/heygen/settings.png',fullPage:true});
 await page.goto(base+'/neplms-document-avatar?embedded=1',{waitUntil:'domcontentloaded',timeout:120000});await page.getByRole('combobox',{name:'Your documents'}).waitFor({timeout:120000});await page.getByRole('combobox',{name:'Your documents'}).click();await page.getByRole('option',{name:document.name}).click();await page.getByRole('checkbox').check();await page.getByLabel('Ask about this document').fill(message.question);await page.getByTitle('Send question').click();await page.getByLabel('HeyGen talking photo',{exact:true}).waitFor({timeout:30000});await page.waitForFunction(()=>document.querySelector('video')?.readyState>=2);await page.getByRole('button',{name:'Replay',exact:true}).click();
 await page.screenshot({path:'../output/heygen/player-desktop.png',fullPage:true});await page.setViewportSize({width:390,height:844});await page.getByLabel('HeyGen talking photo',{exact:true}).scrollIntoViewIfNeeded();await page.screenshot({path:'../output/heygen/player-mobile.png'});
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);if(overflow||renders!==1||!saved||errors.length)throw Error(JSON.stringify({overflow,renders,saved,errors}));console.log(JSON.stringify({settingsSaved:saved,renderRequests:renders,videoDecoded:true,mobileOverflow:overflow,errors}));await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
