import OBR from "https://cdn.jsdelivr.net/npm/@owlbear-rodeo/sdk@3/+esm";
export{OBR};
/* import dinâmico: se o SDK não tiver algum recurso (ex.: buildShape), só o contorno de arrastar deixa de aparecer */
export const SDK=import("https://cdn.jsdelivr.net/npm/@owlbear-rodeo/sdk@3/+esm").catch(()=>({}));
export const VER="2.8.0",KP="com.op2.fichas/pend",KL="com.op2.fichas/link",KC="com.op2.fichas/cfg",KR="com.op2.fichas/roll",ID="op2-ficha",POPS=[ID,ID+"-b"],POS="op2.pos",XY="op2.xy",WH="op2.wh",UIK="op2.ui",GK="op2.g";
export const lsGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");return v==null?d:v}catch{return d}};
export const lsSet=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{}};
export const E=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
export const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase();
export const D=["d4","d6","d8","d10","d12","d20"],sd=d=>+String(d).slice(1),ar=x=>Array.isArray(x)?x:x?Object.values(x):[];
export const SKA={};
"fis:Acrobacia,Atletismo,Crime,Furtividade,Luta,Pontaria,Vigor;men:Inspecionar,Máquinas,Medicina,Ocultismo,Percepção,Sobrevivência;emo:Animais,Disciplina,Enganação,Intimidar,Intuição,Persuasão".split(";").forEach(g=>{const[a,l]=g.split(":");l.split(",").forEach(n=>SKA[n]=a)});
export const vit=(o,ch)=>{const n=+o.nivel||0,nb=2*Math.floor((+o.nex||0)/10);return ch?{pv:["pv",sd(o.fis)+2*n+((o.arq==="Revigorado"||o.arq==="Forte")?2*n:o.arq==="Equilibrado"?n:0)+(+o.pvx||0)+nb],pd:["pd",sd(o.emo)+2*n+((o.arq==="Disciplinado"||o.arq==="Resoluto")?2*n:o.arq==="Equilibrado"?n:0)+(+o.pdx||0)+nb]}:{pv:["pva",+o.pv||0],pd:["pda",+o.pd||0]}};

/* ---------- configuração ----------
   Sala (todos os jogadores recebem): {u, m}. m é um código PÚBLICO, derivado do código do mestre.
   Ele só dá acesso às fichas que os jogadores importam.
   Mestre (somente neste navegador): código secreto g. Nele ficam monstros, NPCs e fichas do mestre.
   O código secreto nunca vai para a sala. */
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
export const pubDe=async g=>"p"+hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("op2|"+g))).slice(0,24);
export const cfgSala=async()=>{const m=(await OBR.room.getMetadata())[KC];return m&&m.u&&m.m?m:null};
export const lerG=()=>{try{return((JSON.parse(localStorage.getItem(GK)||"null")||{}).g)||""}catch{return""}};
export const salvarG=g=>{try{localStorage.setItem(GK,JSON.stringify({g}))}catch{}};
export const pidSan=s=>String(s||"").replace(/[^\w-]/g,"");
export const meuPid=()=>pidSan(OBR.player.id);
/* contexto = onde ler/gravar: {u, m, e: pasta das fichas, i: pasta das imagens} */
export const ctxMestre=async()=>{const s=await cfgSala(),g=lerG();return s&&g&&await pubDe(g)===s.m?{u:s.u,m:g,e:"e",i:"i"}:null};
export const ctxJog=async p=>{const s=await cfgSala();return s&&p?{u:s.u,m:s.m,e:"p/"+p,i:"pi/"+p}:null};
export const ctxTodos=async()=>{const s=await cfgSala();return s?{u:s.u,m:s.m,e:"p",i:"pi"}:null};

/* ---------- Firebase (REST) ---------- */
const B=c=>`${c.u}/mesas/${c.m}`,U=(c,p)=>`${B(c)}/${c.e}/${p}.json`,UI=(c,k,id)=>`${B(c)}/${c.i}/${k}/${id}.json`;
export const get=(c,p)=>fetch(U(c,p)).then(r=>r.json());
export const put=(c,p,v)=>fetch(U(c,p),{method:"PUT",body:JSON.stringify(v)});
export const patch=(c,p,v)=>fetch(U(c,p),{method:"PATCH",body:JSON.stringify(v)});
export const del=(c,p)=>fetch(U(c,p),{method:"DELETE"});
export const img=(c,k,id)=>fetch(UI(c,k,id)).then(r=>r.json());
export const putImg=(c,k,id,v)=>fetch(UI(c,k,id),v?{method:"PUT",body:JSON.stringify(v)}:{method:"DELETE"});
const setAt=(R,p,v)=>{const k=p.split("/").filter(Boolean);let c=R;k.slice(0,-1).forEach(x=>{if(c[x]==null||typeof c[x]!=="object")c[x]={};c=c[x]});const z=k[k.length-1];v===null?delete c[z]:c[z]=v};
export function conectar(c,cb){const R={},es=new EventSource(`${B(c)}/${c.e}.json`);
const h=e=>{try{const{path,data}=JSON.parse(e.data);
if(e.type==="put"&&path==="/"){for(const k in R)delete R[k];Object.assign(R,data||{})}
else if(e.type==="put")setAt(R,path,data);
else Object.entries(data||{}).forEach(([k,v])=>setAt(R,path.replace(/\/$/,"")+"/"+k,v));
cb(R)}catch{}};
es.addEventListener("put",h);es.addEventListener("patch",h);return es}
export async function diag(c){try{const r=await fetch(`${B(c)}.json?shallow=true`);
if(r.status===401||r.status===403)return"O Firebase recusou o acesso (Permission denied). No Realtime Database, aba Regras, cole as regras que aparecem na aba Sincronia da extensão e clique em Publicar.";
if(r.status===404)return"URL do banco incorreta. Use o endereço que aparece no topo da aba Dados do Realtime Database (não do Firestore).";
if(r.ok)return"O banco responde, mas a conexão em tempo real foi bloqueada. Desative o bloqueador (Brave Shields) para esta página ou teste em outro navegador.";
return`O Firebase respondeu com erro ${r.status}.`}catch{return"Não consegui falar com o Firebase. Confira a URL (https://…firebaseio.com) e se um bloqueador impede o acesso a firebaseio.com."}}

