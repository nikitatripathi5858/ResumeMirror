const $=id=>document.getElementById(id);
const STOP=new Set("with that this from will have your their they them must should able work working team role job years year experience strong good skills knowledge looking join using including required preferred candidate company about other such well more into over also what when where who our you are and the for".split(" "));
const VERBS=/^(built|created|developed|designed|led|improved|reduced|increased|automated|implemented|managed|handled|used|analyzed|wrote|launched|tested|deployed|optimized|delivered|organized|trained|prepared|maintained|integrated|migrated)\b/i;

// KMP search that only accepts whole words, so "java" does not match "javascript"
function has(text,p){
  if(!p)return false;
  const l=[0];for(let i=1,k=0;i<p.length;i++){while(k&&p[i]!==p[k])k=l[k-1];if(p[i]===p[k])k++;l[i]=k}
  for(let i=0,k=0;i<text.length;i++){
    while(k&&text[i]!==p[k])k=l[k-1];
    if(text[i]===p[k])k++;
    if(k===p.length){
      const a=text[i-p.length+1-1]||" ",b=text.slice(i+1,i+3);
      if(!/[a-z0-9]/.test(a)&&!/^([a-z0-9+#]|\.[a-z0-9])/.test(b))return true;
      k=l[k-1];
    }
  }
  return false;
}
const norm=s=>s.toLowerCase().replace(/\s+/g," ");

// A keyword counts if any of its spellings is present
const variants=k=>SYNONYMS.find(g=>g.includes(k))||[k];
const found=(text,k)=>variants(k).some(v=>has(text,v));

// Scanned PDF: draw each page and read it with Tesseract, inside the browser
async function ocr(doc,say){
  if(!window.Tesseract)await new Promise((ok,no)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";s.onload=ok;s.onerror=no;document.head.append(s)});
  const worker=await Tesseract.createWorker("eng"),pages=Math.min(doc.numPages,3);
  let text="";
  try{for(let i=1;i<=pages;i++){
    say(`Scanned PDF: reading page ${i} of ${pages}…`);
    const page=await doc.getPage(i),viewport=page.getViewport({scale:2}),canvas=document.createElement("canvas");
    canvas.width=viewport.width;canvas.height=viewport.height;
    await page.render({canvasContext:canvas.getContext("2d"),viewport}).promise;
    text+=(await worker.recognize(canvas)).data.text+"\n";
  }}finally{await worker.terminate()}
  return text;
}

// Word bullets are list items, so write them back as "-" lines
const htmlLines=h=>h.replace(/<li>/g,"\n- ").replace(/<\/(p|h[1-6]|li|tr|ul|ol)>|<br \/>/g,"\n").replace(/<\/t[dh]>/g," ");
async function readDocx(file){
  if(!window.mammoth)await new Promise((ok,no)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/mammoth@1.11.0/mammoth.browser.min.js";s.onload=ok;s.onerror=no;document.head.append(s)});
  const {value}=await mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()});
  return new DOMParser().parseFromString(htmlLines(value),"text/html").body.textContent.replace(/\n\s*\n+/g,"\n");
}

function analyze(cv,jd,role){
  const t=norm(cv),j=norm(jd);
  let keys;
  if(j.trim()){
    const known=[...new Set([...Object.values(ROLES).flat(),"c#","aws","azure","docker","django","flask","mysql","mongodb","communication","typescript"])].filter(k=>found(j,k));
    const count={};(j.match(/[a-z][a-z+#-]{3,}/g)||[]).forEach(w=>{if(!STOP.has(w))count[w]=(count[w]||0)+1});
    const extra=Object.keys(count).filter(w=>count[w]>1&&!known.some(k=>variants(k).some(v=>v.includes(w)))).sort((a,b)=>count[b]-count[a]).slice(0,8);
    keys=[...known,...extra];
  }else keys=[...ROLES[role]];
  const hit=keys.filter(k=>found(t,k)),miss=keys.filter(k=>!hit.includes(k)),fix=[];
  const heads=["skills","projects|experience|internship","education"]; // experience is optional
  const lost=heads.filter(h=>!new RegExp("^\\s*(technical |work |academic )?("+h+")\\b","im").test(cv));
  lost.forEach(h=>fix.push(`Add a clear “${h.split("|")[0]}” heading.`));
  const bullets=cv.split("\n").map(s=>s.trim()).filter(s=>/^[-•*▪●]/.test(s)).map(s=>s.slice(1).trim());
  const nums=bullets.filter(b=>/\d/.test(b)).length,verbs=bullets.filter(b=>VERBS.test(b)).length;
  if(!bullets.length)fix.push("Describe your projects (and experience, if any) as bullet points starting with “-”.");
  bullets.filter(b=>!VERBS.test(b)).slice(0,3).forEach(b=>fix.push(`Start with an action verb: “${b.slice(0,60)}”`));
  bullets.filter(b=>!/\d/.test(b)).slice(0,3).forEach(b=>fix.push(`Add a true number (users, time saved, size): “${b.slice(0,60)}”`));
  const email=/\S+@\S+\.\S+/.test(cv),phone=/\+?\d[\d\s-]{8,}\d/.test(cv),words=(cv.match(/\S+/g)||[]).length;
  if(!email)fix.push("Add your email address.");
  if(!phone)fix.push("Add your phone number.");
  if(words<200)fix.push("This is short. Aim for about 300 to 700 words.");
  if(words>800)fix.push("This is long. Cut it to the most relevant points.");
  const blanks=(cv.match(/\[[^\]\n]+\]/g)||[]).length;
  if(blanks)fix.unshift(`Fill or delete ${blanks} [placeholder] fields.`);
  const parts={
    Keywords:keys.length?Math.round(50*hit.length/keys.length):0,
    Sections:Math.round(20*(3-lost.length)/3),
    Impact:bullets.length?Math.round(10*(nums+verbs)/bullets.length):0,
    Basics:(email?3:0)+(phone?3:0)+(words>=200&&words<=800?4:0)};
  const score=Math.max(0,Object.values(parts).reduce((a,b)=>a+b)-Math.min(blanks*3,30));
  return {score,parts,hit,miss,fix};
}

if(typeof document!=="undefined"){
const esc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
// [key, label, example, multiline]
const STEPS={
Details:[["name","Full name","Your Name"],["city","City","Your City"],["phone","Phone","+91 00000 00000"],["email","Email","you@example.com"],["link","LinkedIn or GitHub","linkedin.com/in/yourname"]],
Summary:[["summary","Two lines about you","Final-year student aiming for a software role, with projects in web development.",1]],
Skills:[["skills","Skills, separated by commas","Python, Java, SQL, Git",1]],
Experience:[["experience","Internship or job (optional, leave empty if you have none)","Software Intern, Company Name | Jun 2026 to Aug 2026\n- Built a report tool that saved 5 hours a week",1]],
Projects:[["projects","Project name, then points starting with -","Library Management System | Java, MySQL\n- Developed book search for 500 records",1]],
Education:[["education","Degree, college, year, marks","B.Tech Computer Science, College Name | 2027 | CGPA 0.0",1]]};
const FIELDS=Object.values(STEPS).flat(),names=Object.keys(STEPS),KEY="redline";
let data={},step=0,prev="";
try{data=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
const contact=v=>["city","phone","email","link"].map(v).filter(Boolean).join(" | ");
const sections=names.slice(1);
function paper(v,ghost){
  const g=k=>data[k]&&!ghost?esc(data[k]):ghost?`<span class="ghost">${esc(FIELDS.find(f=>f[0]===k)[2])}</span>`:"";
  return `<h2>${g("name")||'<span class="ghost">Your Name</span>'}</h2><p class="c">${contact(g)}</p>`+
    sections.map(s=>{const t=g(s.toLowerCase());return t?`<h3>${s}</h3><p>${t}</p>`:""}).join("");
}
const asText=()=>[data.name,contact(k=>data[k]),...sections.map(s=>data[s.toLowerCase()]?`\n${s.toUpperCase()}\n${data[s.toLowerCase()]}`:"")].filter(Boolean).join("\n");
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(data))}catch{}};
const preview=()=>$("preview").innerHTML=paper();
function form(){
  $("tabs").innerHTML=names.map((n,i)=>`<button data-i="${i}" class="${i===step?"on":""}">${n}</button>`).join("");
  $("form").innerHTML=STEPS[names[step]].map(([k,l,ex,multi])=>`<label for="f_${k}">${l}</label>`+(multi?`<textarea id="f_${k}" data-k="${k}" rows="7" placeholder="${esc(ex)}">${esc(data[k]||"")}</textarea>`:`<input id="f_${k}" data-k="${k}" placeholder="${esc(ex)}" value="${esc(data[k]||"")}">`)).join("");
  $("back").disabled=!step;$("next").disabled=step===names.length-1;preview();
}
$("form").oninput=e=>{data[e.target.dataset.k]=e.target.value;save();preview()};
$("tabs").onclick=e=>{if(e.target.dataset.i){step=+e.target.dataset.i;form()}};
$("back").onclick=()=>{step--;form()};$("next").onclick=()=>{step++;form()};
let armed=false;
$("clear").onclick=()=>{if(!armed){armed=true;$("clear").textContent="Click again to erase";return}armed=false;$("clear").textContent="Clear all";data={};step=0;save();form()};
$("pdf").onclick=()=>{$("print").innerHTML=$("preview").innerHTML;$("print").querySelectorAll(".ghost").forEach(x=>x.remove());window.print()};
$("send").onclick=()=>{$("cv").value=asText();location.hash="check";check()};
const opts=(el,o)=>el.innerHTML=Object.keys(o).map(k=>`<option>${k}</option>`).join("");
opts($("role"),ROLES);
function check(){
  if(!$("cv").value.trim()){$("out").textContent="Upload or paste your resume first.";return}
  const r=analyze($("cv").value,$("jd").value,$("role").value),max={Keywords:50,Sections:20,Impact:20,Basics:10};
  const tags=(a,c)=>a.map(k=>`<span class="${c}">${esc(k)}</span>`).join("")||"None";
  $("out").innerHTML=`<div><span id="score">${r.score}</span> / 100 readiness estimate</div>`+
    Object.entries(r.parts).map(([k,v])=>`<label>${k} ${v}/${max[k]}</label><progress value="${v}" max="${max[k]}"></progress>`).join("")+
    `<h3>What to change</h3><ul>${r.fix.map(f=>`<li>${esc(f)}</li>`).join("")||"<li>No basic problems found.</li>"}</ul><h3>Missing keywords</h3>${tags(r.miss,"miss")}<p>Add only the ones that are true for you.</p><h3>Found</h3>${tags(r.hit,"hit")}`;
}
$("run").onclick=check;
["cv","jd","role"].forEach(id=>$(id).oninput=()=>{if($("score"))check()});
const set=v=>{prev=$("cv").value;$("cv").value=v;if($("score"))check()};
$("undo").onclick=()=>set(prev);
$("human").onclick=()=>{let v=$("cv").value,n=0;
  PLAIN.forEach(([a,b])=>v=v.replace(new RegExp("\\b"+a,"gi"),m=>{n++;return m[0]!==m[0].toLowerCase()&&b?b[0].toUpperCase()+b.slice(1):b}));
  if(n)set(v);$("msg").textContent=n?`Simplified ${n} phrases. Undo reverses it.`:"No stock phrases found."};
$("file").onchange=async e=>{const f=e.target.files[0];if(!f)return;$("msg").textContent="Reading file…";
  try{let text;
    if(f.name.toLowerCase().endsWith(".pdf")){
      const base="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/";
      const lib=await import(base+"pdf.min.mjs");lib.GlobalWorkerOptions.workerSrc=base+"pdf.worker.min.mjs";
      const doc=await lib.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise;
      text="";for(let i=1;i<=doc.numPages;i++){const c=await(await doc.getPage(i)).getTextContent();text+=c.items.map(x=>x.str+(x.hasEOL?"\n":"")).join("")+"\n"}
      if(text.trim().length<50)text=await ocr(doc,m=>$("msg").textContent=m);
    }else if(f.name.toLowerCase().endsWith(".docx"))text=await readDocx(f);
    else text=await f.text();
    if(!text.trim())throw Error();
    set(text);$("msg").textContent="File loaded. Check the text: scanned pages can have reading mistakes.";
  }catch{$("msg").textContent="Couldn’t read that file. Use PDF, DOCX or TXT, or paste the text. Old .doc files are not supported."}
  e.target.value=""};
function route(){
  const p=["sample","build","check"].includes(location.hash.slice(1))?location.hash.slice(1):"home";
  document.querySelectorAll("[data-page]").forEach(s=>s.classList.toggle("on",s.dataset.page===p));
  document.querySelectorAll("nav a").forEach(a=>a.classList.toggle("on",a.hash==="#"+p));
  scrollTo(0,0);
}
addEventListener("hashchange",route);
$("sample").innerHTML=paper(null,true);form();route();
}
