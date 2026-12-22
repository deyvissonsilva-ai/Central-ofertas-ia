const $ = (id) => document.getElementById(id);

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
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
function openDialog(){
  $("offerForm").reset();
  delete $("offerForm").dataset.editId;
  $("offerDialog").showModal();
}
["addTop","addOffer","firstAdd"].forEach(id=>$(id).addEventListener("click",openDialog));
["closeDialog","cancelDialog"].forEach(id=>$(id).addEventListener("click",()=>$("offerDialog").close()));
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2600);}
$("productLink").addEventListener("input", () => {
  try {
    const host = new URL($("productLink").value.trim()).hostname.toLowerCase();

    if (host === "shopee.com.br" || host.endsWith(".shopee.com.br")) {
      $("productPlatform").value = "Shopee";
    } else if (
      host === "mercadolivre.com.br" ||
      host.endsWith(".mercadolivre.com.br") ||
      host === "meli.la"
    ) {
      $("productPlatform").value = "Mercado Livre";
    }
  } catch {
    // Aguarda um link válido.
  }
});
$("offerForm").addEventListener("submit",e=>{e.preventDefault();const link=$("productLink").value.trim();if(!/^https?:\/\//i.test(link)){toast("Insira um link válido começando com http:// ou https://.");return;}const editId = Number(e.target.dataset.editId);
if(editId){
  const existing = offers.find(o=>o.id===editId);
  if(existing){
    Object.assign(existing,{
      name:$("productName").value.trim(),
      platform:$("productPlatform").value,
      link:link,
      price:$("productPrice").value,
     commission:$("productCommission").value,
image:$("productImage").value.trim(),
      status:"Pendente"
    });
    delete e.target.dataset.editId;
    e.target.reset();
    $("offerDialog").close();
    save();
    go("offers");
    toast("Oferta atualizada com sucesso.");
    return;
  }
}
offers.unshift({id:Date.now(),name:$("productName").value.trim(),platform:$("productPlatform").value,link,price:$("productPrice").value,commission:$("productCommission").value,image:$("productImage").value.trim(),status:"Pendente",created:new Date().toISOString()});e.target.reset();$("offerDialog").close();save();go("offers");toast("Oferta cadastrada e enviada para aprovação.");});
function card(o,actions=true){return `<article class="offer-card"><div class="product-icon">${o.image && /^https:\/\//i.test(o.image) ? `<img src="${escapeHtml(o.image)}" alt="Produto" style="width:100%;height:100%;object-fit:cover;border-radius:12px;" referrerpolicy="no-referrer">` : (o.platform==="Shopee"?"🛍️":"🤝")}</div><div class="product-info"><h4>${escapeHtml(o.name)}</h4><div class="product-meta"><span>${escapeHtml(o.platform)}</span><span>•</span><span>${o.commission?escapeHtml(o.commission)+"% comissão estimada":"Comissão não informada"}</span></div><div class="product-price">${money(o.price)}</div></div><span class="status ${statusClass(o.status)}">${o.status}</span><div class="product-actions">${actions&&o.status==="Pendente"?`<button class="mini-btn approve" data-action="approve" data-id="${o.id}">✓ Aprovar</button><button class="mini-btn reject" data-action="reject" data-id="${o.id}">Rejeitar</button>`:""}<button class="mini-btn" data-action="copy" data-id="${o.id}">Copiar link</button><button class="mini-btn" data-action="delete" data-id="${o.id}">Excluir</button><button class="mini-btn" data-action="edit" data-id="${o.id}">Editar</button><button class="mini-btn" data-action="generate" data-id="${o.id}">Gerar anúncio</button><button class="mini-btn" data-action="prepare" data-id="${o.id}" style="background:#FF8C00;color:#fff;">Preparar anúncio</button><button class="mini-btn" data-action="whatsapp" data-id="${o.id}" style="background:#25D366;color:#fff;">Compartilhar no WhatsApp</button></div></article>`;}
function bindActions(){document.querySelectorAll("[data-action]").forEach(b=>b.addEventListener("click",async()=>{const o=offers.find(x=>x.id===Number(b.dataset.id));if(!o)return;
if(b.dataset.action==="prepare"){
  const legenda = [
    "\u{1F525} *CONFIRA ESTA OFERTA!*",
    "",
    "\u{1F6CD}\uFE0F "+o.name,
    "\u{1F4B0} "+money(o.price),
    "\u{1F4E6} Plataforma: "+o.platform,
    "",
    "\u{1F6D2} Confira o produto:",
    o.link,
    "",
    "Link de afiliado. Preço sujeito a alteração."
  ].join("\n");

  try {
    await navigator.clipboard.writeText(legenda);
  } catch {
    window.prompt("Copie a legenda:", legenda);
  }

  if(o.image && /^https:\/\//i.test(o.image)){
    try {
      const resposta = await fetch(o.image);
      if(!resposta.ok) throw new Error();
      const blob = await resposta.blob();
      if(!blob.type.startsWith("image/")) throw new Error();

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "produto."+blob.type.split("/")[1];
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),5000);

      toast("Imagem preparada! Cole a legenda no WhatsApp.");
    } catch {
      toast("Não foi possível baixar a imagem.");
    }
  } else {
    toast("Nenhuma imagem cadastrada.");
  }
  return;
}

if(b.dataset.action==="whatsapp"){
  const imagem = o.image || "";
  const anuncio=[
  "\u{1F525} CONFIRA ESTA OFERTA!",
  "",
  "\u{1F6CD}\uFE0F "+o.name,
  "\u{1F4B0} "+money(o.price),
  "\u{1F4E6} Plataforma: "+o.platform,
  "",
  "\u{1F6D2} Confira o produto:",
  o.link,
  "",
  "Link de afiliado. Preço sujeito a alteração."
].join("\n");

  if(imagem && navigator.share && navigator.canShare){
  try{
    const resposta = await fetch(imagem);
    if(!resposta.ok) throw new Error("Imagem indisponível");

    const blob = await resposta.blob();
    if(!blob.type.startsWith("image/")){
      throw new Error("Arquivo inválido");
    }

    const arquivo = new File([blob], "produto."+blob.type.split("/")[1], {
      type: blob.type
    });

    const dados = {
      files: [arquivo],
      text: anuncio
    };

    if(navigator.canShare(dados)){
      try {
  await navigator.clipboard.writeText(anuncio);
} catch {
  window.prompt("Copie a legenda do anúncio:", anuncio);
}

await navigator.share({files: [arquivo]});
      return;
    }
  }catch(erro){
    if(erro.name === "AbortError") return;
  }
}

window.open(
  "https://api.whatsapp.com/send?text="+encodeURIComponent(anuncio),
  "_blank",
  "noopener,noreferrer"
);
  return;
}
  if(b.dataset.action==="generate"){
  const anuncio = [
    "🔥 CONFIRA ESTA OFERTA!",
    "",
    "🛍️ "+o.name,
    "💰 "+money(o.price),
    "📦 Plataforma: "+o.platform,
    "",
    "🛒 Confira o produto:",
    o.link,
    "",
    "Link de afiliado. Preço sujeito a alteração."
  ].join("\n");

 try {
  await navigator.clipboard.writeText(anuncio);
  toast("Anúncio copiado! Cole no WhatsApp.");
} catch {
  window.prompt("Copie seu anúncio:", anuncio);
}
  return;
}
if(b.dataset.action==="edit"){
  openDialog();
  $("offerForm").dataset.editId=o.id;
  $("productName").value=o.name;
  $("productPlatform").value=o.platform;
  $("productLink").value=o.link;
  $("productPrice").value=o.price;
  $("productCommission").value=o.commission;
$("productImage").value=o.image||"";
  return;
}
if(b.dataset.action==="delete"){
  if(confirm("Deseja realmente excluir esta oferta?")){
    offers=offers.filter(x=>x.id!==o.id);
    save();
    toast("Oferta excluída com sucesso.");
  }
  return;
}if(b.dataset.action==="approve"){o.status="Aprovada";save();toast("Oferta aprovada. Ela pode ser programada.");}else if(b.dataset.action==="reject"){o.status="Rejeitada";save();toast("Oferta rejeitada.");}else if(b.dataset.action==="copy"){try{await navigator.clipboard.writeText(o.link);toast("Link copiado.");}catch{toast("Não foi possível copiar automaticamente.");}}}));}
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
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}
render();
