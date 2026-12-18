import {translateUi} from './index';
// For static report template labels only; record interpolations are never passed here.
export const printUi=value=>String(translateUi(value)).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
