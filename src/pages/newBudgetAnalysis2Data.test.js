import { groups, total } from './newBudgetAnalysis2Data';
test('approved amounts exclude pending requests, utilization and drilldown totals remain accurate', () => {
  const rows = [{institution:'A',department:'Science',category:'Books',status:'Approved',amount:100,utilized:30},{institution:'A',department:'Science',category:'Equipment',status:'Pending',amount:200,utilized:0},{institution:'B',department:'IT',category:'Equipment',status:'Approved',amount:500,utilized:100}];
  expect(total(rows)).toEqual({approved:600,utilized:130,count:3});
  expect(groups(rows,'institution')[0]).toEqual({name:'A',approved:100,utilized:30,count:2,remaining:70});
  expect(groups(rows.filter(row=>row.institution==='A'),'department')[0].remaining).toBe(70);
});