/* ---------- rolagem ---------- */
export function rolar(o,da,db,p={}){
const st=(d,k)=>D[Math.max(0,Math.min(d==="d20"?5:4,D.indexOf(d)+k))],rd=n=>1+Math.floor(Math.random()*n),pc=p.pc,dt=p.dt||0,ds=[st(da,p.k||0),st(db,p.k||0)];
if(p.bx)ds.push(p.bx);if(pc&&o.bonus)ds.push(o.bonus);
const raw=ds.map(d=>rd(sd(d))),pd=pc?o.pav:"",pv=pd?rd(sd(pd)):0,r=pv?raw.map(v=>v<pv?0:v):raw;
const top=[...r].sort((x,y)=>y-x),sum=top.slice(0,3).reduce((s,x)=>s+x,0),RA=top[0],RB=top[top.length-1];
const crit=r.some((v,i)=>v>5&&r.indexOf(v)!==i),fail=raw.every(v=>v===1)||(pv>0&&sum===0),ok=crit||(!fail&&(!dt||sum>=dt));
const res=crit?"Acerto crítico":fail?"Falha crítica":!dt?"":ok?"Sucesso":"Falha";
const dano=p.dmg&&ok?(p.dmg==="ra"?(crit?RA+(top[1]||0):RA):RB)+(p.mod||0):null;
return{raw,r,pv,ds,sum,RA,RB,dt,crit,fail,ok,res,dano}}
export const anunciar=(t,v,oc)=>OBR.broadcast.sendMessage(KR,{t,v},{destination:oc?"LOCAL":"ALL"});

/* ---------- popup da ficha ----------
   O endereço do popup é montado a partir de onde esta extensão está hospedada (import.meta.url),
   para funcionar tanto na raiz do domínio quanto em subpasta (ex.: usuario.github.io/repositorio/).
   O Owlbear não deixa arrastar popups: só dá para reabri-los em outra posição e mudar largura/altura (setWidth/setHeight).
   POS: "L" esquerda, "R" direita, "F" posição livre (XY), vazio = perto do token. WH guarda o tamanho escolhido.
   Usamos dois ids alternados: o popup que se move abre o novo ANTES de se fechar.
   rect = {left, top, w, h} força posição e tamanho (usado ao soltar o arrasto). */
export const LIM={w:260,h:120,W0:380,H0:640};
export async function abrirPop(q,pt,de,rect){
const[W,H]=await Promise.all([OBR.viewport.getWidth(),OBR.viewport.getHeight()]);
const sv=lsGet(WH,null)||{},cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const w=cl(Math.round((rect&&rect.w)||sv.w||LIM.W0),LIM.w,Math.max(LIM.w,W-24)),h=cl(Math.round((rect&&rect.h)||sv.h||Math.min(LIM.H0,H-24)),LIM.h,Math.max(LIM.h,H-24));
let lado="";try{lado=localStorage.getItem(POS)||""}catch{}
const xy=lsGet(XY,null),t0=Math.max(12,Math.round((H-h)/2));
let a;
if(rect&&rect.left!==undefined)a={left:rect.left,top:rect.top};
else if(lado==="L")a={left:12,top:t0};
else if(lado==="F"&&xy)a={left:xy.left,top:xy.top};
else if(lado==="R"||!pt)a={left:W-w-12,top:t0};
else a={left:Math.max(12,Math.min(pt.x+60,W-w-12)),top:Math.max(12,Math.min(pt.y-h/2,H-h-12))};
a={left:Math.round(cl(a.left,12,Math.max(12,W-w-12))),top:Math.round(cl(a.top,12,Math.max(12,H-h-12)))};
const abre=i=>OBR.popover.open({id:POPS[i],url:new URL(`index.html?${q}&i=${i?"b":"a"}&ax=${a.left}&ay=${a.top}&_=${VER}`,import.meta.url).href,width:w,height:h,anchorReference:"POSITION",anchorPosition:a,anchorOrigin:{horizontal:"LEFT",vertical:"TOP"},transformOrigin:{horizontal:"LEFT",vertical:"TOP"},disableClickAway:true});
if(de!==undefined){await abre(de?0:1);await OBR.popover.close(POPS[de])}
else{await fechaPop();await abre(0)}}
export const fechaPop=async()=>{for(const x of POPS)try{await OBR.popover.close(x)}catch{}};

