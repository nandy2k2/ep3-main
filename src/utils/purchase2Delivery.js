export function resolvePoDelivery(header = {}, stores = []) {
  const references = [header.storeid, header.storeId, header.storename, header.store, header.deliverylocation, header.deliveryLocation].filter(Boolean).map(value=>String(value).trim().toLowerCase());
  const store = stores.find(row => references.includes(String(row._id).toLowerCase()) || row.legacystoreid && references.includes(String(row.legacystoreid).toLowerCase()))
    || stores.find(row => references.includes(String(row.storename||'').trim().toLowerCase()));
  if (!store) return { deliverylocation: [header.storename,header.deliverylocation,header.store].find(value=>typeof value==='string' && value.trim() && !/^[a-f\d]{24}$/i.test(value.trim())) || 'Store not configured', deliveryaddress: header.deliveryaddress || '', deliveryphone: header.deliveryphone || '', deliveryemail: header.deliveryemail || '', deliverycontactperson: header.deliverycontactperson || '' };
  return { storeid: String(store._id), storename: store.storename || store.name, store: store.storename || store.name, deliverylocation: store.storename || store.name, deliveryaddress: store.address || store.campusaddress || store.location || '', deliveryphone: store.contactnumber || store.phone || store.campusphone || '', deliveryemail: store.email || store.campusemail || '', deliverycontactperson: store.contactperson || store.storemanager || '' };
}
