import {applyColourScheme} from './colourScheme';
jest.mock('../api/ep1',()=>({}));
jest.mock('../pages/global1',()=>({}));
test('card background rules exclude filled alerts and snackbar content',()=>{
 applyColourScheme({cardBg:'#ffffff'});
 const style=document.getElementById('campus-global-colour-scheme-style');
 const selector='.MuiPaper-root:not(.MuiAlert-root):not(.MuiSnackbarContent-root)';
 expect(style.textContent).toContain(selector);
 const card=document.createElement('div');card.className='MuiPaper-root';
 expect(card.matches(selector)).toBe(true);
 const alert=document.createElement('div');alert.className='MuiPaper-root MuiAlert-root MuiAlert-filledWarning';
 expect(alert.matches(selector)).toBe(false);
 const snackbar=document.createElement('div');snackbar.className='MuiPaper-root MuiSnackbarContent-root';
 expect(snackbar.matches(selector)).toBe(false);
});
