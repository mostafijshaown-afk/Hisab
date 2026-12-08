
(function(){
var CUT="2026-11-23";
var D=[],H={},got=false,SHOP=0;
var sumA=function(a){return a.reduce(function(s,e){return s+(+e.amt||0)},0)};
var typ=function(){return typeof typing==="function"&&typing()};
function listen(){
 if(got||!db||!me||!isOwner())return;got=true;
 db.collection("deposits").onSnapshot(function(s){D=s.docs.map(function(d){return d.data()});if(!typ())render()},function(){});
 db.collection("holds").onSnapshot(function(s){H={};s.docs.forEach(function(d){H[d.id]=+d.data().amt||0});if(!typ())render()},function(){});
}
function cashOf(u){return calc(allE().filter(function(e){return e.uid===u})).cash}
function newOf(u){return calc(allE().filter(function(e){return e.uid===u&&(e.date||"")>CUT})).cash}
/* হাত থেকে যতটা কমে: জমার পুরো টাকা বাদ নিজের পকেটের (own) অংশ */
function depDone(u){return D.filter(function(d){return d.from===u&&d.st==="done"}).reduce(function(s,d){return s+(+d.amt||0)-(+d.own||0)},0)}
/* দোকানের কাছে এই মালিকের পাওনা (নিজের পকেট থেকে দেওয়া টাকা, ফেরত নিলে কমে) */
function owedOf(u){return Math.round(D.filter(function(d){return d.from===u&&d.st==="done"}).reduce(function(s,d){return s+(+d.own||0)},0))}
function isMain(u){return ((S.uinfo[u]||{}).name||"").trim().toUpperCase()==="MOSTAFIJ"}
function handOf(u,x){
 var v;
 if(x.role==="owner"){v=isMain(u)?newOf(u):cashOf(u)}
 else v=(+H[u]||0)+cashOf(u);
 v-=depDone(u);
 return Math.round(v);
}
function card(){
 var E=allE();
 var R=function(ic,l,v,sub,btn){return '<div class="row"><div>'+ic+' '+l+(sub?'<div class="note">'+sub+'</div>':'')+(btn||'')+'</div><b>'+fmt(v)+'</b></div>'};
 var shop=sumA(D.filter(function(d){return d.st==="done"}));
 Object.keys(S.uinfo).forEach(function(u){
  var x=S.uinfo[u];
  if(x.status==="approved"&&!x.deleted&&x.role==="owner"&&isMain(u))shop+=cashOf(u)-newOf(u);
 });
 shop=Math.round(shop);SHOP=shop;
 var bank=calc(E).bank,total=shop+bank,out="",owedHtml="";
 Object.keys(S.uinfo).forEach(function(u){
  var x=S.uinfo[u];
  if(x.status!=="approved"||x.deleted||!x.role)return;
  var v=handOf(u,x),mineOwner=(u===me&&x.role==="owner");
  var ow=(x.role==="owner")?owedOf(u):0;
  if(ow>0){
   owedHtml+=R("🤝",esc(x.name||"")+"-এর পাওনা (দোকানের কাছে)",ow,"নিজের টাকা ক্যাশে দেওয়া হয়েছে",
    (u===me?'<div><button class="s" data-xrp="1" data-amt="'+ow+'" style="margin-top:4px">পাওনা ফেরত নিলাম</button></div>':''));
  }
  if(v===0&&!mineOwner)return;
  total+=v;
  var btn=(u===me)?'<div><button class="s" data-xdp="1" data-amt="'+Math.max(v,0)+'" style="margin-top:4px">দোকানের ক্যাশে রাখলাম</button></div>':'';
  out+=R(x.role==="owner"?"👤":"🟠",esc(x.name||"")+"-এর হাতে",v,x.role==="employee"&&v>0?"জমা বাকি":"",btn);
 });
 return '<div class="card"><b>💰 টাকা কোথায়</b>'
  +R("🟢","দোকানের ক্যাশ",shop)
  +R("🔵","ব্যাংকে",bank)
  +out
  +'<div class="row"><b>সব মিলিয়ে</b><b>'+fmt(total)+'</b></div>'
  +(owedHtml?'<div class="note" style="margin-top:8px">নিচের পাওনা "সব মিলিয়ে"-তে যোগ হয়নি — এটা দোকান পরে ফেরত দেবে।</div>'+owedHtml:'')
  +'<div class="note">যার হাতে টাকা নেই, তার নাম এখানে আসে না।</div></div>';
}
function num(s){return parseFloat(String(s).replace(/[০-৯]/g,function(c){return "০১২৩৪৫৬৭৮৯".indexOf(c)}).replace(/[^0-9.]/g,""))}
document.addEventListener("click",async function(ev){
 var el=ev.target.closest("button");if(!el)return;
 var id="d"+Date.now().toString(36)+Math.random().toString(36).slice(2,4);
 var base={id:id,from:me,fromName:(myUser&&myUser.name)||"",to:me,date:today(),st:"done",by:me,at:Date.now(),t:Date.now()};
 /* পাওনা ফেরত নেওয়া */
 if(el.dataset.xrp){
  var owed=parseFloat(el.dataset.amt)||0,lim=Math.max(0,Math.min(owed,SHOP));
  var r=prompt("কত টাকা পাওনা ফেরত নিলেন?\n(দোকানের কাছে আপনার পাওনা ৳"+Math.round(owed)+", দোকানের ক্যাশে আছে ৳"+Math.round(SHOP)+")",String(Math.round(lim)));
  if(r===null)return;
  var y=num(r);
  if(!(y>0)||y>lim){alert("সঠিক পরিমাণ লিখুন (সর্বোচ্চ ৳"+Math.round(lim)+")");return}
  base.amt=-y;base.own=-y;base.repay=true;
  try{await db.collection("deposits").doc(id).set(base)}catch(e){toast=t("err");render()}
  return;
 }
 if(!el.dataset.xdp)return;
 var a=Math.max(0,parseFloat(el.dataset.amt)||0);
 var inp=prompt("কত টাকা দোকানের ক্যাশে রাখলেন?\n(এখন আপনার হাতে ৳"+Math.round(a)+" আছে। এর বেশি লিখলে বাড়তি টাকা আপনার নিজের পকেটের ধরা হবে, দোকানের কাছে আপনার পাওনা থাকবে)",a>0?String(Math.round(a)):"");
 if(inp===null)return;
 var x=num(inp);
 if(!(x>0)){alert("সঠিক পরিমাণ লিখুন");return}
 var own=Math.max(0,Math.round((x-a)*100)/100);
 if(own>0&&!confirm("৳"+Math.round(x)+" দোকানের ক্যাশে রাখবেন?\n• আপনার হাতের ৳"+Math.round(Math.min(x,a))+"\n• নিজের পকেট থেকে ৳"+Math.round(own)+" (দোকানের কাছে আপনার পাওনা থাকবে)"))return;
 base.amt=x;if(own>0)base.own=own;
 try{await db.collection("deposits").doc(id).set(base)}
 catch(e){toast=t("err");render()}
});
var _d=dash;
dash=function(){
 var s=_d();
 if(!isOwner())return s;
 var a=s.indexOf('<div class="card"><b>💰 টাকা কোথায়</b>');
 var b=s.indexOf('<div class="card"><b>🤝 বাকির হিসাব</b>');
 if(a<0||b<0||b<a)return s;
 return s.slice(0,a)+card()+s.slice(b);
};
var _r=render;
render=function(){_r();listen()};
})();
