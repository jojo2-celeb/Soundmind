document.addEventListener('DOMContentLoaded',()=>{
 const loginBox=document.getElementById('admin-login'), app=document.getElementById('admin-app'), logout=document.getElementById('logout-btn');
 const passwordShortcut=document.getElementById('header-change-password');
 const message=document.getElementById('admin-message');
 const passwordSecurity=document.getElementById('admin-password-security');
 const enquiriesById=new Map();
 const statusOptions={
  events:{label:'Event request',values:['pending','reviewing','accepted','declined','completed']},
  rentals:{label:'Rental request',values:['pending','approved','declined','out','returned','cancelled']},
  enquiries:{label:'Quote enquiry',values:['pending','reviewing','quoted','closed']},
  messages:{label:'Message',values:['new','read','replied','closed']}
 };
 async function enter(){try{const me=await SM.request('/auth/me');if(!me.user||me.user.role!=='admin')return;loginBox.classList.add('hidden');app.insertBefore(passwordSecurity,app.firstChild);passwordSecurity.classList.remove('hidden');app.classList.remove('hidden');passwordShortcut.classList.remove('hidden');logout.classList.remove('hidden');await loadAll();}catch{}}
 function renderSummary(s){document.getElementById('stats-grid').innerHTML=[['Products',s.products],['Pending orders',s.pendingOrders],['Event enquiries',s.pendingEvents],['Rental requests',s.pendingRentals],['New messages',s.newMessages]].map(x=>`<div class="stat-card"><span>${x[0]}</span><strong>${x[1]}</strong></div>`).join('');}
 async function loadSummary(){renderSummary(await SM.request('/admin/summary'));}
 async function loadAll(){
  try{await loadSummary();}catch(e){message.textContent=e.message;return;}
  await Promise.all([loadTable('products','/admin/products',['id','name','sku','price_ugx','stock_quantity']),loadTable('orders','/admin/orders',['order_number','customer_name','email','phone','total_ugx','status','created_at']),loadTable('events','/admin/events',['customer_name','email','phone','event_type','event_date','location','status']),loadTable('rentals','/admin/rentals',['customer_name','email','phone','start_date','end_date','delivery_location','status']),loadTable('enquiries','/admin/enquiries',['customer_name','email','phone','enquiry_type','product_or_service','status','created_at']),loadTable('messages','/admin/messages',['customer_name','email','subject','status','created_at']),loadSavedImages()]);
 }
 async function loadSavedImages(){
  const select=document.getElementById('product-saved-image');
  try{
   const images=await SM.request('/admin/product-images');
   select.innerHTML='<option value="">No saved image selected</option>'+images.map(image=>`<option value="${SM.escape(image.url)}">${SM.escape(image.label)}</option>`).join('');
  }catch(e){
   select.innerHTML='<option value="">Saved images unavailable</option>';
   message.className='notice error';
   message.textContent=`Could not load saved images: ${e.message}`;
  }
 }
 async function loadTable(id,path,cols){
  const el=document.getElementById('admin-'+id),status=statusOptions[id],displayCols=status?cols.filter(c=>c!=='status'):cols,productVisibility=id==='products',printRequest=id==='enquiries';
  try{
   const rows=await SM.request(path);
   if(printRequest){
    enquiriesById.clear();
    rows.forEach(row=>enquiriesById.set(String(row.id),row));
   }
   if(!rows.length){el.innerHTML='<p class="muted">No records yet.</p>';return;}
   el.innerHTML=`<table class="data-table"><thead><tr>${displayCols.map(c=>`<th>${SM.escape(c.replaceAll('_',' '))}</th>`).join('')}${status?'<th>Update status</th>':''}${productVisibility?'<th>Listing type</th><th>Product status</th>':''}${printRequest?'<th>Print</th>':''}</tr></thead><tbody>${rows.map(r=>`<tr>${displayCols.map(c=>`<td>${SM.escape(r[c]===null?'—':typeof r[c]==='object'?JSON.stringify(r[c]):r[c])}</td>`).join('')}${status?`<td><select class="status-select" data-status-type="${id}" data-record-id="${SM.escape(r.id)}" data-saved-status="${SM.escape(r.status)}" aria-label="Update ${status.label.toLowerCase()} status">${status.values.map(value=>`<option value="${value}" ${r.status===value?'selected':''}>${value}</option>`).join('')}</select></td>`:''}${productVisibility?`<td><select class="product-visibility-select" data-product-id="${SM.escape(r.id)}" data-saved-sample="${r.is_sample?'true':'false'}" aria-label="Set ${SM.escape(r.name)} listing type"><option value="false" ${r.is_sample?'':'selected'}>Regular product</option><option value="true" ${r.is_sample?'selected':''}>Demo only</option></select></td><td>${r.is_active?'Active':'Archived'} <button class="btn btn-outline" type="button" data-product-action-id="${SM.escape(r.id)}" data-product-name="${SM.escape(r.name)}" data-is-active="${r.is_active?'true':'false'}">${r.is_active?'Archive':'Restore'}</button> <button class="btn btn-outline" type="button" data-product-delete-id="${SM.escape(r.id)}" data-product-name="${SM.escape(r.name)}">Delete permanently</button></td>`:''}${printRequest?`<td><button class="btn btn-outline" type="button" data-print-enquiry="${SM.escape(r.id)}">Print request</button></td>`:''}</tr>`).join('')}</tbody></table>`;
  }catch(e){el.innerHTML=`<p class="notice error">${SM.escape(e.message)}</p>`;}
 }
 document.getElementById('admin-enquiries').addEventListener('click',e=>{
  const button=e.target.closest('[data-print-enquiry]');
  if(!button)return;
  const enquiry=enquiriesById.get(button.dataset.printEnquiry);
  if(!enquiry){message.className='notice error';message.textContent='This quotation request is no longer available. Reload the admin dashboard and try again.';return;}
  const printWindow=window.open('','_blank');
  if(!printWindow){message.className='notice error';message.textContent='Allow pop-ups for this site to print the quotation request.';return;}
  printWindow.opener=null;
  const fields=[
   ['Request ID',enquiry.id],
   ['Customer name',enquiry.customer_name],
   ['Email',enquiry.email],
   ['Phone',enquiry.phone],
   ['Enquiry type',enquiry.enquiry_type],
   ['Product or service',enquiry.product_or_service],
   ['Specifications',enquiry.specifications],
   ['Quantity',enquiry.quantity],
   ['Budget',enquiry.budget],
   ['Preferred timeline',enquiry.preferred_timeline],
   ['Location',enquiry.location],
   ['Status',enquiry.status],
   ['Received',enquiry.created_at]
  ];
  const rows=fields.map(([label,value])=>`<tr><th>${SM.escape(label)}</th><td>${SM.escape(value===null||value===undefined||value===''?'—':value)}</td></tr>`).join('');
  const documentHtml=`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Quotation request summary</title><style>body{font:14px Arial,sans-serif;color:#111;margin:36px}h1{margin-bottom:4px}h2{margin-top:0;color:#444}p{line-height:1.5}.notice{padding:10px;background:#f2f2f2}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #ccc;padding:9px;text-align:left;vertical-align:top}th{width:28%;background:#f5f5f5}@media print{body{margin:18mm}}</style></head><body><h1>SoundMind</h1><h2>Quotation request summary</h2><p class="notice">Customer request details only; this is not a priced quotation.</p><table><tbody>${rows}</tbody></table></body></html>`;
  printWindow.addEventListener('load',()=>{printWindow.focus();printWindow.print();},{once:true});
  printWindow.document.open();
  printWindow.document.write(documentHtml);
  printWindow.document.close();
 });
 const loginForm=document.getElementById('admin-login-form');
 const recoveryForm=document.getElementById('admin-recovery-form');
 const showRecoveryButton=document.getElementById('show-admin-recovery');
 loginForm.addEventListener('submit',async e=>{
  e.preventDefault();const notice=loginForm.querySelector('.form-message'),button=loginForm.querySelector('[type="submit"]');
  try{
   button.disabled=true;button.textContent='Signing in…';
   await SM.request('/auth/login',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(loginForm).entries()))});
   loginForm.reset();
   await enter();
  }catch(err){notice.className='notice error form-message';notice.textContent=err.message;}
  finally{button.disabled=false;button.textContent=button.dataset.label;}
 });
 showRecoveryButton.addEventListener('click',()=>{loginForm.classList.add('hidden');showRecoveryButton.classList.add('hidden');recoveryForm.classList.remove('hidden');});
 document.getElementById('cancel-admin-recovery').addEventListener('click',()=>{recoveryForm.reset();recoveryForm.classList.add('hidden');loginForm.classList.remove('hidden');showRecoveryButton.classList.remove('hidden');});
 recoveryForm.addEventListener('submit',async e=>{
  e.preventDefault();
  const notice=recoveryForm.querySelector('.form-message'),button=recoveryForm.querySelector('[type="submit"]');
  try{
   button.disabled=true;button.textContent='Updating…';
   const result=await SM.request('/auth/admin-recovery',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(recoveryForm).entries()))});
   recoveryForm.reset();recoveryForm.classList.add('hidden');loginForm.classList.remove('hidden');showRecoveryButton.classList.remove('hidden');
   const loginNotice=loginForm.querySelector('.form-message');
   loginNotice.className='notice form-message';loginNotice.textContent=result.message;
  }catch(err){
   notice.className='notice error form-message';notice.textContent=err.message;
  }finally{button.disabled=false;button.textContent=button.dataset.label;}
 });
 const passwordForm=document.getElementById('admin-password-form');
 passwordShortcut.addEventListener('click',()=>{
  passwordSecurity.scrollIntoView({behavior:'smooth',block:'start'});
  if(passwordForm.classList.contains('hidden'))document.getElementById('show-admin-password-change').click();
 });
 document.getElementById('show-admin-password-change').addEventListener('click',()=>{
  passwordForm.classList.remove('hidden');
  document.getElementById('show-admin-password-change').classList.add('hidden');
 });
 document.getElementById('cancel-admin-password-change').addEventListener('click',()=>{
  passwordForm.reset();
  passwordForm.classList.add('hidden');
  document.getElementById('show-admin-password-change').classList.remove('hidden');
 });
 passwordForm.addEventListener('submit',async e=>{
  e.preventDefault();
  const notice=passwordForm.querySelector('.form-message'),button=passwordForm.querySelector('[type="submit"]');
  try{
   button.disabled=true;button.textContent='Updating…';
   await SM.request('/auth/admin-password',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(passwordForm).entries()))});
   location.reload();
  }catch(err){notice.className='notice error form-message';notice.textContent=err.message;}
  finally{button.disabled=false;button.textContent=button.dataset.label;}
 });
 logout.addEventListener('click',async()=>{await SM.request('/auth/logout',{method:'POST'});location.reload();});
 document.querySelectorAll('[data-tab]').forEach(a=>a.addEventListener('click',()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===a));document.querySelectorAll('.admin-tab').forEach(x=>x.classList.toggle('hidden',x.id!=='tab-'+a.dataset.tab));}));
 const savedImageSelect=document.getElementById('product-saved-image');
 const imagePreview=document.getElementById('product-image-preview');
 savedImageSelect.addEventListener('change',()=>{
  if(savedImageSelect.value){
   imagePreview.src=savedImageSelect.value;
   imagePreview.classList.remove('hidden');
  }else{
   imagePreview.removeAttribute('src');
   imagePreview.classList.add('hidden');
  }
 });
 document.getElementById('product-form').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,n=f.querySelector('.form-message'),b=f.querySelector('button'),data=Object.fromEntries(new FormData(f).entries());data.image_url=data.saved_image||data.image_url;delete data.saved_image;data.is_sample=f.querySelector('[name=is_sample]').checked;try{b.disabled=true;b.textContent='Saving…';const r=await SM.request('/admin/products',{method:'POST',body:JSON.stringify(data)});n.className='notice form-message';n.textContent=r.message;f.reset();savedImageSelect.dispatchEvent(new Event('change'));await loadAll();}catch(err){n.className='notice error form-message';n.textContent=err.message;}finally{b.disabled=false;b.textContent=b.dataset.label;}});
 document.getElementById('admin-products').addEventListener('change',async e=>{
  const select=e.target.closest('[data-product-id]');
  if(!select)return;
  const previous=select.dataset.savedSample;
  select.disabled=true;
  try{
   const isSample=select.value==='true';
   await SM.request(`/admin/products/${encodeURIComponent(select.dataset.productId)}`,{method:'PATCH',body:JSON.stringify({is_sample:isSample})});
   select.dataset.savedSample=String(isSample);
   message.className='notice';
   message.textContent=isSample?'Product is now demo-only.':'Product is now visible in the shop.';
  }catch(err){
   select.value=previous;
   message.className='notice error';
   message.textContent=err.message;
  }finally{select.disabled=false;}
 });
 document.getElementById('admin-products').addEventListener('click',async e=>{
  const deleteButton=e.target.closest('[data-product-delete-id]');
  if(deleteButton){
   if(!window.confirm(`Permanently delete "${deleteButton.dataset.productName}"? This cannot be undone. Existing order history will remain.`))return;
   deleteButton.disabled=true;
   try{
    await SM.request(`/admin/products/${encodeURIComponent(deleteButton.dataset.productDeleteId)}`,{method:'DELETE'});
    message.className='notice';
    message.textContent='Product permanently deleted.';
    await loadAll();
   }catch(err){
    message.className='notice error';
    message.textContent=err.message;
   }finally{deleteButton.disabled=false;}
   return;
  }
  const button=e.target.closest('[data-product-action-id]');
  if(!button)return;
  const active=button.dataset.isActive==='true',nextActive=!active;
  if(active&&!window.confirm(`Archive "${button.dataset.productName}"? It will be hidden from the shop but kept in admin and order history.`))return;
  button.disabled=true;
  try{
   await SM.request(`/admin/products/${encodeURIComponent(button.dataset.productActionId)}`,{method:'PATCH',body:JSON.stringify({is_active:nextActive})});
   message.className='notice';
   message.textContent=nextActive?'Product restored to the shop.':'Product archived and hidden from the shop.';
   await loadAll();
  }catch(err){
   message.className='notice error';
   message.textContent=err.message;
  }finally{button.disabled=false;}
 });
 document.querySelector('.admin-layout').addEventListener('change',async e=>{
  const select=e.target.closest('[data-status-type]');
  if(!select)return;
  const type=select.dataset.statusType,config=statusOptions[type],previous=select.dataset.savedStatus;
  select.disabled=true;
  try{
   await SM.request(`/admin/${type}/${encodeURIComponent(select.dataset.recordId)}/status`,{method:'PATCH',body:JSON.stringify({status:select.value})});
   select.dataset.savedStatus=select.value;
   try{await loadSummary();message.className='notice';message.textContent=`${config.label} status updated.`;}
   catch(err){message.className='notice error';message.textContent=`Status updated, but summary refresh failed: ${err.message}`;}
  }catch(err){
   select.value=previous;
   message.className='notice error';
   message.textContent=err.message;
  }finally{select.disabled=false;}
 });
 const lockMarker='soundmindset.admin-lock-on-return';
 const lockPreviousSession=sessionStorage.getItem(lockMarker)==='true';
 sessionStorage.removeItem(lockMarker);
 if(lockPreviousSession){
  const authForms=[loginForm,recoveryForm];
  authForms.forEach(form=>Array.from(form.elements).forEach(control=>{control.disabled=true;}));
  SM.request('/auth/logout',{method:'POST'}).catch(err=>{
   const notice=loginForm.querySelector('.form-message');
   notice.className='notice error form-message';
   notice.textContent=`Could not lock the previous admin session: ${err.message}`;
  }).finally(()=>authForms.forEach(form=>Array.from(form.elements).forEach(control=>{control.disabled=false;})));
 }else{
  enter();
 }
 window.addEventListener('pagehide',()=>{
  sessionStorage.setItem(lockMarker,'true');
  if(!navigator.sendBeacon('/api/auth/logout','')){
   fetch('/api/auth/logout',{method:'POST',credentials:'same-origin',keepalive:true}).catch(()=>{});
  }
 });
 window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
});
