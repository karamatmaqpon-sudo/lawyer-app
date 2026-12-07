import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,sendEmailVerification,signOut} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {initializeFirestore,collection,addDoc,setDoc,doc,deleteDoc,onSnapshot,getDoc,query,where,writeBatch} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./firebase-config.js";
import {LAWS} from "./laws.js";

const fbApp=initializeApp(firebaseConfig),auth=getAuth(fbApp),db=initializeFirestore(fbApp,{experimentalForceLongPolling:true});
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safe=u=>/^https?:\/\//.test(u)?esc(u):"#";
const today=()=>new Date().toLocaleDateString("en-CA");
const fmt=n=>Number(n||0).toLocaleString();
const pub=new URLSearchParams(location.search).get("p");
const MSG={"auth/invalid-email":"Email likhein, jaise ali@gmail.com (khaali ya ghalat hai).","auth/missing-password":"Password likhein (kam az kam 6 harf).","auth/weak-password":"Password kam az kam 6 harf ka rakhein.","auth/email-already-in-use":"Ye email pehle se registered hai. Login dabayein.","auth/invalid-credential":"Email ya password ghalat hai.","auth/user-not-found":"Is email ka account nahi hai. Create account dabayein.","auth/wrong-password":"Password ghalat hai.","auth/network-request-failed":"Internet ka masla hai. Dobara koshish karein.","auth/too-many-requests":"Bohat koshishen ho gayin. Thori der baad try karein."};
const COLS=["cases","clients","hearings","payments","tasks","laws","filings"];
const NAVO=["dash","cases","clients","diary","hearings","filings","payments","tasks","laws","profile","team"];
let lang=localStorage.lang||"en",view="dash",q="",uid=null,ws=null,role="owner",staff=[],me="",su=null,mode="",regName="",lastErr="",hasAdmin=true,prof=null,photo="",unsubs=[],data=Object.fromEntries(COLS.map(c=>[c,[]]));

const TX={
en:{dash:"Dashboard",cases:"Cases",clients:"Clients",diary:"Hearing diary",hearings:"Hearing notes",payments:"Fees and expenses",tasks:"Tasks",laws:"Laws and rules",
 profile:"Profile",filings:"Filings",tom:"Tomorrow's hearings",notif:"Enable notifications",cal:"Add to calendar",wit:"Witness message",mine:"My tasks",msg:"Edit the message, then OK to open WhatsApp",done:"Done",appr:"Approve",rej:"Reject",blk:"Block",pendreq:"staff request(s) waiting for your approval",team:"Team",imp:"Import text",delact:"Remove an Act",invh:"Clerk's email",invn:"Clerks and staff register themselves from the login page. They cannot open the app until you approve them here. Approved staff can add cases, clients, hearings and filings, and see only the tasks assigned to them. No fees, no delete.",add:"+ Add",edit:"Edit",del:"Delete",save:"Save",cancel:"Cancel",search:"Search",out:"Logout",lang:"اردو",wa:"WhatsApp reminder",none:"Nothing here yet. Use + Add.",conf:"Delete this?",
 act:"Active cases",tod:"Hearings today",pend:"Fees pending",rec:"Fees received",exp:"Expenses",open:"Open tasks",up:"Upcoming hearings",
 lawnote:"The built-in list has headings only. Add the official text with + Add and check it against pakistancode.gov.pk."},
ur:{dash:"ڈیش بورڈ",cases:"کیسز",clients:"موکل",diary:"پیشیوں کی ڈائری",hearings:"سماعت نوٹس",payments:"فیس و اخراجات",tasks:"کام",laws:"قانون و قواعد",
 profile:"پروفائل",filings:"فائلنگ",tom:"کل کی پیشیاں",notif:"نوٹیفکیشن آن کریں",cal:"کیلنڈر میں شامل کریں",wit:"شہادت کا پیغام",mine:"میرے کام",msg:"پیغام ٹھیک کریں، پھر OK دبائیں",done:"مکمل",appr:"منظور کریں",rej:"مسترد",blk:"بلاک",pendreq:"اسٹاف درخواستیں آپ کی منظوری کی منتظر ہیں",team:"ٹیم",imp:"متن امپورٹ",delact:"ایکٹ ہٹائیں",invh:"کلرک کی ای میل",invn:"کلرک اور اسٹاف لاگ اِن صفحے سے خود رجسٹر کرتے ہیں۔ جب تک آپ یہاں منظوری نہ دیں وہ ایپ نہیں کھول سکتے۔ منظور شدہ اسٹاف کیسز، موکل، سماعت اور فائلنگ شامل کر سکتا ہے اور صرف اپنے دیے گئے کام دیکھتا ہے۔ فیس نظر نہیں آتی اور حذف نہیں کر سکتا۔",add:"+ نیا",edit:"ترمیم",del:"حذف",save:"محفوظ کریں",cancel:"منسوخ",search:"تلاش کریں",out:"لاگ آؤٹ",lang:"English",wa:"واٹس ایپ یاد دہانی",none:"ابھی کچھ موجود نہیں۔ + نیا دبائیں۔",conf:"حذف کریں؟",
 act:"فعال کیسز",tod:"آج کی پیشیاں",pend:"باقی فیس",rec:"وصول شدہ فیس",exp:"اخراجات",open:"باقی کام",up:"آنے والی پیشیاں",
 lawnote:"بلٹ اِن فہرست میں صرف عنوانات ہیں۔ + نیا سے سرکاری متن شامل کریں اور pakistancode.gov.pk سے تصدیق کریں۔"}};
