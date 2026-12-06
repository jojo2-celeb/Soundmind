window.SM = {
  async request(path, options={}) {
    if (location.protocol === 'file:') {
      throw new Error('This feature needs the local server. Run npm run dev and open http://localhost:3000.');
    }
    const response = await fetch('/api'+path, {
      credentials:'same-origin',
      headers:{'Content-Type':'application/json', ...(options.headers||{})},
      ...options
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(data.error||'Something went wrong. Please try again.');
    return data;
  },
  money(value) {
    if(value===null||value===undefined||value==='') return 'Price on request';
    return new Intl.NumberFormat('en-UG',{style:'currency',currency:'UGX',maximumFractionDigits:0}).format(Number(value));
  },
  cart() { try{return JSON.parse(localStorage.getItem('sm_cart')||'[]')}catch{return []} },
  saveCart(items) { localStorage.setItem('sm_cart',JSON.stringify(items)); this.updateCartCount(); },
  updateCartCount() {
    const count=this.cart().reduce((sum,item)=>sum+Number(item.quantity||0),0);
    document.querySelectorAll('#cart-count').forEach(el=>el.textContent=count);
  },
  escape(value) { return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); },
  async formSubmit(form, path, transform=x=>x) {
    const notice=form.querySelector('.form-message');
    const button=form.querySelector('[type="submit"]');
    try {
      button.disabled=true; button.textContent='Submitting…';
      const data=await this.request(path,{method:'POST',body:JSON.stringify(transform(Object.fromEntries(new FormData(form).entries())))});
      notice.className='notice form-message'; notice.textContent=data.message||'Submitted successfully.';
      form.reset();
    } catch(e) {
      notice.className='notice error form-message'; notice.textContent=e.message;
    } finally {button.disabled=false;button.textContent=button.dataset.label||'Submit request';}
  }
};
document.addEventListener('DOMContentLoaded',()=>SM.updateCartCount());
