const $ = (id) => document.getElementById(id);
let offers = JSON.parse(localStorage.getItem("coia_offers") || "[]");
const pages = ["dashboard","offers","approval","schedule","results"];
const titles = {dashboard:"Visão geral",offers:"Minhas ofertas",approval:"Aprovar anúncios",schedule:"Programação",results:"Resultados"};
function save(){localStorage.setItem("coia_offers",JSON.stringify(offers));render();}
function money(v){return v ? Number(v).toLocaleString("pt-BR",{style:"currency",currency:"BRL"}) : "Preço não informado";}
function statusClass(s){return s==="Aprovada"?"approved":s==="Rejeitada"?"rejected":"";}
function go(page){pages.forEach(p=>$("page-"+p).classList.toggle("active",p===page));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("pageTitle").textContent=titles[page];$("sidebar").classList.remove("open");}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>go(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
$("menuBtn").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
function openDialog(){$("offerDialog").showModal();}
["addTop","addOffer","firstAdd"].forEach(id=>$(id).addEventListener("click",openDialog));
["closeDialog","cancelDialog"].forEach(id=>$(id).addEventListener("click",()=>$("offerDialog").close()));
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2600);}
$("offerForm").addEventListener("submit",e=>{e.preventDefault();const link=$("productLink").value.trim();if(!/^https?:\/\//i.test(link)){toast("Insira um link válido começando com http:// ou https://.");return;}offers.unshift({id:Date.now(),name:$("productName").value.trim(),platform:$("productPlatform").value,link,price:$("productPrice").value,commission:$("productCommission").value,status:"Pendente",created:new Date().toISOString()});e.target.reset();$("offerDialog").close();save();go("offers");toast("Oferta cadastrada e enviada para aprovação.");});
function card(o,actions=true){return `<article class="offer-card"><div class="product-icon">${o.platform==="Shopee"?"🛍️":"🤝"}</div><div class="product-info"><h4>${escapeHtml(o.name)}</h4><div class="product-meta"><span>${escapeHtml(o.platform)}</span><span>•</span><span>${o.commission?escapeHtml(o.commission)+"% comissão estimada":"Comissão não informada"}</span></div><div class="product-price">${money(o.price)}</div></div><span class="status ${statusClass(o.status)}">${o.status}</span><div class="product-actions">${actions&&o.status==="Pendente"?`<button class="mini-btn approve" data-action="approve" data-id="${o.id}">✓ Aprovar</button><button class="mini-btn reject" data-action="reject" data-id="${o.id}">Rejeitar</button>`:""}<button class="mini-btn" data-action="copy" data-id="${o.id}">Copiar link</button></div></article>`;}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function bindActions(){document.querySelectorAll("[data-action]").forEach(b=>b.addEventListener("click",async()=>{const o=offers.find(x=>x.id===Number(b.dataset.id));if(!o)return;if(b.dataset.action==="approve"){o.status="Aprovada";save();toast("Oferta aprovada. Ela pode ser programada.");}else if(b.dataset.action==="reject"){o.status="Rejeitada";save();toast("Oferta rejeitada.");}else if(b.dataset.action==="copy"){try{await navigator.clipboard.writeText(o.link);toast("Link copiado.");}catch{toast("Não foi possível copiar automaticamente.");}}}));}
function render(){const pending=offers.filter(o=>o.status==="Pendente"),approved=offers.filter(o=>o.status==="Aprovada");$("statTotal").textContent=offers.length;$("statPending").textContent=pending.length;$("statApproved").textContent=approved.length;$("pendingNav").textContent=pending.length;$("approvalCount").textContent=pending.length+" aguardando";const count=Math.min(approved.length,20),pct=Math.round(count/20*100);$("goalCount").textContent=count;$("goalPercent").textContent=pct+"%";$("goalSidebar").textContent=count+" de 20 ofertas";$("goalProgress").style.width=pct+"%";$("goalProgressMain").style.width=pct+"%";
$("recentList").innerHTML=offers.length?offers.slice(0,4).map(o=>card(o,false)).join(""):`<span>🛒</span><b>Nenhuma oferta cadastrada</b><small>Adicione seu primeiro produto para começar.</small><button class="primary-btn" id="firstAddAgain">＋ Cadastrar primeira oferta</button>`;
if($("firstAddAgain"))$("firstAddAgain").addEventListener("click",openDialog);
const search=$("offerSearch")?.value.toLowerCase()||"",platform=$("platformFilter")?.value||"Todas",status=$("statusFilter")?.value||"Todos";
const filtered=offers.filter(o=>(o.name.toLowerCase().includes(search))&&(platform==="Todas"||o.platform===platform)&&(status==="Todos"||o.status===status));
$("offersList").innerHTML=filtered.length?filtered.map(o=>card(o)).join(""):`<div class="empty-state"><span>🔎</span><b>Nenhuma oferta por aqui</b><small>Cadastre um produto ou ajuste os filtros.</small></div>`;
$("approvalList").innerHTML=pending.length?pending.map(o=>card(o)).join(""):`<div class="empty-state"><span>🎉</span><b>Tudo em dia!</b><small>Não há anúncios aguardando aprovação.</small></div>`;
$("scheduledList").innerHTML=approved.length?approved.map(o=>card(o,false)).join(""):`<div class="empty-state"><span>🗓️</span><b>Nenhuma oferta aprovada</b><small>As ofertas aprovadas aparecerão aqui.</small></div>`;
bindActions();}
["offerSearch","platformFilter","statusFilter"].forEach(id=>$(id).addEventListener("input",render));
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));}
render();