const t=k=>TX[lang][k]||k;

// form fields: [key,label,type]  type: list=select, "@col"=pick a record, area, date, number
const S={
cases:[["no","Case number"],["title","Title (Plaintiff vs Defendant)"],["court","Court"],["judge","Judge"],["type","Case type",["Civil","Criminal","Family","Revenue","Writ","Other"]],["status","Status",["Active","Pending","Disposed","Appeal"]],["client","Client","@clients"],["opp","Opposing party and lawyer"],["next","Next hearing date","date"],["docs","Documents link (Google Drive etc.)"],["notes","Notes","area"]],
clients:[["name","Name"],["cnic","CNIC"],["phone","WhatsApp number (923001234567)"],["address","Address"]],
hearings:[["case","Case","@cases"],["date","Hearing date","date"],["note","What happened and next step","area"]],
payments:[["case","Case","@cases"],["kind","Kind",["Fee agreed","Fee received","Expense"]],["amount","Amount","number"],["date","Date","date"],["note","Note"]],
tasks:[["case","Case","@cases"],["text","Task"],["due","Due date","date"],["assignee","Assigned to","@team"],["done","Done",["No","Yes"]]],
laws:[["act","Act or rules"],["sec","Section or rule"],["title","Heading"],["text","Text","area"]],
filings:[["case","Case","@cases"],["title","What was filed"],["date","Date","date"],["status","Status",["Prepared","Filed","Objection","Accepted"]],["note","Note","area"]],
profile:[["slug","Link name (letters, numbers, dash)"],["name","Full name"],["title","Designation (e.g. Advocate High Court)"],["enroll","Bar enrollment / licence no."],["courts","Courts you appear in"],["areas","Practice areas","area"],["about","About you","area"],["city","City"],["phone","Phone"],["whatsapp","WhatsApp (923001234567)"],["email","Public email"],["address","Office address"]]};

