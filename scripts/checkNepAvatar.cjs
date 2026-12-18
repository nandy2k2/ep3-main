const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:1280,height:900}});const errors=[];let asked;
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  sessionStorage.setItem('campusGlobal1Session',JSON.stringify({colid:30,name:'Demo Faculty',email:'demo@example.invalid',user:'demo@example.invalid',role:'Sysadmin',token:'preview'}));
  Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],addEventListener(){},removeEventListener(){},cancel(){},speak(u){u.onstart?.();u.onboundary?.({charIndex:0});window.avatarUtterance=u;}}});
  window.SpeechSynthesisUtterance=function(text){this.text=text;};
 });
 const doc={_id:'000000000000000000000001',name:'Course notes.pdf'};
 await page.route('**/api/**',async route=>{
  const url=new URL(route.request().url());let data={data:[],rows:[],options:{}};
  if(url.pathname.endsWith('/nep-avatar/options'))data={configs:[{_id:'aws',name:'Campus AWS'}],photo:'/logo512.png',ollama:[{_id:'ollama',name:'Local campus model',modelname:'llama3.2'}],documents:[doc],providerModels:{Gemini:['gemini-2.5-flash'],Claude:['claude-sonnet-4-5'],OpenAI:['gpt-4.1-mini'],Ollama:[]}};
  else if(url.pathname.endsWith('/messages'))data={messages:[]};
  else if(url.pathname.endsWith('/ask')){asked=route.request().postDataJSON();data={message:{_id:'answer1',question:asked.question,answer:'Plants use sunlight for photosynthesis.',sources:[{label:'Page 2',quote:'Plants use sunlight for photosynthesis.'}],provider:asked.provider,model:asked.model,createdAt:'2026-12-15T08:00:00Z'}};}
  await route.fulfill({json:data});
 });
 await page.goto('http://127.0.0.1:3037/neplms-document-avatar?embedded=1',{waitUntil:'domcontentloaded',timeout:120000});
 await page.getByRole('combobox',{name:'Your documents'}).waitFor({timeout:120000});
 await page.getByRole('combobox',{name:'Your documents'}).click();await page.getByRole('option',{name:doc.name}).click();
 await page.getByLabel('Ask about this document').fill('What do plants use?');await page.getByTitle('Send question').click();await page.getByText('Plants use sunlight for photosynthesis.',{exact:true}).first().waitFor();
 if(asked.question!=='What do plants use?')throw Error('Question submission mismatch');
 await page.getByText('Source excerpts',{exact:true}).click();
 if(await page.getByLabel('Adjust mouth position').count())throw Error('Legacy mouth overlay remains');
 const photo=await page.getByAltText('Your avatar portrait').evaluate(img=>img.complete&&img.naturalWidth>0);if(!photo)throw Error('Photo did not render');
 fs.mkdirSync('../output/nep-avatar',{recursive:true});await page.screenshot({path:'../output/nep-avatar/desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(500);await page.screenshot({path:'../output/nep-avatar/mobile.png'});
 if(await page.getByRole('heading',{name:'Document avatar',exact:true}).count()!==1)throw Error('Duplicate page rendering');
 await page.getByLabel('Ask about this document').scrollIntoViewIfNeeded();await page.screenshot({path:'../output/nep-avatar/mobile-question.png'});
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);if(overflow)throw Error('Mobile overflow');
 await page.getByTitle('About document answers and avatar').click();await page.getByRole('dialog').waitFor();await page.getByRole('button',{name:'Close',exact:true}).click();
 console.log(JSON.stringify({asked,photo,mobileOverflow:overflow,errors}));await browser.close();if(errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1);});
