import {createPageTurnDetector,frameDifference,scanFrame,reorderScanPages} from './autoScan';
const a=Float32Array.from([-.2,.2,-.2,.2]),b=Float32Array.from([.2,-.2,.2,-.2]);
test('first stable page is captured once and identical frames do not repeat',()=>{
 const d=createPageTurnDetector();expect(d.observe(a,0)).toBe(false);expect(d.observe(a,1000)).toBe(true);d.commit(a,1000);expect(d.observe(a,5000)).toBe(false);
});
test('page turning must settle and return to a different page, not the previous page after a hand passes',()=>{
 const d=createPageTurnDetector();d.commit(a,0);expect(d.observe(b,200)).toBe(false);expect(d.observe(a,400)).toBe(false);expect(d.observe(a,1500)).toBe(false);
 expect(d.observe(b,1700)).toBe(false);expect(d.observe(b,2600)).toBe(true);d.commit(b,2600);expect(d.observe(b,10000)).toBe(false);
});
test('movement prevents capture and brightness normalization removes uniform exposure changes',()=>{
 const d=createPageTurnDetector();for(let now=0;now<3000;now+=200)expect(d.observe(now%400?a:b,now)).toBe(false);
 const x=scanFrame({data:[10,10,10,255,80,80,80,255]}),y=scanFrame({data:[30,30,30,255,100,100,100,255]});expect(frameDifference(x,y)).toBeLessThan(.00001);
});
test('drag reorder preserves page identities and rejects unknown or same destinations',()=>{
 const pages=['a','b','c'].map(id=>({id}));expect(reorderScanPages(pages,'a','c').map(p=>p.id)).toEqual(['b','c','a']);expect(pages.map(p=>p.id)).toEqual(['a','b','c']);expect(reorderScanPages(pages,'missing','c')).toBe(pages);expect(reorderScanPages(pages,'a','a')).toBe(pages);
});
