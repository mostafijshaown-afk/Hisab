/* memo-fix.js: presence (who was online), deposits, cash-in-hand helpers.
   The Summary page is no longer rewritten here, so the new Summary layout in index.html shows. */
(function(){
var sumA=function(a){return a.reduce(function(s,e){return s+(+e.amt||0)},0)};
var D=[],H={},PR={},sd=false,lastBeat=0;
var typ=function(){return typeof typing==="function"&&typing()};
var rr=function(){if(!typ())render()};

var _r=render;
render=function(){
 if(tab==="ret")tab="dash";
 _r();
 var n=document.getElementById("nav");
 if(n)n.querySelectorAll('button[data-t="ret"]').forEach(function(b){b.remove()});
 beat();listen();
};

function listen(){
 if(sd||!db||!me||!isOwner())return;sd=true;
 db.collection("presence").onSnapshot(function(s){PR={};s.docs.forEach(function(d){PR[d.id]=d.data()});rr()},function(){});
 db.collection("deposits").onSnapshot(function(s){D=s.docs.map(function(d){return d.data()});rr()},function(){});
 db.collection("holds").onSnapshot(function(s){H={};s.docs.forEach(function(d){H[d.id]=+d.data().amt||0});rr()},function(){});
}
function beat(){
 if(!db||!me||!myUser||myUser.status!=="approved")return;
 if(Date.now()-lastBeat<60000)return;lastBeat=Date.now();
 db.collection("presence").doc(me).set({name:myUser.name||"",t:Date.now()}).catch(function(){});
}
setInterval(beat,60000);
document.addEventListener("visibilitychange",function(){if(!document.hidden){lastBeat=0;beat()}});

function holderOf(e){var a=e.acct;if(a==="bank")return "bank";if(a==="shop")return "shop";if(typeof a==="string"&&a.indexOf("u:")===0)return a.slice(2);return e.uid}
function empHand(u){
 return (+H[u]||0)+calc(allE().filter(function(e){return holderOf(e)===u})).cash
  -sumA(D.filter(function(d){return d.from===u&&d.st==="done"}));
}
function shopCash(){
 return calc(allE().filter(function(e){var h=holderOf(e);return h==="shop"||(S.uinfo[h]||{}).role==="owner"})).cash
  +sumA(D.filter(function(d){return d.st==="done"}));
}

function ago(t){var m=Math.floor((Date.now()-t)/60000);
 if(m<3)return "🟢 এখন অনলাইনে";if(m<60)return m+" মিনিট আগে";
 var h=Math.floor(m/60);if(h<24)return h+" ঘণ্টা আগে";return Math.floor(h/24)+" দিন আগে"}
function onl(ids){
 if(!ids.length)return "";
 return '<div class="card"><b>👀 কে কখন ছিল</b>'+ids.map(function(u){var p=PR[u];
  return '<div class="row"><span>'+esc(S.uinfo[u].name||"")+'</span><b>'+(p?ago(p.t):"কখনো ঢোকেনি")+'</b></div>'}).join("")+'</div>'}
var _rq=reqV;
reqV=function(){return onl(Object.keys(S.uinfo).filter(function(u){var x=S.uinfo[u];return x.status==="approved"&&x.role&&!x.deleted}))+_rq()};
var _ev=empV;
empV=function(){var h=_ev();if(empSel)return h;
 return onl(Object.keys(S.uinfo).filter(function(u){var x=S.uinfo[u];return x.role==="employee"&&x.status==="approved"}))+h};
setInterval(function(){if(isOwner()&&(tab==="req"||tab==="emp"))rr()},60000);
})();
