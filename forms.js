document.addEventListener('DOMContentLoaded',()=>{
 const event=document.getElementById('event-form');if(event){const d=event.querySelector('[name=event_date]');d.min=new Date().toISOString().slice(0,10);event.addEventListener('submit',e=>{e.preventDefault();SM.formSubmit(event,'/events');});}
 const contact=document.getElementById('contact-form');if(contact)contact.addEventListener('submit',e=>{e.preventDefault();SM.formSubmit(contact,'/contact');});
 const quote=document.getElementById('quote-form');if(quote)quote.addEventListener('submit',e=>{e.preventDefault();SM.formSubmit(quote,'/enquiries');});
});
