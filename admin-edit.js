/* admin-edit.js — শুধু MOSTAFIJ-এর জন্য "সংশোধন মোড"
   পাসওয়ার্ড দিয়ে খোলে, অ্যাপের প্রায় সব তথ্য (লেনদেন, জমা/নেওয়া, হাতের টাকা, পার্টি, ব্যবহারকারী, বেতন...) বদলানো বা মোছা যায়। */
(function(){
if(window.__adm)return;window.__adm=1;
var TB={sale_retail:"খুচরা বিক্রি",sale_wholesale:"পাইকারি বিক্রি",purchase:"মাল কেনা",expense:"অন্যান্য খরচ",deposit:"ব্যাংকে জমা",withdraw:"ব্যাংক থেকে তোলা",recv:"বাকি পেলাম",pay:"বাকি দিলাম",opening:"শুরুর টাকা"};
var COLS=[["__money","💰 টাকা কোথায়"],["entries","লেনদেন"],["deposits","জমা/নেওয়া"],["holds","হাতের টাকা"],["parties","পার্টি"],["users","ব্যবহারকারী"],["payroll","বেতন"]];
var col="entries",docs=[],cur=null,q="",lim=60,busy=false,ov=null,btn=null,pwOK=0,parties=[],extra=0;
function DB(){return typeof db!=="undefined"?db:null}
function ME(){return typeof me!=="undefined"?me:null}
function UI(){return (typeof S!=="undefined"&&S&&S.uinfo)||{}}
function myName(){var u=UI()[ME()]||{};return u.name||(typeof myUser!=="undefined"&&myUser&&myUser.name)||""}
function allowed(){try{return typeof isOwner==="function"&&isOwner()&&String(myName()).trim().toUpperCase()==="MOSTAFIJ"}catch(e){return false}}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function money(n){return "৳"+Math.round(+n||0).toLocaleString("bn-BD")}
function $(id){return document.getElementById(id)}
function nameOf(u){return (UI()[u]||{}).name||u||""}
function ls(k){try{return localStorage.getItem(k)||""}catch(e){return""}}
function lset(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function hex(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return ("0"+x.toString(16)).slice(-2)}).join("")}
async function hash(pw,salt){
 var enc=new TextEncoder(),k=await crypto.subtle.importKey("raw",enc.encode(pw),"PBKDF2",false,["deriveBits"]);
 return hex(await crypto.subtle.deriveBits({name:"PBKDF2",salt:enc.encode(salt),iterations:150000,hash:"SHA-256"},k,256));
}
function modal(title,fields,okText){
 return new Promise(function(res){
  var m=document.createElement("div");
  m.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:400;display:flex;align-items:center;justify-content:center;padding:16px";
  m.innerHTML='<div class="card" style="max-width:380px;width:100%;margin:0"><b>'+title+'</b>'+fields.map(function(f){return '<input id="m_'+f.id+'" type="'+(f.type||"text")+'" placeholder="'+f.ph+'" autocomplete="off">'}).join("")+'<div style="display:flex;gap:8px;margin-top:8px"><button class="p" id="m_ok">'+okText+'</button><button class="s" id="m_no">বাতিল</button></div></div>';
  document.body.appendChild(m);
  var done=function(v){m.remove();res(v)};
  m.querySelector("#m_ok").onclick=function(){var v={};fields.forEach(function(f){v[f.id]=m.querySelector("#m_"+f.id).value});done(v)};
  m.querySelector("#m_no").onclick=function(){done(null)};
  var first=m.querySelector("input");if(first)first.focus();
 });
}
async function unlock(){
 if(Date.now()<pwOK)return true;
 var h=ls("adm_h"),s=ls("adm_s");
 if(!h){
  var v=await modal("🔐 সংশোধন-পাসওয়ার্ড বানান (শুধু আপনার জন্য)",[{id:"a",type:"password",ph:"নতুন পাসওয়ার্ড (৬+ অক্ষর)"},{id:"b",type:"password",ph:"আবার লিখুন"}],"সংরক্ষণ");
  if(!v)return false;
  if(v.a.length<6||v.a!==v.b){alert("পাসওয়ার্ড মেলেনি বা ৬ অক্ষরের কম");return false}
  var salt=Math.random().toString(36).slice(2)+Date.now().toString(36);
  lset("adm_s",salt);lset("adm_h",await hash(v.a,salt));pwOK=Date.now()+600000;return true;
 }
 var w=await modal("🔐 সংশোধন-পাসওয়ার্ড",[{id:"a",type:"password",ph:"পাসওয়ার্ড"}],"খুলুন");
 if(!w)return false;
 if(await hash(w.a,s)===h){pwOK=Date.now()+600000;return true}
 alert("পাসওয়ার্ড ভুল");return false;
}
async function changePw(){
 var v=await modal("🔑 নতুন পাসওয়ার্ড",[{id:"a",type:"password",ph:"নতুন পাসওয়ার্ড (৬+ অক্ষর)"},{id:"b",type:"password",ph:"আবার লিখুন"}],"বদলান");
 if(!v)return;if(v.a.length<6||v.a!==v.b){alert("পাসওয়ার্ড মেলেনি বা ৬ অক্ষরের কম");return}
 var salt=Math.random().toString(36).slice(2)+Date.now().toString(36);lset("adm_s",salt);lset("adm_h",await hash(v.a,salt));alert("পাসওয়ার্ড বদলেছে");
}
function tOf(d){return +d.t||+d.at||+d._adm||0}
function sel(id,opts,val){
 var has=opts.some(function(o){return String(o[0])===String(val)});
 if(!has)opts=opts.concat([[val,String(val)]]);
 return '<select id="'+id+'">'+opts.map(function(o){return '<option value="'+esc(o[0])+'"'+(String(o[0])===String(val)?" selected":"")+'>'+esc(o[1])+'</option>'}).join("")+'</select>';
}
function isImg(v){return typeof v==="string"&&/^data:image/.test(v)}
function keysOf(o){return Object.keys(o).filter(function(k){return k!=="_adm"})}
function formHtml(o){
 return keysOf(o).map(function(k,i){
  var v=o[k],lab='<label class="note">'+esc(k)+'</label>',id="af_"+i,h;
  if(isImg(v))return lab+'<div class="note">🖼 ছবি (অপরিবর্তিত)</div>';
  if(k==="type")h=sel(id,Object.keys(TB).map(function(x){return [x,TB[x]]}),v);
  else if(k==="acct")h=sel(id,[["cash","ক্যাশ"],["bank","ব্যাংক"]],v);
  else if(["uid","from","to","by"].indexOf(k)>=0&&UI()[v])h=sel(id,Object.keys(UI()).map(function(u){return [u,nameOf(u)]}),v);
  else if(k==="party")h=sel(id,[["","—"]].concat(parties.map(function(p){return [p.id,p.name||p.id]})),v);
  else if(k==="date"&&/^\d{4}-\d\d-\d\d$/.test(v))h='<input id="'+id+'" type="date" value="'+esc(v)+'">';
  else if(typeof v==="number")h='<input id="'+id+'" type="number" step="any" value="'+esc(v)+'">';
  else if(typeof v==="boolean")h=sel(id,[["true","হ্যাঁ"],["false","না"]],String(v));
  else if(v!==null&&typeof v==="object")h='<textarea id="'+id+'" rows="4" style="width:100%;font:13px monospace">'+esc(JSON.stringify(v,null,1))+'</textarea>';
  else h='<input id="'+id+'" type="text" value="'+esc(v==null?"":v)+'">';
  return lab+h;
 }).join("")
 +'<div id="adnf">'+Array.apply(null,Array(extra)).map(function(_,j){return '<div style="display:flex;gap:6px"><input id="nk_'+j+'" placeholder="ফিল্ডের নাম"><input id="nv_'+j+'" placeholder="মান"></div>'}).join("")+'</div>'
 +'<button class="s" data-a="nf">➕ নতুন ফিল্ড</button>';
}
function readForm(o){
 var out={};
 keysOf(o).forEach(function(k,i){
  var v=o[k];
  if(isImg(v)){out[k]=v;return}
  var raw=$("af_"+i).value;
  if(typeof v==="number"){var n=parseFloat(raw);if(isNaN(n))throw new Error(k+" সংখ্যা হতে হবে");out[k]=n}
  else if(typeof v==="boolean")out[k]=(raw==="true");
  else if(v!==null&&typeof v==="object"){try{out[k]=JSON.parse(raw)}catch(e){throw new Error(k+" ঠিকমতো লেখা নেই")}}
  else if(k==="party"&&raw==="")return;
  else out[k]=raw;
 });
 for(var j=0;j<extra;j++){
  var key=($("nk_"+j).value||"").trim(),val=($("nv_"+j).value||"").trim();
  if(key){out[key]=/^-?\d+(\.\d+)?$/.test(val)?parseFloat(val):val}
 }
 out._adm=Date.now();
 return out;
}
function diff(a,b){
 var ks={};Object.keys(a).concat(Object.keys(b)).forEach(function(k){ks[k]=1});
 return Object.keys(ks).filter(function(k){return k!=="_adm"&&JSON.stringify(a[k])!==JSON.stringify(b[k])&&!isImg(a[k])}).map(function(k){
  return k+": "+(a[k]===undefined?"—":JSON.stringify(a[k]))+" → "+(b[k]===undefined?"—":JSON.stringify(b[k]));
 });
}
function brief(c,o,id){
 var t=TB[o.type]||"",amt=(o.amt!==undefined?o.amt:(o.salary!==undefined?o.salary:null));
 var title=c==="entries"||c==="deposits"?(t||(o.repay?"পাওনা ফেরত":(c==="deposits"?(o.amt<0?"ক্যাশ থেকে নিলেন":"ক্যাশে রাখলেন"):"")))+(o.item?" · "+o.item:"")+(o.party?" · "+((parties.filter(function(p){return p.id===o.party})[0]||{}).name||""):""):(o.name||o.fromName||nameOf(id)||id);
 var sub=[o.date||"",c==="entries"?nameOf(o.uid):nameOf(o.from||o.uid||id),o.acct?(o.acct==="bank"?"ব্যাংক":"ক্যাশ"):"",o.qty?o.qty+" পিস":"",o.note||"",o.phone||""].filter(Boolean).join(" · ");
 return {title:title||id,amt:amt,sub:sub};
}
function listHtml(){
 var qq=q.toLowerCase(),rows=docs.filter(function(r){return !qq||(JSON.stringify(r.d)+" "+nameOf(r.d.uid||r.d.from||r.id)).toLowerCase().indexOf(qq)>=0});
 var h=rows.slice(0,lim).map(function(r){var b=brief(col,r.d,r.id);
  return '<div class="card" data-a="open" data-id="'+esc(r.id)+'" style="cursor:pointer;margin-bottom:8px"><div class="row" style="border:0;padding:0"><b>'+esc(b.title)+'</b>'+(b.amt!==null?'<b>'+money(b.amt)+'</b>':'')+'</div><div class="note">'+esc(b.sub)+'</div></div>'}).join("");
 if(!rows.length)h='<p class="note">কিছু পাওয়া যায়নি</p>';
 if(rows.length>lim)h+='<button class="s" data-a="more">আরও দেখুন ('+(rows.length-lim)+')</button>';
 return h;
}
function paint(){
 if(!ov)return;
 var head='<div style="position:sticky;top:0;background:var(--card);padding:10px;border-bottom:1px solid var(--bd);z-index:2"><div style="display:flex;justify-content:space-between;align-items:center"><b>🛠 সংশোধন মোড</b><span><button class="s" data-a="pw">🔑</button> <button class="s" data-a="close">✕ বন্ধ</button></span></div>';
 var tabs='<div style="display:flex;gap:6px;overflow-x:auto;margin-top:8px">'+COLS.map(function(c){return '<button class="s" data-a="col" data-c="'+c[0]+'" style="white-space:nowrap;'+(col===c[0]?"background:var(--ac);color:#fff;border-color:var(--ac)":"")+'">'+c[1]+'</button>'}).join("")+'<button class="s" data-a="other" style="white-space:nowrap">অন্য...</button></div>';
 var body;
 if(cur){
  body='<div style="padding:10px"><button class="s" data-a="back">← তালিকায় ফিরুন</button><div class="card" style="margin-top:8px"><b>'+esc(col)+' / '+esc(cur.id)+'</b>'+formHtml(cur.d)+'<button class="p" data-a="save" style="margin-top:10px">💾 সংরক্ষণ</button><button class="s" data-a="del" style="margin-top:8px;color:var(--rd)">🗑 এটা মুছুন</button></div></div>';
  ov.innerHTML=head+'</div>'+body;
 }else if(col==="__money"){
  ov.innerHTML=head+tabs+'</div><div style="padding:10px">'+moneyHtml()+'</div>';
 }else{
  ov.innerHTML=head+tabs+'<input id="adq" placeholder="খুঁজুন (নাম, টাকা, তারিখ, মাল...)" value="'+esc(q)+'" style="margin-top:8px;margin-bottom:0"></div><div id="adl" style="padding:10px">'+(busy?'<p class="note">লোড হচ্ছে…</p>':listHtml())+'</div>';
  var qi=$("adq");if(qi)qi.oninput=function(){q=qi.value;lim=60;var l=$("adl");if(l)l.innerHTML=listHtml()};
 }
}
function moneyHtml(){
 if(typeof window.__moneyNow!=="function")return '<div class="card">⚠️ owner-hand.js-এর নতুন সংস্করণ বসানো হয়নি।</div>';
 var m=window.__moneyNow(),total=m.shop+m.bank;
 var row=function(k,label,v){return '<div class="row"><div>'+esc(label)+'</div><span style="display:flex;gap:8px;align-items:center"><b>'+money(v)+'</b><button class="s" data-a="adj" data-k="'+esc(k)+'" data-n="'+esc(label)+'">✏️</button></span></div>'};
 var hands=Object.keys(m.hands).map(function(u){total+=m.hands[u];return row("u:"+u,"👤 "+nameOf(u)+"-এর হাত",m.hands[u])}).join("");
 return '<div class="card"><b>💰 এখন যা দেখাচ্ছে</b><p class="note">যে সংখ্যা ভুল তার ✏️ চাপুন, আসলে কত থাকার কথা লিখুন। অ্যাপ নিজে ফারাকটা একটা "শুরুর টাকা" এন্ট্রি হিসেবে বসাবে (লেনদেন ট্যাবে দেখতে ও মুছতে পারবেন)। টাকা এক জায়গা থেকে অন্য জায়গায় গেলে দুটো ঘরই ঠিক করুন।</p>'
  +row("shop","🏪 দোকানের ক্যাশ",m.shop)+row("bank","🏦 ব্যাংক",m.bank)+hands
  +'<div class="row"><b>সব মিলিয়ে</b><b>'+money(total)+'</b></div></div>';
}
async function adjust(k,label){
 var m=window.__moneyNow(),now=k==="shop"?m.shop:k==="bank"?m.bank:m.hands[k.slice(2)];
 var v=await modal("✏️ "+label+" (এখন "+money(now)+")",[{id:"v",type:"number",ph:"আসলে কত টাকা থাকার কথা?"},{id:"n",ph:"কারণ (ঐচ্ছিক)"}],"ঠিক করুন");
 if(!v||v.v==="")return;
 var tg=parseFloat(v.v);if(isNaN(tg))return;
 var d=Math.round((tg-now)*100)/100;
 if(d===0){alert("কোনো পার্থক্য নেই");return}
 if(!confirm(label+"\nএখন: "+money(now)+"\nহবে: "+money(tg)+"\nপার্থক্য "+(d>0?"+":"")+Math.round(d)+" টাকার একটা সংশোধন এন্ট্রি বসবে। ঠিক আছে?"))return;
 var id="adj"+Date.now().toString(36)+Math.random().toString(36).slice(2,4);
 var dt=typeof today==="function"?today():new Date().toISOString().slice(0,10);
 try{await DB().collection("entries").doc(id).set({id:id,uid:ME(),type:"opening",amt:d,acct:k,date:dt,note:"সংশোধন: "+label+" "+money(now)+" → "+money(tg)+(v.n?" ("+v.n+")":""),by:ME(),t:Date.now()})}
 catch(e){alert("সংরক্ষণ হয়নি: "+(e&&e.code||e&&e.message||""));return}
 setTimeout(paint,900);setTimeout(paint,2500);
}
async function loadParties(){try{var s=await DB().collection("parties").get();parties=s.docs.map(function(d){var x=d.data()||{};return {id:d.id,name:x.name}})}catch(e){parties=[]}}
async function load(){
 if(col==="__money"){busy=false;cur=null;paint();return}
 busy=true;paint();
 try{var s=await DB().collection(col).get();docs=s.docs.map(function(d){return {id:d.id,d:d.data()||{}}});docs.sort(function(a,b){return tOf(b.d)-tOf(a.d)})}
 catch(e){docs=[];alert("এই তালিকা পড়া যায়নি: "+(e&&e.code||e&&e.message||""))}
 busy=false;paint();
}
async function save(){
 var old=cur.d,nw;
 try{nw=readForm(old)}catch(e){alert(e.message);return}
 var ch=diff(old,nw);
 if(!ch.length){alert("কিছু বদলায়নি");return}
 if(!confirm("এগুলো বদলাবে:\n\n"+ch.join("\n")+"\n\nসংরক্ষণ করবেন?"))return;
 try{
  await DB().collection(col).doc(cur.id).set(nw);
  if(col==="entries"){try{await DB().collection("logs").add({t:Date.now(),by:myName(),a:"edit",o:old,n:nw,uid:ME()})}catch(e){}}
  pwOK=Date.now()+600000;cur=null;extra=0;await load();
 }catch(e){alert("সংরক্ষণ হয়নি: "+(e&&e.code||e&&e.message||""))}
}
async function del(){
 if(!confirm("এই ডকুমেন্ট স্থায়ীভাবে মুছবেন?\n"+col+" / "+cur.id))return;
 try{
  await DB().collection(col).doc(cur.id).delete();
  if(col==="entries"){try{await DB().collection("logs").add({t:Date.now(),by:myName(),a:"del",o:cur.d,uid:ME()})}catch(e){}}
  cur=null;extra=0;await load();
 }catch(e){alert("মোছা যায়নি: "+(e&&e.code||e&&e.message||""))}
}
async function onClick(ev){
 var el=ev.target.closest("[data-a]");if(!el)return;
 if(Date.now()>pwOK){close();alert("সময় শেষ, আবার পাসওয়ার্ড দিন");return}
 pwOK=Date.now()+600000;
 var a=el.dataset.a;
 if(a==="close")close();
 else if(a==="pw")changePw();
 else if(a==="col"){col=el.dataset.c;q="";lim=60;cur=null;load()}
 else if(a==="other"){var v=await modal("অন্য তালিকার নাম",[{id:"n",ph:"যেমন: presence"}],"খুলুন");if(v&&v.n.trim()){col=v.n.trim();q="";cur=null;load()}}
 else if(a==="more"){lim+=60;paint()}
 else if(a==="open"){var r=docs.filter(function(x){return x.id===el.dataset.id})[0];if(r){cur={id:r.id,d:r.d};extra=0;paint()}}
 else if(a==="back"){cur=null;extra=0;paint()}
 else if(a==="nf"){var keep=readSafe();extra++;paint();restore(keep)}
 else if(a==="adj")adjust(el.dataset.k,el.dataset.n);
 else if(a==="save")save();
 else if(a==="del")del();
}
function readSafe(){var o={};keysOf(cur.d).forEach(function(k,i){var e=$("af_"+i);if(e)o["af_"+i]=e.value});for(var j=0;j<extra;j++){o["nk_"+j]=$("nk_"+j).value;o["nv_"+j]=$("nv_"+j).value}return o}
function restore(o){Object.keys(o).forEach(function(id){var e=$(id);if(e)e.value=o[id]})}
function close(){if(ov){ov.remove();ov=null}cur=null;extra=0}
async function open(){
 if(!allowed()||!DB())return;
 if(!await unlock())return;
 close();
 ov=document.createElement("div");
 ov.style.cssText="position:fixed;inset:0;background:var(--bg);z-index:200;overflow:auto";
 ov.addEventListener("click",onClick);
 document.body.appendChild(ov);
 col="__money";q="";lim=60;
 await loadParties();load();
}
function ensureBtn(){
 var want=allowed()&&!ov;
 if(want&&!btn){
  btn=document.createElement("button");btn.textContent="🛠";btn.setAttribute("aria-label","সংশোধন মোড");
  btn.style.cssText="position:fixed;right:12px;bottom:100px;z-index:150;width:46px;height:46px;border-radius:50%;font-size:20px;padding:0;opacity:.85;box-shadow:0 2px 8px rgba(0,0,0,.3)";
  btn.onclick=open;document.body.appendChild(btn);
 }
 if(btn)btn.style.display=want?"":"none";
}
if(typeof document!=="undefined"&&document.body!==undefined){setInterval(function(){try{ensureBtn()}catch(e){}},1500)}
if(typeof window!=="undefined"&&window.__ADM_TEST)window.__admT={formHtml:formHtml,readForm:readForm,diff:diff,brief:brief,setExtra:function(n){extra=n},setParties:function(p){parties=p}};
})();
