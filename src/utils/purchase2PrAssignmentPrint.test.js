import {prAssignmentPrintHeader,loadPrAssignmentPrintHeader} from './purchase2PrAssignmentPrint';
import ep1 from '../api/ep1';
jest.mock('../api/ep1',()=>({get:jest.fn()}));
jest.mock('../pages/global1',()=>({colid:42}));
test('latest matching PR assignment supplies name and actual assignment time',()=>{
 const header={prnumber:'P1',assignedto:'Old',createdAt:'2026-01-01'};
 expect(prAssignmentPrintHeader(header,[{prnumber:'P2',assignedto:'Wrong',assigneddate:'2027-01-01'},{prnumber:'P1',assignedto:'Older',assigneddate:'2026-01-01'},{prnumber:'P1',assignedto:{name:' Executive '},assigneddate:'2026-12-02T09:44:00Z'}])).toMatchObject({assignedexecutivename:'Executive',assigneddate:'2026-12-02T09:44:00Z'});
});
test('missing assignment never substitutes PR creation time; legacy IDs and object values stay clean',()=>{
 for(const assignedto of [null,'','aaaaaaaaaaaaaaaaaaaaaaaa','[object Object]',{}])expect(prAssignmentPrintHeader({prnumber:'P1',assignedto,createdAt:'2026-01-01'})).toMatchObject({assignedexecutivename:'Unassigned',assigneddate:null});
 expect(prAssignmentPrintHeader({prnumber:'P1'},[{prnumber:'P1',assignedto:'Executive',createdAt:'2026-12-02'}]).assigneddate).toBe('2026-12-02');
});
test('assignment lookup is scoped to current institution and receipt PR',async()=>{
 ep1.get.mockResolvedValue({data:{data:[{prnumber:'P1',assignedto:'Executive'}]}});
 expect((await loadPrAssignmentPrintHeader({prnumber:'P1'})).assignedexecutivename).toBe('Executive');
 expect(ep1.get).toHaveBeenCalledWith('/api/v2/purchase2/storepoassignmentds2',{params:{colid:42,filters:JSON.stringify([{field:'prnumber',value:'P1'}])}});
});
