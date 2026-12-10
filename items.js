/* items.js
   ১) স্টক পাতার নিচে "দোকানের ব্যবহারের জিনিস" (গাড়ি, ব্যাটারি, লাইট...) — বিক্রির মাল না। কিনলে অন্যান্য খরচে উঠবে, পরে বিক্রি করলে টাকা ফেরত খরচ থেকে বাদ যাবে।
   ২) "অন্যান্য খরচ"-এ কী কিনলাম/বিক্রি করলাম লেখার ঐচ্ছিক ঘর।
   ৩) "ক্যাশ মেলান" আর "টাকা কোথায়" নামের দুটো ট্যাব সরিয়ে ফেলে। */
(function(){
if(window.__items)return;window.__items=1;
function X(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function M(n){return typeof fmt==="function"?fmt(n):"৳"+Math.round(n)}
function owner(){try{return typeof isOwner==="function"&&isOwner()}catch(e){return false}}
function TD(){return typeof today==="function"?today():new Date().toISOString().slice(0,10)}
function whereOpts(){
 var o=[];
 if(window.holderOf){
  o=[["shop","🏪 দোকানের ক্যাশ"],["bank","🏦 ব্যাংক"]];
  var U=(typeof S!=="undefined"&&S.uinfo)||{};
  Object.keys(U).forEach(function(u){var x=U[u];if(x.status==="approved"&&!x.deleted&&x.role)o.push(["u:"+u,"👤 "+(x.name||u)+"-এর হাত"])});
 }else o=[["cash","ক্যাশ"],["bank","ব্যাংক"]];
 return o;
}
function whereSel(id){
 var def=window.holderOf&&typeof me!=="undefined"?"u:"+me:"cash";
 return '<select id="'+id+'">'+whereOpts().map(function(a){return '<option value="'+X(a[0])+'"'+(a[0]===def?" selected":"")+'>'+X(a[1])+'</option>'}).join("")+'</select>';
}
function assetsHtml(){
 if(!owner()||typeof allE!=="function")return "";
 var all=allE(),sold={};
 all.forEach(function(e){if(e.assetOf)sold[e.assetOf]=e});
 var items=all.filter(function(e){return e.asset&&e.type==="expense"&&+e.amt>0}).sort(function(a,b){return (b.date||"").localeCompare(a.date||"")||(b.t||0)-(a.t||0)});
 var have=items.filter(function(e){return !sold[e.id]}),gone=items.filter(function(e){return sold[e.id]});
 var tot=have.reduce(function(s,e){return s+(+e.amt||0)},0);
 var nm=function(e){return X(e.aname||e.note||"")};
 var h='<div class="card"><b>🧰 দোকানের ব্যবহারের জিনিস</b><div class="note">গাড়ি, ব্যাটারি, লাইট ইত্যাদি। বিক্রির মাল না। কিনলে "অন্যান্য খরচ"-এ উঠবে, পরে বিক্রি করলে পাওয়া টাকা খরচ থেকে বাদ যাবে।</div>';
 h+=have.length?have.map(function(e){return '<div class="row"><div><b>'+nm(e)+'</b><div class="note">'+X(e.date||"")+' · কেনা '+M(e.amt)+'</div></div><button class="s" data-asold="'+X(e.id)+'">বিক্রি করলাম</button></div>'}).join("")+'<div class="row"><b>এখন আছে (কেনা দামে)</b><b>'+M(tot)+'</b></div>':'<p class="note">কিছু নেই</p>';
 if(gone.length)h+='<div class="note" style="margin-top:8px">বিক্রি হয়ে গেছে</div>'+gone.map(function(e){var s=sold[e.id],p=-(+s.amt||0);return '<div class="row"><div>'+nm(e)+'<div class="note">কেনা '+M(e.amt)+' → বিক্রি '+M(p)+' ('+(p-e.amt>=0?"লাভ ":"লোকসান ")+M(Math.abs(p-e.amt))+')</div></div></div>'}).join("");
 h+='<div style="margin-top:10px"><b>➕ নতুন জিনিস কিনলাম</b><input id="as_n" maxlength="60" placeholder="নাম (যেমন: ভ্যান গাড়ি, ব্যাটারি)"><input id="as_a" type="number" inputmode="decimal" min="0" placeholder="কত টাকা"><label class="note">টাকা কোথা থেকে গেল</label>'+whereSel("as_w")+'<input id="as_d" type="date" value="'+TD()+'"><button class="p" data-aadd="1">সংরক্ষণ</button></div></div>';
 return h;
}
function ask(title,body){
 return new Promise(function(res){
  var m=document.createElement("div");
  m.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:400;display:flex;align-items:center;justify-content:center;padding:16px";
  m.innerHTML='<div class="card" style="max-width:380px;width:100%;margin:0"><b>'+title+'</b>'+body+'<div style="display:flex;gap:8px;margin-top:8px"><button class="p" id="q_ok">সংরক্ষণ</button><button class="s" id="q_no">বাতিল</button></div></div>';
  document.body.appendChild(m);
  var done=function(v){m.remove();res(v)};
  m.querySelector("#q_ok").onclick=function(){done({p:m.querySelector("#q_p").value,w:m.querySelector("#q_w").value,d:m.querySelector("#q_d").value})};
  m.querySelector("#q_no").onclick=function(){done(null)};
 });
}
async function saveEntry(ent){
 try{
  await db.collection("entries").doc(ent.id).set(ent);
  try{await db.collection("logs").add({t:Date.now(),by:(typeof myUser!=="undefined"&&myUser&&myUser.name)||"",a:"add",n:ent,uid:me})}catch(e){}
  return true;
 }catch(e){alert("সংরক্ষণ হয়নি: "+(e&&e.code||e&&e.message||""));return false}
}
document.addEventListener("click",async function(ev){
 var el=ev.target.closest("button");if(!el)return;
 var d=el.dataset;
 if(d.aadd){
  var g=function(i){return document.getElementById(i)},name=g("as_n").value.trim(),amt=parseFloat(g("as_a").value);
  if(!name||!(amt>0)){alert("নাম আর টাকা লিখুন");return}
  var id="as"+Date.now().toString(36)+Math.random().toString(36).slice(2,4);
  await saveEntry({id:id,uid:me,type:"expense",amt:amt,acct:g("as_w").value,date:g("as_d").value||TD(),note:name+" (দোকানের জিনিস)",aname:name,asset:true,by:me,t:Date.now()});
  return;
 }
 if(d.asold){
  var orig=allE().filter(function(e){return e.id===d.asold})[0];if(!orig)return;
  var v=await ask("🧰 "+X(orig.aname||orig.note)+" বিক্রি",'<input id="q_p" type="number" inputmode="decimal" min="0" placeholder="কত টাকায় বিক্রি করলেন?"><label class="note">টাকা কোথায় এলো</label>'+whereSel("q_w").replace('id="q_w"','id="q_w"')+'<input id="q_d" type="date" value="'+TD()+'">');
  if(!v)return;
  var p=parseFloat(v.p);if(!(p>=0)){alert("সঠিক টাকা লিখুন");return}
  var sid="sl"+Date.now().toString(36)+Math.random().toString(36).slice(2,4);
  await saveEntry({id:sid,uid:me,type:"expense",amt:-p,acct:v.w,date:v.d||TD(),note:"বিক্রি: "+(orig.aname||orig.note),assetOf:orig.id,by:me,t:Date.now()});
 }
});
/* "অন্যান্য খরচ"-এ নোটের ঘরের নাম বদলানো */
function relabel(){
 var s=document.getElementById("f_type"),n=document.getElementById("f_note");if(!s||!n)return;
 var lab=n.previousElementSibling;if(!lab)return;
 if(lab.dataset.orig===undefined)lab.dataset.orig=lab.textContent;
 if(s.value==="expense"){lab.textContent="কী কিনলাম / কী বিক্রি করলাম (ঐচ্ছিক)";n.placeholder="যেমন: ব্যাটারি, ভ্যান ভাড়া, পুরনো ফ্যান বিক্রি"}
 else{lab.textContent=lab.dataset.orig;n.placeholder=""}
}
document.addEventListener("change",function(ev){if(ev.target&&ev.target.id==="f_type")relabel()});
/* অচেনা দুটো ট্যাব সরানো */
function hideTabs(){
 var n=document.getElementById("nav");if(!n)return;
 n.querySelectorAll("button").forEach(function(b){
  var x=(b.textContent||"").replace(/\s+/g," ").trim();
  if(x.indexOf("ক্যাশ মেলান")>=0||x.indexOf("টাকা কোথায়")>=0)b.remove();
 });
}
var _sv=stockV;
stockV=function(){return _sv().replace("<th>মালের নাম (যেমন: পোলো)</th>","<th>মালের নাম</th>")+assetsHtml()};
var _r=render;
render=function(){_r();try{hideTabs();relabel()}catch(e){}};
if(typeof window!=="undefined"&&window.__ITEMS_TEST)window.__itT={assetsHtml:assetsHtml,hideTabs:hideTabs,relabel:relabel};
})();
