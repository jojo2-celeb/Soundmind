document.addEventListener('DOMContentLoaded',async()=>{
 const target=document.getElementById('featured-products');
 if(!target)return;
 try{
  const products=await SM.request('/products');
  if(!products.length){target.innerHTML='<div class="empty-state">No products have been added yet. The administrator can add products from the dashboard.</div>';return;}
  target.innerHTML=products.slice(0,4).map(p=>`<article class="product-card">
   <a class="product-image" href="/pages/product-details.html?id=${p.id}">${p.image_url?`<img loading="lazy" src="${SM.escape(p.image_url)}" alt="${SM.escape(p.name)}">`:'<span>♪ SoundMind</span>'}</a>
   <div class="product-info"><h3>${SM.escape(p.name)}</h3><p>${SM.escape(p.category||'Sound equipment')}</p><div class="product-meta"><span>${SM.money(p.price_ugx)}</span><span>${Number(p.stock_quantity)>0?'In stock':'Check availability'}</span></div>${p.is_sample?'<p class="sample-label">Demonstration product</p>':''}<div class="product-actions"><a class="btn btn-outline" href="/pages/product-details.html?id=${p.id}">Details</a></div></div></article>`).join('');
 }catch(e){target.innerHTML=`<div class="empty-state">${SM.escape(e.message)}<br>Check that the backend and database are running.</div>`;}
});