const rec=(col,id)=>data[col].find(x=>x.id==id);
const cl=(col,id)=>{const r=rec(col,id);return r?esc(col=="cases"?r.no+" "+r.title:r.name):""};
const R={
cases:r=>[`<b>${esc(r.no)}</b> ${esc(r.title)} <span class=tag>${esc(r.status)}</span>`,`${esc(r.court)} / ${esc(r.type)} / ${cl("clients",r.client)}`,r.next?`Next: ${esc(r.next)}`:"",r.docs?`<a href="${safe(r.docs)}" target=_blank rel=noopener>Documents</a>`:""],
clients:r=>[`<b>${esc(r.name)}</b>`,`${esc(r.phone)} ${esc(r.cnic)}`,esc(r.address)],
hearings:r=>[`<b>${cl("cases",r.case)}</b> on ${esc(r.date)}`,esc(r.note)],
payments:r=>[`<b>${esc(r.kind)}</b> ${fmt(r.amount)} on ${esc(r.date)}`,cl("cases",r.case),esc(r.note)],
tasks:r=>[`${r.done=="Yes"?"Done:":"To do:"} ${esc(r.text)}`,`${cl("cases",r.case)} ${r.due?"Due "+esc(r.due):""} ${r.assignee?"/ "+esc(r.assignee):""}`],
filings:r=>[`<b>${esc(r.title)}</b> <span class=tag>${esc(r.status)}</span> ${esc(r.date)}`,cl("cases",r.case),esc(r.note)],
laws:r=>[`<b>${esc(r.act)}</b> / ${esc(r.sec)}`,esc(r.title),r.text?`<pre>${esc(r.text)}</pre>`:""]};

const sum=k=>data.payments.filter(p=>p.kind==k).reduce((a,p)=>a+Number(p.amount||0),0);
const bar=col=>`<div class=bar><input id=q placeholder="${t("search")}" value="${esc(q)}" aria-label="${t("search")}">${col?`<button data-a=add data-c=${col}>${t("add")}</button>`:""}${col=="laws"?`<button class=g data-a=imp>${t("imp")}</button>`+(role=="owner"?`<button class=g data-a=delact>${t("delact")}</button>`:""):""}</div>`;
const item=(col,r,x="")=>`<div class="card item"><div>${R[col](r).filter(Boolean).map((l,i)=>`<div class="${i?"mut":""}">${l}</div>`).join("")}</div><div class=act>${x}<button class=g data-a=edit data-c=${col} data-i=${r.id}>${t("edit")}</button>${role=="owner"?`<button class=r data-a=del data-c=${col} data-i=${r.id}>${t("del")}</button>`:""}</div></div>`;
const none=`<p class=mut>${t("none")}</p>`;
const stat=(l,v)=>`<div class=card><small>${l}</small><h2>${v}</h2></div>`;

