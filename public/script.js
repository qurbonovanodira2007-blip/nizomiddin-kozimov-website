const translations = {
uz:{formNote:"Murojaatingiz yuboriladi. Javob berish uchun siz bilan bog‘lanamiz.",sendBtn:"Murojaat yuborish"},
ru:{formNote:"Ваше обращение будет отправлено. Мы свяжемся с вами.",sendBtn:"Отправить обращение"},
en:{formNote:"Your enquiry will be submitted. We will contact you.",sendBtn:"Send enquiry"}
};
const form=document.getElementById("contactForm");
if(form){
 form.addEventListener("submit",async e=>{
  e.preventDefault();
  const button=form.querySelector('button[type="submit"]');
  const note=document.getElementById("formNote");
  const lang=document.documentElement.lang||"uz";
  const old=button.textContent;
  button.disabled=true; button.textContent="…";
  try{
   const payload=Object.fromEntries(new FormData(form).entries());
   const res=await fetch("/api/contact",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
   const data=await res.json();
   if(!res.ok) throw new Error(data.error||"Request failed");
   note.textContent=({uz:"Murojaatingiz qabul qilindi. Tez orada siz bilan bog‘lanamiz.",ru:"Ваше обращение принято. Мы свяжемся с вами.",en:"Your enquiry has been received. We will be in touch."})[lang];
   form.reset();
  }catch(err){
   note.textContent=({uz:"Murojaat yuborilmadi. Iltimos, telefon yoki Telegram orqali bog‘laning.",ru:"Не удалось отправить обращение. Пожалуйста, свяжитесь по телефону или Telegram.",en:"Could not submit your enquiry. Please use the phone number or Telegram."})[lang];
  }finally{button.disabled=false;button.textContent=old;}
 });
}
async function loadArticles(){
 const grid=document.getElementById("articleGrid"); if(!grid)return;
 try{
  const r=await fetch("/api/articles"); const items=await r.json();
  if(!items.length)return;
  grid.innerHTML=items.map(a=>`<article class="article-card"><span>${escapeHtml(a.date||"")}</span><h3>${escapeHtml(a.title)}</h3><p>${escapeHtml(a.excerpt||"")}</p></article>`).join("");
 }catch(_){}
}
function escapeHtml(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
loadArticles();
