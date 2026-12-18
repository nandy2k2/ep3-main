const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium} = require('/Users/suman/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async () => {
  const browser = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
  try {
    const page = await browser.newPage();
    const css = fs.readFileSync(require('node:path').join(__dirname,'index.css'),'utf8');
    for (const [width,height] of [[1440,1080],[1280,720],[390,844]]) {
      await page.setViewportSize({width,height});
      await page.setContent(`<style>body{margin:0}.layout{display:flex}.MuiDrawer-paper{position:relative;width:280px}.MuiToolbar-root{height:64px}.MuiList-root{margin:0;padding:0}li{height:42px}main{height:2000px}</style><style>${css}</style><div class="layout"><div class="MuiDrawer-docked"><div class="MuiDrawer-paper MuiDrawer-paperAnchorLeft"><div class="MuiToolbar-root">Menu</div><ul class="MuiList-root"><div style="height:600px;width:300px;overflow-y:scroll">${Array.from({length:60},(_,i)=>`<li>Page ${i+1}</li>`).join('')}</div></ul></div></div><main>Content</main></div>`);
      const measure=await page.evaluate(()=>{
        const paper=document.querySelector('.MuiDrawer-paper'),list=document.querySelector('.MuiList-root'),inner=list.firstElementChild;
        list.scrollTop=list.scrollHeight;
        return {height:paper.getBoundingClientRect().height,bottom:paper.getBoundingClientRect().bottom,listHeight:list.clientHeight,lastBottom:inner.lastElementChild.getBoundingClientRect().bottom,listBottom:list.getBoundingClientRect().bottom,innerOverflow:getComputedStyle(inner).overflowY};
      });
      assert.equal(measure.height,height);assert.equal(measure.bottom,height);
      assert.equal(measure.listHeight,height-64);assert.equal(measure.lastBottom,measure.listBottom);assert.equal(measure.innerOverflow,'visible');
      await page.evaluate(()=>window.scrollTo(0,500));
      assert.equal(await page.locator('.MuiDrawer-paper').evaluate(el=>el.getBoundingClientRect().top),0);
      if(height===1080)await page.screenshot({path:'/Users/suman/Documents/codex/output/navigation-full-height.png'});
    }
    console.log('Full-height navigation passed: tall desktop, short desktop, mobile; last item reachable; sticky after page scroll.');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