const tmr=()=>{const d=new Date();d.setDate(d.getDate()+1);return d.toLocaleDateString("en-CA")};
const staffMails=()=>staff.filter(x=>x.status=="approved").map(x=>x.email);
const ORD={pending:0,approved:1,blocked:2,rejected:3};
const mine=x=>!x.assignee||x.assignee==me;
function wa(c){
 const cu=rec("clients",c.client);
 if(!(cu?.phone||"").replace(/\D/g,""))return "";
 return `<button class="b wa" data-a=wa data-k=r data-i="${c.id}">${t("wa")}</button><button class="b wa" data-a=wa data-k=w data-i="${c.id}">${t("wit")}</button>`;
}
function cal(c){
 const a=c.next.replace(/-/g,""),e=new Date(c.next+"T00:00:00");e.setDate(e.getDate()+1);
 const z=e.toLocaleDateString("en-CA").replace(/-/g,"");
 return `<a class="b" target=_blank rel=noopener href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent("Hearing: "+c.no+" "+c.title)}&dates=${a}/${z}&details=${encodeURIComponent(c.court||"")}">${t("cal")}</a>`;
}
function diary(n=999){
 const d=today(),r=data.cases.filter(c=>c.next&&c.next>=d&&c.status!="Disposed").sort((a,b)=>a.next<b.next?-1:1).slice(0,n);
 return r.length?r.map(c=>`<div class="card item"><div><b>${esc(c.next)}</b> ${c.next==d?`<span class=tag>${t("tod")}</span>`:""}<div>${esc(c.no)} ${esc(c.title)}</div><div class=mut>${esc(c.court)} / ${cl("clients",c.client)}</div></div><div class=act>${wa(c)}${cal(c)}</div></div>`).join(""):none;
}
function list(col){
 const w=q.toLowerCase(),r=data[col].filter(x=>(col!="tasks"||role=="owner"||mine(x))&&(!w||(Object.values(x).join(" ")+R[col](x).join(" ")).toLowerCase().includes(w))).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
 return bar(col)+(r.map(x=>item(col,x,col=="cases"?wa(x):col=="tasks"?`<button class=g data-a=done data-i=${x.id}>${t("done")}</button>`:"")).join("")||none);
}
function laws(){
 const w=q.toLowerCase().split(/\s+/).filter(Boolean);
 const all=[...LAWS,...data.laws].filter(l=>w.every(x=>`${l.act} ${l.sec} ${l.title} ${l.text||""}`.toLowerCase().includes(x))).sort((a,b)=>(w.length==1&&String(b.sec).toLowerCase()==w[0])-(w.length==1&&String(a.sec).toLowerCase()==w[0])).slice(0,80);
 return bar("laws")+all.map(l=>l.id?item("laws",l):`<div class=card>${R.laws(l).filter(Boolean).map((x,i)=>`<div class="${i?"mut":""}">${x}</div>`).join("")}</div>`).join("")+`<p class=note>${t("lawnote")}</p>`;
}
const pendBox=()=>{const n=staff.filter(x=>x.status=="pending").length;return n?`<div class=card style="border-left:4px solid var(--acc)"><b>${n} ${t("pendreq")}</b> <button data-a=nav data-v=team>${t("team")}</button></div>`:""};
const tomBox=()=>{const r=data.cases.filter(c=>c.next==tmr());return r.length?`<div class=card style="border-left:4px solid var(--bad)"><b>${t("tom")}</b>${r.map(c=>`<div>${esc(c.no)} ${esc(c.title)} <span class=mut>${esc(c.court)}</span></div>`).join("")}</div>`:""};
const notifBtn=()=>("Notification" in window&&Notification.permission=="default")?`<p><button class=g data-a=notif>${t("notif")}</button></p>`:"";
function notify(){try{if(!("Notification" in window)||Notification.permission!="granted")return;const k="n"+today(),n=data.cases.filter(c=>c.next==tmr()||c.next==today());if(n.length&&!localStorage[k]){localStorage[k]=1;new Notification("Lawyer Diary",{body:n.map(c=>c.no).join(", ")})}}catch(x){}}
const pubHtml=p=>{
 const ph=(p.whatsapp||"").replace(/\D/g,""),tel=(p.phone||"").replace(/[^\d+]/g,"");
 return `<div style="text-align:center">${/^data:image\//.test(p.photo||"")?`<img class=ph alt="" src="${esc(p.photo)}">`:""}<h2 style="margin:8px 0 0">${esc(p.name)}</h2><div>${esc(p.title)}</div><div class=mut>${esc(p.enroll)}</div><div class=mut>${esc(p.city)}</div></div>`
 +(p.areas?`<h3>Practice areas</h3><pre>${esc(p.areas)}</pre>`:"")+(p.about?`<h3>About</h3><pre>${esc(p.about)}</pre>`:"")+(p.courts?`<h3>Courts</h3><div>${esc(p.courts)}</div>`:"")+(p.address?`<h3>Office</h3><div>${esc(p.address)}</div>`:"")
 +`<div class=act style="margin-top:12px;justify-content:center">${tel?`<a class=b href="tel:${tel}">Call</a>`:""}${ph?`<a class="b wa" href="https://wa.me/${ph}">WhatsApp</a>`:""}${p.email?`<a class=b href="mailto:${esc(p.email)}">Email</a>`:""}</div>`;
};
function profileView(){
 if(!prof)return `<p class=mut>${t("none")}</p><button data-a=pform>${t("add")}</button>`;
 const link=location.origin+"/?p="+prof.id;
 return `<div class=card>${pubHtml(prof)}</div><div class=card><b>${esc(link)}</b><div class=act style="margin-top:8px"><button data-a=copy data-u="${esc(link)}">Copy link</button><a class="b wa" target=_blank rel=noopener href="https://wa.me/?text=${encodeURIComponent(link)}">WhatsApp</a><button class=g data-a=pform>${t("edit")}</button></div></div>`;
}
async function showPub(){
 $("#ld").hidden=true;$("#pub").hidden=false;
 try{const d=await getDoc(doc(db,"profiles",pub.toLowerCase()));$("#pub").innerHTML=d.exists()?`<main><div class=card>${pubHtml(d.data())}</div></main>`:"<main><p>Profile not found.</p></main>"}
 catch(x){$("#pub").innerHTML="<main><p>Could not load profile.</p></main>"}
}
const shrink=f=>new Promise(ok=>{const i=new Image();i.onload=()=>{const c=document.createElement("canvas"),k=Math.min(1,240/Math.min(i.width,i.height));c.width=i.width*k;c.height=i.height*k;c.getContext("2d").drawImage(i,0,0,c.width,c.height);ok(c.toDataURL("image/jpeg",.8))};i.src=URL.createObjectURL(f)});
function profileForm(){
 $("#f").dataset.c="profile";$("#f").dataset.i="";photo="";
 const r=prof||{};
 $("#f").innerHTML=`<h3>${t("profile")}</h3>`+S.profile.map(([k,lab,ty])=>`<label>${lab}${ty=="area"?`<textarea name=${k} rows=3>${esc(r[k])}</textarea>`:`<input name=${k} value="${esc(r[k])}" ${k=="slug"&&prof?"readonly":""}>`}</label>`).join("")+`<label>Photo<input type=file id=pf accept="image/*"></label><button>${t("save")}</button> <button type=button class=g data-a=x>${t("cancel")}</button>`;
 $("#dlg").showModal();
}
const V={
dash:()=>`<div class=grid>${stat(t("act"),data.cases.filter(c=>c.status=="Active").length)}${stat(t("tod"),data.cases.filter(c=>c.next==today()).length)}${role=="owner"?stat(t("pend"),fmt(sum("Fee agreed")-sum("Fee received")))+stat(t("rec"),fmt(sum("Fee received")))+stat(t("exp"),fmt(sum("Expense"))):""}${stat(t("open"),data.tasks.filter(x=>x.done!="Yes"&&(role=="owner"||mine(x))).length)}</div>${pendBox()}${notifBtn()}${tomBox()}<h3>${t("up")}</h3>${diary(5)}`,
diary:()=>diary(),laws,profile:()=>profileView(),team:()=>`<div class=card><b>${t("team")}</b><p class=note>${t("invn")}</p></div>`+(staff.length?[...staff].sort((a,b)=>(ORD[a.status]??9)-(ORD[b.status]??9)).map(x=>`<div class="card item"><div><b>${esc(x.name)}</b> <span class=tag>${esc(x.status)}</span><div class=mut>${esc(x.email)}</div></div><div class=act>${x.status!="approved"?`<button data-a=stf data-k=approved data-i="${x.id}">${t("appr")}</button>`:`<button class=g data-a=stf data-k=blocked data-i="${x.id}">${t("blk")}</button>`}${x.status=="pending"?`<button class=g data-a=stf data-k=rejected data-i="${x.id}">${t("rej")}</button>`:""}<button class=r data-a=delstaff data-i="${x.id}">${t("del")}</button></div></div>`).join(""):none),
cases:()=>list("cases"),filings:()=>list("filings"),clients:()=>list("clients"),hearings:()=>list("hearings"),payments:()=>list("payments"),tasks:()=>list("tasks")};

