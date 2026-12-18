import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
import {CssBaseline} from '@mui/material';
import Pages from '../src/pages/IndirectTaxPages';
createRoot(document.getElementById('root')).render(<><CssBaseline/><MemoryRouter initialEntries={[window.location.pathname]}><Routes><Route path="/gst/:view" element={<Pages/>}/><Route path="/additional-reports/:view" element={<Pages area="additional"/>}/></Routes></MemoryRouter></>);
