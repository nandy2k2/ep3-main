import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import ep1 from '../api/ep1';
import { ItemsEditor } from './Purchase2WorkflowPages';
jest.mock('../api/ep1', () => ({ get: jest.fn() }));
jest.mock('./MenuPageShell', () => ({children}) => <div>{children}</div>);
jest.mock('./PlacementCoordinatorShell', () => ({children}) => <div>{children}</div>);
jest.mock('@mui/x-data-grid', () => ({ GridToolbar: () => null, DataGrid: ({rows}) => <div data-testid="items">{rows.map(row => <div key={row.id}>{row.itemname}</div>)}</div> }));
const masters=[{_id:'a',itemcode:'A',itemname:'Paper',category:'Stationery'},{_id:'b',itemcode:'B',itemname:'Pen',category:' stationery '},{_id:'c',itemcode:'C',itemname:'Laptop',category:'IT'}];
function Editor({restricted=true}) {
  const [items,setItems]=useState([]);
  return <><button onClick={()=>setItems([])}>Clear items</button><ItemsEditor items={items} setItems={setItems} singleCategory={restricted}/></>;
}
async function choose(name) {
  fireEvent.mouseDown(screen.getByRole('combobox',{name:'Search item'}));
  fireEvent.click(await screen.findByRole('option',{name}));
}
beforeEach(()=>ep1.get.mockResolvedValue({data:{data:masters}}));
test('first category wins; rejects other categories with toast and keeps matching items',async()=>{
  render(<Editor/>);
  await choose('A Paper (Stationery)');fireEvent.click(screen.getByRole('button',{name:'Add item'}));
  await choose('C Laptop (IT)');
  expect(screen.getByRole('alert').textContent).toContain('only accepts items in category "Stationery"');
  expect(screen.getByTestId('items').textContent).toBe('Paper');
  await choose('B Pen ( stationery )');fireEvent.click(screen.getByRole('button',{name:'Add item'}));
  expect(screen.getByTestId('items').textContent).toBe('PaperPen');
  fireEvent.click(screen.getByRole('button',{name:'Clear items'}));
  await choose('C Laptop (IT)');fireEvent.click(screen.getByRole('button',{name:'Add item'}));
  expect(screen.getByTestId('items').textContent).toBe('Laptop');
});
test('other item entry screens still allow multiple categories',async()=>{
  render(<Editor restricted={false}/>);
  await choose('A Paper (Stationery)');fireEvent.click(screen.getByRole('button',{name:'Add item'}));
  await choose('C Laptop (IT)');fireEvent.click(screen.getByRole('button',{name:'Add item'}));
  expect(screen.getByTestId('items').textContent).toBe('PaperLaptop');
});