function render(){
 if(!uid)return;
 const keep=document.activeElement?.id=="q";
 document.documentElement.lang=lang;document.documentElement.dir=lang=="ur"?"rtl":"ltr";
 $("#nav").innerHTML=(role=="owner"?NAVO:NAVO.filter(k=>!["payments","team","profile"].includes(k))).map(k=>`<button class="${k==view?"on":""}" data-a=nav data-v=${k}>${t(k)}${k=="team"&&staff.some(x=>x.status=="pending")?" ("+staff.filter(x=>x.status=="pending").length+")":""}</button>`).join("");
 document.documentElement.style.setProperty("--nh",$("#nav").offsetHeight+"px");
 $("#lg").textContent=t("lang");$("#lo").textContent=t("out");
 $("#main").innerHTML=V[view]();
 if(keep){const i=$("#q");i.focus();i.setSelectionRange(999,999)}
 notify();
}

function form(col,id){
 const r=id?rec(col,id):{};
 $("#f").dataset.c=col;$("#f").dataset.i=id||"";
 $("#f").innerHTML=`<h3>${t(col)}</h3>`+S[col].map(([k,lab,ty])=>{
  const v=esc(r[k]);
  if(Array.isArray(ty))return `<label>${lab}<select name=${k}>${ty.map(o=>`<option ${o==r[k]?"selected":""}>${o}</option>`).join("")}</select></label>`;
  if(typeof ty=="string"&&ty[0]=="@"){const c=ty.slice(1);return `<label>${lab}<select name=${k}><option value="">-</option>${(c=="team"?[...staffMails(),...(r[k]&&!staffMails().includes(r[k])?[r[k]]:[])].map(x=>({id:x,name:x})):data[c]).map(o=>`<option value="${o.id}" ${o.id==r[k]?"selected":""}>${esc(c=="cases"?o.no+" "+o.title:o.name)}</option>`).join("")}</select></label>`}
  if(ty=="area")return `<label>${lab}<textarea name=${k} rows=4>${v}</textarea></label>`;
  return `<label>${lab}<input name=${k} type="${ty||"text"}" value="${v}"></label>`;
 }).join("")+`<button>${t("save")}</button> <button type=button class=g data-a=x>${t("cancel")}</button>`;
 $("#dlg").showModal();
}
function importForm(){
 $("#f").dataset.c="import";$("#f").dataset.i="";
 $("#f").innerHTML=`<h3>${t("imp")}</h3><label>Act or rules name<input name=act required></label><label>Text file (.txt)<input type=file id=tf accept=".txt,text/plain"></label><label>Or paste text<textarea name=text rows=8></textarea></label><p class=note>Each section must start on a new line with its number, like "302. Punishment of qatl-i-amd.—..." or "Rule 5. ...". Sections are found automatically; you confirm the count before saving.</p><button>${t("save")}</button> <button type=button class=g data-a=x>${t("cancel")}</button>`;
 $("#dlg").showModal();
}
function parseLaw(txt){
 const out=[];let cur=null,last=0;
 for(const line of txt.split(/\r?\n/)){
  const m=line.match(/^\s*(?:(?:Rule|Section|Sec\.|Article|Art\.)\s*)?(\d{1,4}(?:-?[A-Z]{1,2})?(?:\(\d+\))?)\s*[.\-–—:]\s+(\S.*)/i);
  if(m&&parseInt(m[1])>=last){last=parseInt(m[1]);cur={sec:m[1],head:m[2],text:line.trim()};out.push(cur)}
  else if(cur&&line.trim())cur.text+="\n"+line.trim();
 }
 return out.map(x=>({sec:x.sec,title:x.head.split(/[—–]|\.\s/)[0].slice(0,140),text:x.text}));
}
$("#f").addEventListener("change",async e=>{if(e.target.id=="pf"&&e.target.files[0])photo=await shrink(e.target.files[0]);if(e.target.id=="tf"&&e.target.files[0])$("#f").elements.text.value=await e.target.files[0].text()});
$("#f").onsubmit=async e=>{
 e.preventDefault();
 const {c,i}=e.target.dataset,o=Object.fromEntries(new FormData(e.target));
 if(c=="profile"){
  const slug=(o.slug||"").toLowerCase().replace(/[^a-z0-9-]/g,"");
  if(slug.length<3)return alert("Link name needs at least 3 letters or numbers.");
  try{await setDoc(doc(db,"profiles",slug),{...o,slug,photo:photo||prof?.photo||"",owner:uid,updatedAt:Date.now()});$("#dlg").close()}
  catch(x){alert("Could not save. This link name may already be taken.")}
  return;
 }
 if(c=="import"){
  const rows=parseLaw(o.text||"");
  if(!rows.length)return alert("No sections found. Each section must start on a new line with its number.");
  if(!confirm(rows.length+" sections found (first: "+rows[0].sec+", last: "+rows[rows.length-1].sec+"). Save?"))return;
  try{for(let k=0;k<rows.length;k+=400){const b=writeBatch(db);rows.slice(k,k+400).forEach(r=>b.set(doc(collection(db,"users",ws,"laws")),{act:o.act,...r,createdAt:Date.now()}));await b.commit()}$("#dlg").close()}catch(x){alert(x.message)}
  return;
 }
 try{
  if(i)await setDoc(doc(db,"users",ws,c,i),{...o,createdAt:rec(c,i)?.createdAt||Date.now()});
  else await addDoc(collection(db,"users",ws,c),{...o,createdAt:Date.now()});
  $("#dlg").close();
 }catch(x){alert(x.message)}
};

