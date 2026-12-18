/* pay.js — পার্টির পাতায় "টাকা পেলাম / টাকা দিলাম"
   • বাকির তালিকায় প্রতিটি নামের পাশে 💵 বাটন
   • পার্টির নামে ঢুকলে (← তালিকা বাটন আছে এমন পাতা) উপরের কার্ডে "টাকা পেলাম" ও "টাকা দিলাম" বাটন
   চাপলে: কত টাকা, কোথায় গেল / কার হাত থেকে দিলেন, তারিখ, বিবরণ — তারপর হিসাবে বাকি কমে যাবে। */
(function(){
if(window.__payjs)return;window.__payjs=1;
function X(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function M(n){return typeof fmt==="function"?fmt(n):"৳"+Math.round(n)}
function owner(){try{return typeof isOwner==="function"&&isOwner()}catch(e){return false}}
function TD(){return typeof today==="function"?today():new Date().toISOString().slice(0,10)}
function parties(){try{return typeof allP==="function"?allP():[]}catch(e){return[]}}
function dueOf(p){
 try{var E=allE().filter(function(e){return e.party===p.id});return typeof balOf==="function"?balOf(E):0}catch(e){return 0}
}
function whereSel(id){
 var o,def;
 if(window.holderOf){
  o=[["shop","🏪 দোকানের ক্যাশ"],["bank","🏦 ব্যাংক"]];
  var U=(typeof S!=="undefined"&&S.uinfo)||{};
  Object.keys(U).forEach(function(u){var x=U[u];if(x.status==="approved"&&!x.deleted&&x.role)o.push(["u:"+u,"👤 "+(x.name||u)+"-এর হাত"])});
  def=typeof me!=="undefined"?"u:"+me:"shop";
 }else{o=[["cash","ক্যাশ"],["bank","ব্যাংক"]];def="cash"}
 return '<select id="'+id+'">'+o.map(function(a){return '<option value="'+X(a[0])+'"'+(a[0]===def?" selected":"")+'>'+X(a[1])+'</option>'}).join("")+'</select>';
}
function dlg(title,body){
 return new Promise(function(res){
  var m=document.createElement("div");
  m.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:400;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto";
  m.innerHTML='<div class="card" style="max-width:380px;width:100%;margin:0"><b>'+title+'</b>'+body+'<div style="display:flex;gap:8px;margin-top:8px"><button class="p" id="pj_ok">সংরক্ষণ</button><button class="s" id="pj_no">বাতিল</button></div></div>';
  document.body.appendChild(m);
  var q=function(i){return m.querySelector("#"+i)},done=function(v){m.remove();res(v)};
  var ty=q("pj_t"),lab=q("pj_wl");
  var sync=function(){if(lab)lab.textContent=ty.value==="recv"?"টাকা কোথায় গেল / কার হাতে এলো":"টাকা কোথা থেকে দিলেন"};
  if(ty){ty.onchange=sync;sync()}
  q("pj_ok").onclick=function(){done({t:q("pj_t").value,a:q("pj_a").value,w:q("pj_w").value,d:q("pj_d").value,n:q("pj_n").value})};
  q("pj_no").onclick=function(){done(null)};
 });
}
async function save(ent){
 try{
  await db.collection("entries").doc(ent.id).set(ent);
  try{await db.collection("logs").add({t:Date.now(),by:(typeof myUser!=="undefined"&&myUser&&myUser.name)||"",a:"add",n:ent,uid:me})}catch(e){}
  return true;
 }catch(e){alert("সংরক্ষণ হয়নি: "+(e&&e.code||e&&e.message||""));return false}
}
async function open(pid,kind){
 var p=parties().filter(function(x){return x.id===pid})[0];if(!p)return;
 var due=dueOf(p),k=kind||(due<0?"pay":"recv");
 var info=due>0?"পাবো "+M(due):due<0?"দেব "+M(-due):"মিটে গেছে";
 var v=await dlg("💵 "+X(p.name)+" — "+info,
  '<select id="pj_t"><option value="recv"'+(k==="recv"?" selected":"")+'>টাকা পেলাম</option><option value="pay"'+(k==="pay"?" selected":"")+'>টাকা দিলাম</option></select>'
  +'<input id="pj_a" type="number" inputmode="decimal" min="0" placeholder="কত টাকা" value="'+(due!==0?Math.abs(Math.round(due)):"")+'">'
  +'<label class="note" id="pj_wl"></label>'+whereSel("pj_w")
  +'<input id="pj_d" type="date" value="'+TD()+'"><input id="pj_n" maxlength="80" placeholder="বিবরণ (ঐচ্ছিক)">');
 if(!v)return;
 var amt=parseFloat(v.a);
 if(!(amt>0)){alert("টাকা লিখুন");return}
 if(((v.t==="recv"&&due>0)||(v.t==="pay"&&due<0))&&amt>Math.abs(due)+0.5&&!confirm("বাকি আছে "+M(Math.abs(due))+", আপনি "+M(amt)+" লিখেছেন। এত টাকাই লিখবেন?"))return;
 var id="pj"+Date.now().toString(36)+Math.random().toString(36).slice(2,4);
 await save({id:id,uid:me,type:v.t,amt:amt,acct:v.w,date:v.d||TD(),note:v.n||"",party:p.id,by:me,t:Date.now()});
}
document.addEventListener("click",function(ev){
 var el=ev.target.closest("button");if(!el||!el.dataset.pj)return;
 ev.preventDefault();ev.stopPropagation();
 open(el.dataset.pj,el.dataset.pk||"");
},true);
function leafName(card,byName){
 var hit=null;
 card.querySelectorAll("*").forEach(function(el){
  if(hit||el.children.length)return;
  var t=(el.textContent||"").trim();
  if(byName[t])hit=byName[t];
 });
 return hit;
}
function inject(){
 if(!owner()||typeof allE!=="function")return;
 var app=document.getElementById("app");if(!app)return;
 var P=parties();if(!P.length)return;
 var byName={};P.forEach(function(p){var n=(p.name||"").trim();if(n&&!byName[n])byName[n]=p});
 var btns=Array.prototype.slice.call(app.querySelectorAll("button"));
 var back=btns.filter(function(b){return /^\s*←/.test(b.textContent||"")})[0];
 var c0=app.querySelector(".card");
 if(back&&c0&&!c0.dataset.pjc){
  var p0=leafName(c0,byName);
  if(p0){
   c0.dataset.pjc="1";
   var bar=document.createElement("div");
   bar.style.cssText="display:flex;gap:8px;margin-top:10px";
   bar.innerHTML='<button class="p" style="flex:1" data-pj="'+X(p0.id)+'" data-pk="recv">💵 টাকা পেলাম</button><button class="p" style="flex:1;background:var(--rd);border-color:var(--rd)" data-pj="'+X(p0.id)+'" data-pk="pay">💸 টাকা দিলাম</button>';
   c0.appendChild(bar);
  }
 }
 btns.forEach(function(b){
  if(b.dataset.pjd||b.dataset.pj)return;
  var p=byName[(b.textContent||"").trim()];
  if(!p||b===back)return;
  b.dataset.pjd="1";
  var mk=document.createElement("button");
  mk.className="s";mk.textContent="💵";mk.title="টাকা পেলাম / দিলাম";mk.dataset.pj=p.id;mk.style.marginLeft="6px";
  b.insertAdjacentElement("afterend",mk);
 });
}
(function(){
 var app=document.getElementById("app");
 if(app&&window.MutationObserver)new MutationObserver(function(){try{inject()}catch(e){}}).observe(app,{childList:true,subtree:true});
 setInterval(function(){try{inject()}catch(e){}},1200);
})();
if(typeof window!=="undefined"&&window.__PAY_TEST)window.__payT={dueOf:dueOf,whereSel:whereSel};
})();