/* ---------- vínculos token ↔ ficha ----------
   O vínculo fica nos metadados do próprio token: KL = {k, id, n, p}
   k: "pj" (ficha de jogador), "chars" (ficha do mestre), "monstros" ou "npcs"; id: id da ficha; n: nome; p: id do jogador dono (só em "pj").
   Excluir o token apaga o vínculo junto: não sobra nada "preso" para desvincular. */
export const ehToken=it=>!!it&&it.type==="IMAGE"&&["CHARACTER","MOUNT","PROP"].includes(it.layer);
export const linkDe=it=>{const l=it&&it.metadata&&it.metadata[KL];return l&&typeof l==="object"&&l.k&&l.id!=null&&l.id!==""?l:null};
export const mesma=(l,k,id,p)=>!!l&&l.k===k&&String(l.id)===String(id)&&String(l.p||"")===String(p||"");
/* o mestre abre qualquer vínculo; o jogador, só os das próprias fichas */
export const podeAbrir=(l,gm)=>!!l&&(gm||(l.k==="pj"&&!!l.p&&l.p===meuPid()));
const enc=encodeURIComponent;
export const abrirDoToken=async(it,l)=>abrirPop(`v=f&k=${enc(l.k)}&id=${enc(l.id)}&n=${enc(l.n||"")}&p=${enc(l.p||"")}&t=${enc(it.id)}`,await OBR.viewport.transformPoint(it.position));

/* grava o vínculo e CONFERE se ficou (sem permissão o Owlbear pode ignorar a alteração em silêncio) */
export async function vincular(ids,l){
const alvo=ids&&ids.length?(await OBR.scene.items.getItems(ids)).filter(ehToken).map(t=>t.id):[];
if(!alvo.length)return{ok:[],nomes:[],erro:"sem-token"};
try{await OBR.scene.items.updateItems(alvo,xs=>xs.forEach(t=>{t.metadata[KL]={k:l.k,id:l.id,n:l.n||"",p:l.p||""}}))}catch{}
const ok=(await OBR.scene.items.getItems(alvo)).filter(t=>mesma(linkDe(t),l.k,l.id,l.p));
return{ok:ok.map(t=>t.id),nomes:ok.map(t=>t.name||""),erro:ok.length?"":"sem-permissao"}}

/* remove o vínculo; tenta apagar a chave e, se ainda sobrar, grava undefined (o SDK aceita as duas formas) */
export async function desvincular(ids){
const todos=[...(ids||[])];let resto=todos;
for(const modo of[0,1]){if(!resto.length)break;
try{await OBR.scene.items.updateItems(resto,xs=>xs.forEach(t=>{if(modo)t.metadata[KL]=undefined;else delete t.metadata[KL]}))}catch{}
resto=(await OBR.scene.items.getItems(resto)).filter(t=>linkDe(t)).map(t=>t.id)}
return{ok:todos.filter(i=>!resto.includes(i)),falhou:resto}}

/* seleciona o(s) token(s) e leva a câmera até eles */
export async function localizar(ids){
if(!ids||!ids.length)return;
try{await OBR.player.select(ids,true)}catch{}
try{const b=await OBR.scene.items.getItemBounds(ids),m=Math.max(b.width,b.height,140)*2.5;
await OBR.viewport.animateToBounds({min:{x:b.center.x-m,y:b.center.y-m},max:{x:b.center.x+m,y:b.center.y+m},width:2*m,height:2*m,center:b.center})}catch{}}

/* lista, ao vivo, os tokens da cena que têm vínculo. cb recebe [{id, nome, l, dono, camada}] só quando algo muda.
   Devolve a função que cancela a observação. */
export function observaTokens(cb){
let off=()=>{},offR=()=>{},morto=0,ult=null;
const emite=its=>{if(morto)return;
const L=its.filter(it=>linkDe(it)).map(it=>({id:it.id,nome:it.name||"",l:linkDe(it),dono:it.createdUserId||"",camada:it.layer})),
s=L.map(x=>[x.id,x.nome,x.l.k,x.l.id,x.l.p||"",x.l.n||""].join("|")).join("\n");
if(s===ult)return;ult=s;cb(L)};
const inicia=async()=>{off();try{off=OBR.scene.items.onChange(emite)}catch{}try{emite(await OBR.scene.items.getItems())}catch{}};
try{offR=OBR.scene.onReadyChange(r=>{if(r)inicia();else{off();off=()=>{};ult=null;emite([])}})}catch{}
OBR.scene.isReady().then(r=>r&&inicia()).catch(()=>{});
return()=>{morto=1;off();offR()}}