document.addEventListener("click",async e=>{
 const b=e.target.closest("[data-a]");if(!b)return;
 const {a,c,i,v}=b.dataset;
 if(a=="nav"){view=v;q="";render()}
 else if(a=="add"||a=="edit")form(c,i);
 else if(a=="del"){if(confirm(t("conf")))await deleteDoc(doc(db,"users",ws,c,i))}
 else if(a=="lang"){lang=lang=="en"?"ur":"en";localStorage.lang=lang;render()}
 else if(a=="out")signOut(auth);
 else if(a=="x")$("#dlg").close();
 else if(a=="imp")importForm();
 else if(a=="pform")profileForm();
 else if(a=="copy")navigator.clipboard.writeText(b.dataset.u).then(()=>alert("Copied"));
 else if(a=="done")await setDoc(doc(db,"users",ws,"tasks",i),{done:"Yes"},{merge:true});
 else if(a=="notif")Notification.requestPermission().then(render);
 else if(a=="wa"){
  const cs=rec("cases",i),cu=rec("clients",cs.client),p=(cu.phone||"").replace(/\D/g,"");
  const d=b.dataset.k=="w"?`Assalam o Alaikum ${cu.name}, case ${cs.no} ki tarikh ${cs.next||""} ko shahadat (gawahi) hai. Barae meherbani ${cs.court||""} me waqt par hazir hon.`:`Assalam o Alaikum ${cu.name}, aap ke case ${cs.no} (${cs.title}) ki agli tarikh ${cs.next||""} hai. ${cs.court||""}`;
  const m=prompt(t("msg"),d);if(m)window.open("https://wa.me/"+p+"?text="+encodeURIComponent(m),"_blank","noopener");
 }
 else if(a=="stf")await setDoc(doc(db,"staff",i),{status:b.dataset.k},{merge:true});
 else if(a=="delstaff"){if(confirm(t("conf")))await deleteDoc(doc(db,"staff",i))}
 else if(a=="delact"){const n=prompt("Exact Act name to remove:");if(!n)return;const r=data.laws.filter(l=>l.act==n);if(!r.length)return alert("Not found");if(!confirm(r.length+" sections will be deleted. Continue?"))return;for(let k=0;k<r.length;k+=400){const w=writeBatch(db);r.slice(k,k+400).forEach(l=>w.delete(doc(db,"users",ws,"laws",l.id)));await w.commit()}}
 else if(a=="showreg"){$("#auth").hidden=true;$("#reg").hidden=false;$("#rerr").textContent="";$("#regnote").textContent=hasAdmin?"Clerk / staff registration. You can use the app only after the admin approves you.":"No admin exists yet. This first account becomes the admin (the advocate)."}
 else if(a=="back"){$("#reg").hidden=true;$("#auth").hidden=false}
 else if(a=="refresh")location.reload();
 else if(a=="in"||a=="reg"){
  const reg=a=="reg",em=(reg?$("#re"):$("#em")).value.trim(),pw=(reg?$("#rp"):$("#pw")).value,er=$(reg?"#rerr":"#err");
  er.textContent="";
  if(reg){regName=$("#rn").value.trim();if(!regName){er.textContent="Naam likhein.";return}}
  const old=b.textContent;b.disabled=true;b.textContent="Please wait...";
  const tm=setTimeout(()=>{er.textContent="Taking long. Check your internet, VPN or ad blocker, then try again."},10000);
  try{await(reg?createUserWithEmailAndPassword:signInWithEmailAndPassword)(auth,em,pw)}
  catch(x){er.textContent=MSG[x.code]||x.message}
  clearTimeout(tm);b.disabled=false;b.textContent=old;
 }
});
$("#main").addEventListener("input",e=>{if(e.target.id=="q"){q=e.target.value;render()}});

