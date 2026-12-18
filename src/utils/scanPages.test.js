import {clampCrop,scanFilename,fitScanPage,createScanPdf} from './scanPages';
import {jsPDF} from 'jspdf';
jest.mock('jspdf',()=>({jsPDF:jest.fn()}));
test('crop is normalized inside the image with a usable minimum area',()=>{
 const crop=clampCrop({x:-1,y:2,width:8,height:-4});expect(crop.x).toBe(0);expect(crop.y).toBe(.95);expect(crop.width).toBe(1);expect(crop.height).toBe(.05);expect(clampCrop()).toEqual({x:0,y:0,width:1,height:1});
});
test('filenames are safe, accept a user name and otherwise generate a unique timestamp',()=>{
 expect(scanFilename('My scan.pdf')).toBe('My scan.pdf');expect(scanFilename('a/b:c')).toBe('a_b_c.pdf');expect(scanFilename('',new Date('2026-12-05T10:00:00Z'))).toBe('Scan-2026-12-05T10-00-00-000Z.pdf');
});
test('PDF fit preserves proportions without stretching or clipping',()=>{
 const fit=fitScanPage(2000,1000,210,297);expect(fit.width).toBe(204);expect(fit.height).toBe(102);expect(fit.x).toBe(3);expect(fit.y).toBe(97.5);
});
test('PDF contains one image per page in queue order with correct orientation and progress',async()=>{
 const pdf={internal:{pageSize:{getWidth:()=>210,getHeight:()=>297}},addPage:jest.fn(),addImage:jest.fn(),setProperties:jest.fn(),output:jest.fn(()=>new Blob(['pdf'],{type:'application/pdf'}))};jsPDF.mockImplementation(()=>pdf);
 const progress=jest.fn(),makePage=(value,width,height)=>({width,height,blob:{arrayBuffer:async()=>new Uint8Array([value]).buffer}});
 const blob=await createScanPdf([makePage(1,800,1200),makePage(2,1200,800)],'Scan.pdf','a4',progress);
 expect(blob.type).toBe('application/pdf');expect(pdf.addImage.mock.calls.map(call=>call[0][0])).toEqual([1,2]);expect(pdf.addPage).toHaveBeenCalledWith('a4','landscape');expect(progress).toHaveBeenLastCalledWith(100);expect(pdf.setProperties).toHaveBeenCalledWith({title:'Scan.pdf',creator:'Document scanner'});
 await expect(createScanPdf([],'empty.pdf')).rejects.toThrow('Add at least one page');
});