function begin(w,r){
 unsubs.forEach(f=>f());unsubs=[];
 ws=w;role=r;data=Object.fromEntries(COLS.map(c=>[c,[]]));prof=null;staff=[];
 if(r!="owner"&&["payments","team","profile"].includes(view))view="dash";
 COLS.filter(c=>r=="owner"||c!="payments").forEach(c=>unsubs.push(onSnapshot(collection(db,"users",w,c),s=>{data[c]=s.docs.map(d=>({id:d.id,...d.data()}));render()},e=>console.error(e))));
 if(r=="owner"){
  unsubs.push(onSnapshot(collection(db,"staff"),s=>{staff=s.docs.map(d=>({id:d.id,...d.data()}));render()},e=>console.error(e)));
  unsubs.push(onSnapshot(query(collection(db,"profiles"),where("owner","==",uid)),s=>{const d=s.docs[0];prof=d?{id:d.id,...d.data()}:null;render()},e=>console.error(e)));
 }
 render();
}
const tmo=(p,ms=12000)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error("timeout")),ms))]);
async function getAdmin(){const d=await tmo(getDoc(doc(db,"settings","admin")));return d.exists()?d.data().uid:null}
function showWait(st){
 $("#ld").hidden=true;unsubs.forEach(f=>f());unsubs=[];mode="wait";
 $("#app").hidden=true;$("#auth").hidden=true;$("#reg").hidden=true;$("#wait").hidden=false;
 $("#wt").textContent=st=="pending"?"Waiting for admin approval":st=="error"?"Could not check your access":"Access not allowed";
 $("#wm").textContent=st=="pending"?"Your registration is received. You can use the app after the admin approves you. This page opens by itself once you are approved.":st=="error"?"Check your internet and press Check again."+(lastErr?" (Reason: "+lastErr+")":""):"The admin has not allowed access for this account. Please contact the admin.";
}
if(pub)showPub();else onAuthStateChanged(auth,async u=>{
 unsubs.forEach(f=>f());unsubs=[];if(su){su();su=null}mode="";
 if(!u){uid=ws=null;$("#ld").hidden=true;$("#app").hidden=true;$("#wait").hidden=true;$("#reg").hidden=true;$("#auth").hidden=false;try{hasAdmin=!!(await getAdmin())}catch(e){hasAdmin=true}return}
 me=(u.email||"").toLowerCase();uid=u.uid;
 $("#auth").hidden=true;$("#reg").hidden=true;$("#ld").hidden=false;$("#ldm").textContent="";
 let a=null;
 try{a=await getAdmin();if(!a){await tmo(setDoc(doc(db,"settings","admin"),{uid:u.uid}));a=u.uid}}
 catch(e){lastErr=e.code||e.message;try{a=await getAdmin()}catch(e2){lastErr=e2.code||e2.message;a=null}}
 if(!a)return showWait("error");
 if(a==u.uid){mode="owner";$("#ld").hidden=true;$("#wait").hidden=true;$("#app").hidden=false;begin(u.uid,"owner");return}
 showWait("pending");
 su=onSnapshot(doc(db,"staff",u.uid),async d=>{
  if(!d.exists()){try{await tmo(setDoc(doc(db,"staff",u.uid),{name:regName||me,email:me,status:"pending",createdAt:Date.now()}))}catch(e){showWait("error")}return}
  const st=d.data().status;
  if(st=="approved"){if(mode!="staff"){mode="staff";$("#wait").hidden=true;$("#app").hidden=false;begin(a,"junior")}}
  else showWait(st);
 },e=>{lastErr=e.code||e.message;showWait("error")});
});
