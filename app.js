(function(){
"use strict";
var SB="https://tunrheexymvotrqbfzlg.supabase.co";
var SBKEY=window.PA_KEY;
var KEY="printaura_v2";
var COLORS=[["White","#ffffff"],["Black","#1a1a1a"],["Pink","#f06fb5"],["Purple","#8A2BE2"],["Orange","#f28c1b"],["Red","#d62839"],["Blue","#2b6fe0"],["Green","#22a35a"],["Yellow","#f5c518"]];
var DARK={Black:1,Purple:1,Red:1,Blue:1,Green:1};
var STATUSES=["New","Printing","Ready","Delivered","Cancelled"];
var TAGS=["","New","Bestseller","Sale","Combo"];
var PREVIEWS=[["none","No preview"],["keychain","Keychain"],["cover","Phone cover"],["plate","Desk nameplate"],["sign","Wall sign"]];
var MAXP=5,MAXC=3;
var ERR={bad_pin:"Incorrect PIN",locked:"Too many wrong tries. Wait 15 minutes",no_pin:"Set up a PIN first",pin_format:"Use a 6 to 8 digit PIN",pin_exists:"A PIN is already set. Log in instead",bad_image:"That photo could not be saved",busy:"Too many orders right now. Try again in a few minutes",bad_order:"Please check your order details",bad_phone:"Please enter a 10-digit phone number",too_many_photos:"You can send up to 3 photos per order",bad_coupon:"This coupon code is not valid",coupon_min:"Add more items to use this coupon",track_input:"Enter the order number and your phone number",track_none:"No order found. Check the order number and phone number",no_delivery:"Sorry, we do not deliver to this pincode yet",ref_own:"You cannot use your own referral code",ref_new_only:"Referral codes are for first orders only",review_early:"You can review once your order is delivered",review_done:"You have already reviewed this order. Thank you!",review_text:"Please write a few words",owner_only:"Only the owner can do this",pin_taken:"This PIN is already used. Choose another",bad_name:"Please enter a name"};

/* ---------- helpers ---------- */
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function $(id){return document.getElementById(id)}
var tt;function toast(m){var t=$("toast");t.textContent=m;t.classList.add("on");clearTimeout(tt);tt=setTimeout(function(){t.classList.remove("on")},2800)}
function num(p){var n=parseFloat(String(p==null?"":p).replace(/[^0-9.]/g,""));return isNaN(n)?null:n}
function money(n){return "₹"+Math.round(n).toLocaleString("en-IN")}
function lsGet(k){try{var r=localStorage.getItem(k);return r?JSON.parse(r):null}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function errMsg(e){return L(ERR[e]||"Something went wrong. Please check your internet and try again")}

function fail(e){wait(false);var m=e&&e.message;if(m==="out_of_stock"){toast(Lf("Sorry, {n} is out of stock right now",{n:(e.data&&e.data.name)||""}));return}toast(errMsg(m));if(m==="bad_pin"||m==="locked"){logout(true)}}

function render(){render2();if(mode==="admin"&&A&&tab==="settings")drawZones()}
function render2(){
 var a=$("app"),bar=$("bar"),n=cart.reduce(function(s,i){return s+i.qty},0);
 document.documentElement.lang=LANG==="hi"?"hi":"en";
 $("hAct").textContent=mode==="shop"?L("Admin"):"Shop";
 $("hAct").dataset.a=mode==="shop"?"toAdmin":"toShop";
 var lb=$("hLang");if(!lb){lb=document.createElement("button");lb.id="hLang";lb.className="hbtn";lb.dataset.a="lang";$("hAct").parentNode.insertBefore(lb,$("hAct"))}
 lb.textContent=LANG==="hi"?"English":"हिंदी";lb.setAttribute("aria-label",LANG==="hi"?"Switch to English":"हिंदी में देखें");lb.classList.toggle("hide",mode!=="shop");
 var d=$("hDot");if(A&&lastUnseen){d.textContent=lastUnseen;d.classList.remove("hide")}else d.classList.add("hide");
 if(mode==="shop"){a.innerHTML=shopHTML();
  if(n){bar.classList.remove("hide");$("barBtn").innerHTML="<span>"+L("Your order")+" ("+n+")</span><span>"+L("Review")+" →</span>"}else bar.classList.add("hide")}
 else{bar.classList.add("hide");a.innerHTML=A?adminHTML():pinHTML()}
 var wa=phoneDigits(CFG.wa),f=$("fwa");
 if(mode==="shop"&&wa){f.href="https://wa.me/"+wa+"?text="+encodeURIComponent("Hi PrintAura, I have a question.");f.classList.remove("hide");f.classList.toggle("low",!n)}else f.classList.add("hide");
}

function fromPrice(p){var vs=(p.variants||[]).map(function(v){return num(v.price)}).filter(function(x){return x!==null});return vs.length?Math.min.apply(null,vs):num(p.price)}
function priceHTML(p){var pr=fromPrice(p),op=num(p.old_price),many=(p.variants||[]).length>1;if(pr===null)return'<div class="pr req">'+L("Price on request")+'</div>';return'<div class="pr">'+(many?L("From")+" ":"")+money(pr)+(op&&op>pr&&!many?'<s>'+money(op)+'</s>':'')+'</div>'}

function cd(end){var s=Math.max(0,(end-new Date())/1000),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return L("Ends in")+" "+(d?d+"d ":"")+h+"h "+m+"m"}
function offerHTML(){if(!CFG.offer_text)return"";var end=CFG.offer_ends?new Date(CFG.offer_ends):null;if(end&&end<new Date())return"";return'<div class="offer"><b>'+esc(CFG.offer_text)+'</b>'+(end?'<span id="offCd">'+cd(end)+'</span>':'')+'</div>'}
function zoneFee(pin){var zs=CFG.zones||[];if(!zs.length)return{ok:true,fee:null};pin=String(pin||"").trim();if(!/^\d{6}$/.test(pin))return{ok:null};
 for(var i=0;i<zs.length;i++){var ps=String(zs[i].pins||"").split(",");for(var k=0;k<ps.length;k++){var p=ps[k].trim();if(!p)continue;if(p.slice(-1)==="*"?pin.indexOf(p.slice(0,-1))===0:p===pin)return{ok:true,fee:num(zs[i].fee)||0,name:zs[i].name}}}return{ok:false}}
function istNow(){var f=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",weekday:"short",hour12:false}).formatToParts(new Date()),o={};f.forEach(function(x){o[x.type]=x.value});return{min:(+o.hour%24)*60+ +o.minute,day:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(o.weekday)}}
function hm(s){var m=/^(\d{1,2}):(\d{2})$/.exec(s||"");return m?+m[1]*60+ +m[2]:null}
function t12(s){var v=hm(s);if(v===null)return s||"";var h=Math.floor(v/60),m=v%60;return(h%12||12)+(m?":"+String(m).padStart(2,"0"):"")+(h<12?" am":" pm")}
function openNow(){var n=istNow(),o=hm(CFG.open_time),c=hm(CFG.close_time);if(+CFG.closed_day===n.day)return false;if(o===null||c===null)return null;return c>o?n.min>=o&&n.min<c:(n.min>=o||n.min<c)}
function pickupInfo(){var on=openNow(),days=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
 return'<div class="pinfo"><div><b>'+L("Pickup from")+':</b> '+esc(CFG.pickup_addr||"PrintAura")+'</div><div class="mut">'+(on===null?'':'<span class="'+(on?"open":"shut")+'">'+(on?L("Open now"):L("Closed now"))+'</span> · ')+t12(CFG.open_time)+' – '+t12(CFG.close_time)+(+CFG.closed_day>=0?' · '+L(days[+CFG.closed_day])+' '+L("closed"):'')+'</div>'+(CFG.maps_link?'<a class="btn sm ghost auto" href="'+esc(CFG.maps_link)+'" target="_blank" rel="noopener">'+L("Open in Google Maps")+'</a>':'')+'</div>'}
var WISH=lsGet("pa_wish")||[];
function isWish(id){return WISH.indexOf(id)>-1}
function heart(id){var on=isWish(id);return'<button class="wish'+(on?" on":"")+'" data-a="wish" data-id="'+esc(id)+'" aria-label="'+(on?L("Remove from saved"):L("Save for later"))+'" aria-pressed="'+on+'"><svg viewBox="0 0 24 24" width="18" height="18" fill="'+(on?"currentColor":"none")+'" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-8.6C1.2 8.3 3 5 6.3 5c2 0 3.3 1.1 3.9 2.1h3.6C14.4 6.1 15.7 5 17.7 5 21 5 22.8 8.3 21.2 11.4 19 15.6 12 20 12 20z"/></svg></button>'}
function lastOrder(){var l=lsGet("pa_last");return l&&l.items&&l.items.length?l:null}
function comboList(){return PRODUCTS.filter(function(p){return p.combo_ok&&p.in_stock!==false&&p.on_show!==false})}


function mgTop(){return '<div class="mg-strip">THE ART OF YOUR NEXT GIFT — PRINTAURA / PRINTED LAYER BY LAYER</div>'}
function mgMarquee(){var t="KEYCHAINS ✦ ORGANISERS ✦ IDOLS ✦ CUSTOM GIFTS ✦ PHONE COVERS ✦ NAMEPLATES ✦ ";return '<div class="mg-marq" aria-hidden="true"><div>'+t+t+'</div></div><div class="mg-marq dark" aria-hidden="true"><div>MADE TO ORDER ✦ YOUR NAME PRINTED ✦ LAYER BY LAYER ✦ MADE TO ORDER ✦ YOUR NAME PRINTED ✦ LAYER BY LAYER ✦ </div></div>'}
function mgStats(){var n=PRODUCTS.filter(function(p){return p.on_show!==false}).length||27;return '<div class="mg-stats"><div><b>'+n+'</b><span>products</span></div><div><b>'+((CFG.cats||[]).length||7)+'</b><span>categories</span></div><div><b>₹149</b><span>starting price</span></div></div>'}
function mgAudience(){return '<div class="mg-sec"><small>PRINTAURA FOR EVERY OCCASION</small><h2>Not mass-made.<br>Made for one person.</h2></div><div class="mg-aud">'
 +'<div class="mg-card"><small>FOR GIFTING</small><h3>Turn a name into the gift.</h3><ol><li>Pick a product</li><li>Add their name & colour</li><li>We print it to order</li></ol></div>'
 +'<div class="mg-card"><small>FOR YOUR SPACE</small><h3>Organise it your way.</h3><ol><li>Wall organisers & boxes</li><li>Desk nameplates & stands</li><li>Colours that match your room</li></ol></div>'
 +'<div class="mg-card"><small>FOR FESTIVALS</small><h3>Idols & frames with feeling.</h3><ol><li>Ganesh & Hanuman idols</li><li>Silhouette LED frames</li><li>Ready before the big day</li></ol></div></div>'}
function mgStudio(){var wa=phoneDigits(CFG.wa)||"917827787117";return '<div class="mg-studio" id="studio"><small>CUSTOM STUDIO</small><h2>See your name on it.</h2><p>Type a name, pick a colour — then order on WhatsApp.</p>'
 +'<div class="mg-stage"><div class="mg-key" id="csKey"><span class="mg-ring"></span><b id="csName">YOUR NAME</b><small>PrintAura · Key Chain ₹199</small></div></div>'
 +'<input id="csInput" maxlength="14" placeholder="Type a name, e.g. RIYA" aria-label="Name for keychain preview">'
 +'<div class="mg-sw">'+[["Violet","#6647FF"],["Mint","#31F3AD"],["Pink","#f06fb5"],["Black","#1a1a1a"],["Orange","#f28c1b"],["Blue","#2b6fe0"]].map(function(c,i){return '<button data-a="csColor" data-c="'+c[0]+'" data-h="'+c[1]+'" class="'+(i===0?"on":"")+'" style="background:'+c[1]+'" aria-label="'+c[0]+'"></button>'}).join("")+'</div>'
 +'<a class="btn wa" id="csOrder" target="_blank" rel="noopener" href="https://wa.me/'+wa+'?text='+encodeURIComponent("Hi PrintAura, I want a Key Chain (₹199) with name: ")+'">Order this on WhatsApp</a></div>'}
function mgFaq(){var q=[["How do I order?","Pick a product, add your name/text and colour, then place the order here or on WhatsApp. We confirm before printing."],
["Can I get my own design made?","Yes — use Custom order and send your idea or photo. We reply with the price before printing."],
["What about delivery and payment?","Delivery charge and time are confirmed on WhatsApp for your pincode. UPI and cash on delivery options show at checkout where available."],
["How long does printing take?","Every piece is printed to order. Ready time is shown on the product where available, and confirmed when you order."]];
 return '<div class="mg-sec"><small>QUESTIONS</small><h2>A little more clarity.</h2></div><div class="mg-faq">'+q.map(function(x){return '<details><summary>'+x[0]+'</summary><p>'+x[1]+'</p></details>'}).join("")+'</div><div class="mg-cta"><h2>MORE JOY.<br>LESS ORDINARY GIFTING.</h2><button class="btn auto" data-a="scroll">Explore the collection</button></div>'}

function shopHTML(){
 var hi=imgSrc(CFG.hero_image);
 var h=offerHTML()+'<div class="hero'+(hi?' img':'')+'"><div class="tx"><small>'+L("Personalised 3D printing · Delhi NCR")+'</small><h1>'+esc(CFG.hero_title||L("Gifts with your name on them"))+'</h1><p>'+esc(CFG.hero_sub||L("Keychains, phone covers, nameplates and décor, printed to order with your text and colours."))+'</p><button class="btn auto" data-a="scroll">'+L("Explore the collection")+'</button></div>'+(hi?'<div class="pic"><img src="'+esc(hi)+'" alt=""></div>':'')+'</div>';
 h+=mgMarquee()+mgStats();
 h+='<div class="trust"><span><b>'+L("Made to order")+'</b> '+L("in Delhi")+'</span><span><b>'+L("Your text")+'</b>, '+L("your colours")+'</span><span><b>UPI</b>'+(CFG.cod?' '+L("or cash on delivery"):'')+'</span>'+(CFG.pickup?'<span><b>'+L("Free pickup")+'</b></span>':'')+'</div>';
 var lo=lastOrder();
 if(loaded&&!failed&&lo)h+='<div class="again"><div><b>'+L("Order again")+'</b><div class="mut">'+esc(lo.items.map(function(i){return i.name+" × "+i.qty}).join(", ")).slice(0,90)+'</div></div><button class="btn sm auto" data-a="reorder">'+L("Add to order")+'</button></div>';
 if(loaded&&!failed&&CFG.combo_on&&+CFG.combo_price>0&&comboList().length>=+CFG.combo_count)h+='<button class="combo" data-a="combo"><span><b>'+esc(CFG.combo_title||Lf("Any {n} for {p}",{n:CFG.combo_count,p:money(CFG.combo_price)}))+'</b><span class="mut">'+Lf("Pick any {n} items and pay one price",{n:CFG.combo_count})+'</span></span><span class="go">'+L("Build combo")+' →</span></button>';
 h+=mgAudience()+mgStudio();
 h+='<div class="sec" id="prods"><h2>'+L("The collection")+'</h2><button class="mut" data-a="track" style="text-decoration:underline">'+L("Track my order")+'</button></div>';
 if(!loaded)return h+'<div class="card mut" style="text-align:center">'+L("Loading the collection…")+'</div>'+footer();
 if(failed)return h+'<div class="card" style="text-align:center"><div class="mut">'+L("Could not load the shop. Check your internet.")+'</div><button class="btn sm ghost auto" style="margin-top:10px" data-a="reload">'+L("Try again")+'</button></div>'+footer();
 var cats=CFG.cats||[];if(cat!=="All"&&cat!=="__saved"&&cats.indexOf(cat)<0)cat="All";
 h+='<div class="tools"><input id="q" type="search" placeholder="'+L("Search products")+'" value="'+esc(q)+'" aria-label="'+L("Search products")+'"><select id="sort" aria-label="'+L("Sort")+'"><option value="">'+L("Featured")+'</option><option value="lo"'+(sort==="lo"?" selected":"")+'>'+L("Price: low to high")+'</option><option value="hi"'+(sort==="hi"?" selected":"")+'>'+L("Price: high to low")+'</option><option value="new"'+(sort==="new"?" selected":"")+'>'+L("Newest")+'</option></select></div>';
 h+='<div class="chips">';["All"].concat(cats).forEach(function(c){h+='<button class="chip'+(c===cat?" on":"")+'" data-a="cat" data-c="'+esc(c)+'">'+esc(c==="All"?L("All"):c)+'</button>'});
 if(WISH.length)h+='<button class="chip'+(cat==="__saved"?" on":"")+'" data-a="cat" data-c="__saved">♥ '+L("Saved")+' ('+WISH.length+')</button>';
 h+='</div><div class="grid" id="grid">'+gridHTML()+'</div>';
 h+='<div class="custom"><div><b>'+L("Want something different?")+'</b><div class="mut">'+L("Send your idea or a photo. We will tell you the price.")+'</div></div><button class="btn sm auto" data-a="custom">'+L("Custom order")+'</button></div>';
 if(REVIEWS.length){h+='<div class="sec"><h2>'+L("Happy customers")+'</h2></div><div class="revs">'+REVIEWS.map(function(r){var s=imgSrc(r.image);return'<div class="rev">'+(s?'<img src="'+esc(s)+'" alt="" loading="lazy">':'')+'<div class="b"><div class="stars" aria-label="'+r.rating+' / 5">'+"★★★★★".slice(0,r.rating)+'<span style="color:var(--line)">'+"★★★★★".slice(r.rating)+'</span></div><b style="font-size:14px">'+esc(r.name)+'</b><p>'+esc(r.body)+'</p></div></div>'}).join("")+'</div>'}
 return h+mgFaq()+footer()}

function gridHTML(){
 var ql=q.trim().toLowerCase();
 var list=PRODUCTS.filter(function(p){return p.on_show!==false&&(cat==="All"||(cat==="__saved"?isWish(p.id):p.cat===cat))&&(!ql||(p.name+" "+p.descr+" "+p.cat).toLowerCase().indexOf(ql)>-1)});
 if(sort==="lo"||sort==="hi"){var big=sort==="lo"?1e9:-1;list.sort(function(a,b){var x=fromPrice(a),y=fromPrice(b);x=x===null?big:x;y=y===null?big:y;return sort==="lo"?x-y:y-x})}
 if(sort==="new")list.sort(function(a,b){return new Date(b.updated_at)-new Date(a.updated_at)});
 list.sort(function(a,b){return(a.in_stock===false)-(b.in_stock===false)});
 if(!list.length)return'<div class="empty">'+(ql?L("No products match")+" \u201c"+esc(q)+"\u201d.":cat==="__saved"?L("Tap the heart on a product to save it."):L("Nothing in this category yet."))+'</div>';
 return list.map(function(p){var src=cover(p),n=(p.images||[]).length,oos=p.in_stock===false;
  return'<div class="pc'+(oos?' oos':'')+'" data-a="open" data-id="'+esc(p.id)+'" role="button" tabindex="0" aria-label="'+esc(p.name)+'"><div class="im">'+(src?'<img src="'+esc(src)+'" alt="" loading="lazy">':esc(p.icon||"🎁"))+(oos?'<span class="tag Out">'+L("Out of stock")+'</span>':p.tag?'<span class="tag '+esc(p.tag)+'">'+esc(L(p.tag))+'</span>':'')+(n>1?'<span class="cnt">1/'+n+'</span>':'')+heart(p.id)+'</div><div class="b"><h3>'+esc(p.name)+'</h3>'+priceHTML(p)+(p.ready_days?'<div class="rd">'+L("Ready in")+' '+esc(p.ready_days)+'</div>':'')+'</div></div>'}).join("")}

function footer(){return(CFG.pickup?'<div style="margin-top:22px">'+pickupInfo()+'</div>':'')+'<footer>PrintAura · Delhi NCR<br>'+L("Every piece is printed to order.")+'<br><button data-a="track">'+L("Track my order")+'</button> · <button data-a="custom">'+L("Custom order")+'</button> · <button data-a="toAdmin">'+L("Owner login")+'</button></footer>'}

var CB=null;
function comboSheet(){var list=comboList(),n=+CFG.combo_count;CB={picks:[],color:"White",font:"Modern",qty:1};
 var h='<div class="top"><h2>'+esc(CFG.combo_title||Lf("Any {n} for {p}",{n:n,p:money(CFG.combo_price)}))+'</h2><button class="x" data-a="close" aria-label="Close">×</button></div><div class="mut">'+Lf("Pick any {n} items and pay one price",{n:n})+' · <b style="color:var(--ink)">'+money(CFG.combo_price)+'</b></div>';
 h+='<div class="cbgrid" id="cbg">'+list.map(function(p){var s=cover(p),fp=fromPrice(p);return'<button class="cbi" data-a="cbPick" data-id="'+esc(p.id)+'" aria-pressed="false"><span class="ci">'+(s?'<img src="'+esc(s)+'" alt="">':esc(p.icon||"🎁"))+'</span><span class="cn">'+esc(p.name)+'</span>'+(fp!==null?'<s class="mut">'+money(fp)+'</s>':'')+'</button>'}).join("")+'</div><div class="mut" id="cbCount" aria-live="polite">0 / '+n+' '+L("picked")+'</div>';
 h+='<label for="cbText">'+L("Names or text for each item")+' *</label><textarea id="cbText" rows="2" placeholder="'+L("e.g. Keychain: RIYA, Cover: R♥")+'"></textarea>';
 h+='<label>'+L("Colour")+'</label><div class="sw" id="cbsw">'+COLORS.map(function(c){return'<button style="background:'+c[1]+'" data-a="cbColor" data-c="'+c[0]+'" class="'+(c[0]==="White"?"on":"")+'" aria-label="'+c[0]+'"></button>'}).join("")+'</div>';
 h+='<label>'+L("Quantity")+'</label><div class="qty"><button data-a="cbQ" data-d="-1" aria-label="Less">−</button><span id="cbQv">1</span><button data-a="cbQ" data-d="1" aria-label="More">+</button></div>';
 h+='<div style="margin-top:18px"><button class="btn" data-a="cbAdd">'+L("Add combo to order")+'</button></div>';openSheet(h)}

var CU=null;
function customSheet(){CU={photos:[]};
 openSheet('<div class="top"><h2>'+L("Custom order")+'</h2><button class="x" data-a="close" aria-label="Close">×</button></div><div class="mut">'+L("Tell us what you want made. Add a photo or sketch if you have one. We will reply with the price before printing.")+'</div>'+
 '<label for="uIdea">'+L("What do you want?")+' *</label><textarea id="uIdea" rows="3" placeholder="'+L("e.g. A lamp with our wedding photo, 15 cm")+'"></textarea>'+
 '<label>'+L("Photos (optional)")+'</label><div class="thumbs" id="uPh"></div><div class="row"><button class="btn sm ghost" data-a="pick" data-t="uCam">'+L("Take photo")+'</button><button class="btn sm ghost" data-a="pick" data-t="uGal">'+L("From gallery")+'</button></div><input type="file" id="uCam" accept="image/*" capture="environment" class="hide"><input type="file" id="uGal" accept="image/*" multiple class="hide">'+
 '<div class="row" style="margin-top:0"><div><label for="uBudget">'+L("Budget (optional)")+'</label><input id="uBudget" inputmode="numeric" placeholder="₹"></div><div><label for="uWhen">'+L("Needed by")+'</label><input id="uWhen" type="date"></div></div>'+
 '<label for="uName">'+L("Your name")+' *</label><input id="uName" autocomplete="name"><label for="uPhone">'+L("Phone number")+' *</label><input id="uPhone" inputmode="tel" autocomplete="tel" placeholder="'+L("10-digit mobile number")+'"><label for="uPin">'+L("Pincode")+'</label><input id="uPin" inputmode="numeric" maxlength="6">'+
 '<div style="margin-top:16px"><button class="btn" data-a="cuSend">'+L("Send request")+'</button></div>')}
function drawCuPhotos(){var b=$("uPh");if(b)b.innerHTML=CU.photos.map(function(d,i){return'<div class="th"><img src="'+esc(d)+'" alt=""><button data-a="cuRm" data-i="'+i+'" aria-label="Remove photo">×</button></div>'}).join("")}

function reviewSheet(r){openSheet('<div class="top"><h2>'+L("Rate your order")+'</h2><button class="x" data-a="close" aria-label="Close">×</button></div><div class="mut">'+L("Thank you for ordering from PrintAura. How was it?")+'</div><label for="rvRef">'+L("Order number")+'</label><input id="rvRef" maxlength="6" value="'+esc(r||"")+'" style="text-transform:uppercase"><label for="rvPh">'+L("Phone number used for the order")+'</label><input id="rvPh" inputmode="tel"><label for="rvName">'+L("Your name")+'</label><input id="rvName"><label>'+L("Stars")+'</label><div class="rstars" id="rvStars">'+[1,2,3,4,5].map(function(n){return'<button data-a="rvStar" data-n="'+n+'" class="on" aria-label="'+n+' / 5">★</button>'}).join("")+'</div><label for="rvBody">'+L("Your review")+' *</label><textarea id="rvBody" rows="3" maxlength="500"></textarea><div class="err" id="rvErr" aria-live="polite"></div><div style="margin-top:14px"><button class="btn" data-a="rvSend">'+L("Send review")+'</button></div>');window.__rv=5}

function coState(){var pk=!!(CFG.pickup&&(document.querySelector("input[name=dl]:checked")||{}).value==="pickup");return{pickup:pk,gift:!!($("cGift")&&$("cGift").checked),zone:pk?{ok:true,fee:0}:zoneFee(($("cPin")||{}).value)}}
function sumHTML(){var s=subtotal();if(s===null)return'<div class="note">'+L("Some items are priced after we review your design. We will confirm the final price with you.")+'</div>';
 var st=coState(),fa=num(CFG.free_above)||0,base=st.pickup?0:(st.zone.ok&&st.zone.fee!==null&&st.zone.fee!==undefined?st.zone.fee:(num(CFG.fee)||0)),f=st.pickup?0:(fa&&s-CO.discount>=fa?0:base),g=st.gift?(num(CFG.gift_fee)||0):0,t=s-CO.discount+f+g,ap=num(CFG.advance_pct)||0,adv=ap>0&&t>=(num(CFG.advance_above)||0)?Math.round(t*ap/100):0;
 return'<div class="sum"><div><span>'+L("Items")+'</span><span>'+money(s)+'</span></div>'+(CO.discount?'<div style="color:var(--ok)"><span>'+L("Coupon")+' '+esc(CO.coupon)+'</span><span>−'+money(CO.discount)+'</span></div>':'')+'<div><span>'+(st.pickup?L("Pickup"):L("Delivery"))+'</span><span>'+(f?money(f):L("Free"))+'</span></div>'+(st.gift?'<div><span>'+L("Gift wrap")+'</span><span>'+(g?money(g):L("Free"))+'</span></div>':'')+'<div class="big"><span>'+L("Total")+'</span><span>'+money(t)+'</span></div>'+(adv?'<div style="color:var(--acc2)"><span>'+Lf("Advance to pay now ({p}%)",{p:ap})+'</span><span>'+money(adv)+'</span></div>':'')+(f&&fa?'<div class="mut">'+Lf("Free delivery on orders above {n}",{n:money(fa)})+'</div>':'')+'</div>'}
function pinMsg(){var e=$("pinMsg");if(!e)return;var z=zoneFee($("cPin").value);if(!(CFG.zones||[]).length||z.ok===null){e.textContent="";e.className="mut";return}
 if(z.ok){e.textContent=Lf("We deliver here. Delivery charge {n}",{n:money(z.fee)});e.className="okmsg"}else{e.textContent=CFG.pickup?L("Sorry, we do not deliver to this pincode. You can choose self pickup."):L("Sorry, we do not deliver to this pincode yet.");e.className="err"}}

function checkout(){
 var h='<div class="top"><h2>'+L("Your order")+'</h2><button class="x" data-a="close" aria-label="Close">×</button></div>';
 cart.forEach(function(i,k){var lt=lineTotal(i.price,i.qty,i.tiers);h+='<div class="line"><div class="t"><b>'+esc(i.name)+' × '+i.qty+(lt!==null?' · '+money(lt):'')+'</b>'+(i.size?L("Option")+': '+esc(i.size)+'<br>':'')+(i.model?L("Phone model")+': '+esc(i.model)+'<br>':'')+L("Text")+': '+esc(i.text)+' ('+esc(L(i.font||"Modern"))+')<br>'+L("Colour")+': '+esc(L(i.color))+(i.note?'<br>'+L("Note")+': '+esc(i.note):'')+((i.photos||[]).length?'<br>'+L("Photos")+': '+i.photos.length:'')+'</div><button class="rm" data-a="rm" data-k="'+k+'" aria-label="Remove '+esc(i.name)+'">×</button></div>'});
 var s=subtotal();
 if(s!==null)h+='<label for="cCoupon">'+L("Coupon or referral code")+'</label><div class="row" style="margin-top:0"><input id="cCoupon" value="'+esc(CO.coupon)+'" placeholder="FIRST10" style="flex:3;text-transform:uppercase"><button class="btn sm ghost" data-a="coupon" style="flex:1">'+L("Apply")+'</button></div><div class="err" id="cpErr" aria-live="polite"></div>';
 var gf=num(CFG.gift_fee)||0;
 h+='<label class="chk"><input type="checkbox" id="cGift"> '+L("Gift wrap this order")+(gf?' (+'+money(gf)+')':'')+'</label><div id="giftBox" class="hide"><label for="cGiftMsg">'+L("Message for the card")+'</label><textarea id="cGiftMsg" rows="2" maxlength="200" placeholder="'+L("e.g. Happy birthday Riya!")+'"></textarea></div>';
 h+='<div id="sum">'+sumHTML()+'</div>';
 h+='<label for="cName">'+L("Your name")+' *</label><input id="cName" autocomplete="name"><label for="cPhone">'+L("Phone number")+' *</label><input id="cPhone" inputmode="tel" autocomplete="tel" placeholder="'+L("10-digit mobile number")+'">';
 if(CFG.pickup)h+='<label>'+L("How do you want it?")+'</label><div class="seg"><label><input type="radio" name="dl" value="delivery" checked> '+L("Home delivery")+'</label><label><input type="radio" name="dl" value="pickup"> '+L("Self pickup (free)")+'</label></div><div id="pickBox" class="hide">'+pickupInfo()+'</div>';
 h+='<div id="addrBox"><label for="cAddr">'+L("Delivery address")+'</label><textarea id="cAddr" rows="2" autocomplete="street-address" placeholder="'+L("House, street, area")+'"></textarea><div class="row" style="margin-top:0"><div><label for="cCity">'+L("City")+'</label><input id="cCity" placeholder="'+L("e.g. Najafgarh")+'"></div><div><label for="cPin">'+L("Pincode")+((CFG.zones||[]).length?' *':'')+'</label><input id="cPin" inputmode="numeric" maxlength="6" autocomplete="postal-code"></div></div><div id="pinMsg" class="mut" aria-live="polite"></div></div>';
 h+='<label>'+L("Payment")+'</label><div class="seg">'+(CFG.upi?'<label><input type="radio" name="pay" value="UPI" checked> '+L("Pay by UPI")+'</label>':'')+(CFG.cod?'<label><input type="radio" name="pay" value="COD"'+(CFG.upi?'':' checked')+'> '+L("Cash on delivery")+'</label>':'')+(!CFG.upi&&!CFG.cod?'<label><input type="radio" name="pay" value="Later" checked> '+L("Decide later")+'</label>':'')+'</div>';
 h+='<label for="cNotes">'+L("Order notes")+'</label><textarea id="cNotes" rows="2"></textarea>';
 h+='<div style="display:grid;gap:10px;margin-top:16px"><button class="btn" data-a="send" data-s="App">'+L("Place order")+'</button>'+(CFG.wa?'<button class="btn wa" data-a="send" data-s="WhatsApp">'+L("Place order and chat on WhatsApp")+'</button>':'')+(CFG.ig?'<button class="btn ghost" data-a="send" data-s="Instagram DM">'+L("Place order and message on Instagram")+'</button>':'')+'</div>';
 h+='<div class="note">'+L("Your order and photos reach us directly. We will call or message you to confirm.")+'</div>';
 openSheet(h)}

function sendOrder(src){
 if(busy)return;var name=$("cName").value.trim(),ph=$("cPhone").value.trim(),st=coState();
 if(!name){toast(L("Please enter your name"));$("cName").focus();return}
 if(ph.replace(/\D/g,"").length<10){toast(L("Please enter a 10-digit phone number"));$("cPhone").focus();return}
 if(!st.pickup&&(CFG.zones||[]).length&&subtotal()!==null){if(st.zone.ok===null){toast(L("Please enter your 6-digit pincode"));$("cPin").focus();return}if(st.zone.ok===false){toast(errMsg("no_delivery"));$("cPin").focus();return}}
 var pay=(document.querySelector("input[name=pay]:checked")||{}).value||"";
 var o={customer:name,phone:ph,address:st.pickup?"":$("cAddr").value.trim(),city:st.pickup?"":$("cCity").value.trim(),pincode:st.pickup?"":$("cPin").value.trim(),notes:$("cNotes").value.trim(),pay:pay,coupon:CO.coupon,source:src,
  delivery:st.pickup?"pickup":"delivery",gift:st.gift,gift_msg:st.gift?$("cGiftMsg").value.trim():"",
  items:cart.map(function(i){var x={pid:i.pid,name:i.name,qty:i.qty,size:i.size||"",font:i.font||"Modern",text:i.text,model:i.model,color:i.color,note:i.note,photoCount:(i.photos||[]).length};if(i.picks)x.picks=i.picks;return x})};
 var photos=[];cart.forEach(function(i){photos=photos.concat(i.photos||[])});
 wait(true,photos.length?L("Sending your photos…"):L("Placing your order…"));
 rpc("pa_place_order",{o:o,photos:photos}).then(function(r){wait(false);o.ref=ref(r.id);o.total=r.total;o.advance=+r.advance||0;
  lsSet("pa_last",{items:cart.map(function(i){var c=Object.assign({},i);c.photos=[];return c})});
  cart=[];saveCart();CO={coupon:"",discount:0};render();doneSheet(o,src)}).catch(fail)}

function doneSheet(o,src){
 var txt=orderText(o),wa=phoneDigits(CFG.wa),ig=(CFG.ig||"").replace(/[^A-Za-z0-9._]/g,"");window.__otext=txt.replace(/\*/g,"");
 var payAmt=o.advance>0?o.advance:o.total;
 var h='<div class="top"><h2>'+L("Order received")+'</h2><button class="x" data-a="close" aria-label="Close">×</button></div>';
 h+='<div style="font-size:15px">'+Lf("Thank you, {n}. Your order number is",{n:esc(o.customer)})+' <b>'+esc(o.ref)+'</b>.</div><div class="mut" style="margin-top:4px">'+(o.total==null?L("Save it to track your order. We will contact you to confirm the design and price."):L("Save it to track your order. We will contact you to confirm the design."))+'</div>';
 if(o.delivery==="pickup")h+='<div style="margin-top:12px">'+pickupInfo()+'</div><div class="mut" style="margin-top:6px">'+L("We will message you when it is ready.")+'</div>';
 if(o.advance>0)h+='<div class="note">'+Lf("Please pay an advance of {a} now. The remaining {b} is paid on delivery.",{a:money(o.advance),b:money(o.total-o.advance)})+'</div>';
 var canPay=(o.pay==="UPI"||o.advance>0)&&CFG.upi&&payAmt!=null&&payAmt>0;
 if(canPay)h+='<div class="card" style="margin-top:14px;text-align:center"><h4>'+Lf("Pay {n} by UPI",{n:money(payAmt)})+'</h4><div class="qr" id="qr"></div><div class="mut">'+L("Scan with any UPI app, or tap below on your phone.")+'</div><a class="btn" style="margin-top:10px" href="'+esc(upiLink({ref:o.ref,total:payAmt}))+'">'+L("Pay with UPI app")+'</a><div class="mut" style="margin-top:8px">UPI ID: '+esc(CFG.upi)+'</div></div>';
 else if(o.pay==="UPI"&&o.total==null)h+='<div class="note">'+L("We will send you the UPI payment details once the price is confirmed.")+'</div>';
 if(+CFG.ref_pct>0){var code="REF"+o.ref,url=location.origin+location.pathname,msg=Lf("Get {p}% off your first PrintAura order with my code {c}",{p:CFG.ref_pct,c:code})+": "+url;
  h+='<div class="refbox"><b>'+Lf("Share and save: friends get {p}% off",{p:CFG.ref_pct})+'</b><div class="mut">'+(+CFG.ref_reward_pct?Lf("When a friend orders with your code, you get {p}% off your next order.",{p:CFG.ref_reward_pct}):"")+'</div><div class="code">'+code+'</div><a class="btn sm wa" href="https://wa.me/?text='+encodeURIComponent(msg)+'" target="_blank" rel="noopener">'+L("Share on WhatsApp")+'</a></div>'}
 h+='<div style="display:grid;gap:10px;margin-top:14px">';
 if(src==="WhatsApp"&&wa)h+='<a class="btn wa" href="https://wa.me/'+wa+'?text='+encodeURIComponent(txt)+'" target="_blank" rel="noopener">'+L("Open WhatsApp and send")+'</a>';
 if(src==="Instagram DM"){h+='<button class="btn soft" data-a="copyOrder">'+L("Copy order text")+'</button>';if(ig)h+='<a class="btn ghost" href="https://ig.me/m/'+ig+'" target="_blank" rel="noopener">'+L("Open Instagram DM")+'</a>'}
 h+='<button class="btn ghost" data-a="close">'+L("Back to the shop")+'</button></div>';
 openSheet(h);
 if(canPay&&window.QRCode){try{new QRCode($("qr"),{text:upiLink({ref:o.ref,total:payAmt}),width:190,height:190,colorDark:"#1c1a24",colorLight:"#ffffff"})}catch(e){}}}

function dayKey(d){var x=new Date(d);return x.getFullYear()+"-"+x.getMonth()+"-"+x.getDate()}
function todayHTML(){var now=new Date(),tk=dayKey(now),wk=new Date(now.getTime()-6*864e5);wk.setHours(0,0,0,0);
 var live=A.orders.filter(function(o){return o.status!=="Cancelled"}),td=live.filter(function(o){return dayKey(o.ts)===tk}),w=live.filter(function(o){return new Date(o.ts)>=wk});
 var sum=function(l){return l.reduce(function(s,o){var t=oTotal(o);return s+(t||0)},0)},by={};w.forEach(function(o){(o.items||[]).forEach(function(i){by[i.name]=(by[i.name]||0)+(+i.qty||1)})});
 var top=Object.keys(by).sort(function(a,b){return by[b]-by[a]})[0];
 return'<div class="today"><div class="th2"><b>'+L("Today")+'</b><span class="mut">'+now.toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"short"})+(A.me?' · '+esc(A.me):'')+'</span></div><div class="kpi"><div><b>'+td.length+'</b><span>orders today</span></div><div><b>'+money(sum(td))+'</b><span>sales today</span></div><div><b>'+money(sum(w))+'</b><span>last 7 days</span></div><div><b style="font-size:15px">'+esc(top||"—")+'</b><span>top this week</span></div></div></div>'}
function adminHTML(){
 var c=function(s){return A.orders.filter(function(o){return o.status===s}).length};
 var h=todayHTML()+'<div class="stats"><div class="st"><b>'+c("New")+'</b><span>New</span></div><div class="st"><b>'+c("Printing")+'</b><span>Printing</span></div><div class="st"><b>'+c("Ready")+'</b><span>Ready</span></div><div class="st"><b>'+A.orders.filter(function(o){return o.status!=="Cancelled"&&!o.paid&&(o.final_price||o.total)}).length+'</b><span>Unpaid</span></div></div>';
 var lf=lowFil();if(lf.length)h+='<div class="alert">Low filament: '+lf.map(function(f){return esc(f.color)+" ("+Math.round(f.grams)+" g)"}).join(", ")+'</div>';
 var oos=A.products.filter(function(p){return p.in_stock===false&&p.on_show!==false}).length;if(oos)h+='<div class="alert" style="background:var(--warnsoft);color:var(--warn)">'+oos+' product'+(oos===1?" is":"s are")+' marked out of stock</div>';
 var pr=(A.reviews||[]).filter(function(r){return r.pending}).length;if(pr)h+='<div class="alert" style="background:var(--accsoft);color:var(--acc)">'+pr+' new review'+(pr===1?"":"s")+' waiting for approval</div>';
 h+='<div class="tabs">';[["orders","Orders"+(lastUnseen?" ("+lastUnseen+" new)":"")],["queue","Print queue"],["customers","Customers"],["products","Products"],["cats","Categories"],["coupons","Coupons"],["reviews","Reviews"+(pr?" ("+pr+")":"")],["filament","Filament"],["expenses","Expenses"],["report","Profit"],["calc","Pricing"],["maint","Maintenance"],["activity","Activity"],["settings","Settings"]].forEach(function(t){h+='<button class="chip'+(tab===t[0]?" on":"")+'" data-a="tab" data-t="'+t[0]+'">'+t[1]+'</button>'});
 h+='</div>';
 h+=({orders:ordersTab,queue:queueTab,customers:customersTab,products:productsTab,cats:catsTab,coupons:couponsTab,reviews:reviewsTab,filament:filamentTab,expenses:expensesTab,report:reportTab,calc:calcTab,maint:maintTab,activity:activityTab,settings:settingsTab}[tab]||ordersTab)();
 return h}

function statusMsg(o){var n=o.customer,r=ref(o.id),t=oTotal(o),s=o.status,site=location.origin+location.pathname;
 if(s==="New")return"Namaste "+n+", PrintAura par aapka order #"+r+" mil gaya hai. Hum jald hi design confirm karenge."+(+o.advance&&!o.paid&&CFG.upi?" Advance "+money(o.advance)+" UPI par bhej dein: "+CFG.upi:"");
 if(s==="Printing")return"Namaste "+n+", aapka order #"+r+" abhi print ho raha hai.";
 if(s==="Ready")return"Namaste "+n+", aapka order #"+r+" ready hai! "+(o.delivery==="pickup"?"Aap ise yahan se le sakte hain: "+(CFG.pickup_addr||"PrintAura")+(CFG.open_time?" ("+t12(CFG.open_time)+" – "+t12(CFG.close_time)+")":"")+"."+(CFG.maps_link?" Map: "+CFG.maps_link:""):"Hum jald hi deliver kar denge.")+(t!=null&&!o.paid?" Total: "+money(t)+(+o.advance?" (advance "+money(o.advance)+" ke baad baaki "+money(t-o.advance)+")":"")+"."+(CFG.upi?" UPI: "+CFG.upi:""):"");
 if(s==="Delivered")return"Namaste "+n+", aapka order #"+r+" deliver ho gaya. PrintAura chunne ke liye shukriya! Kaisa laga? Yahan review dein: "+site+"#review="+r;
 return"Namaste "+n+", aapka order #"+r+" cancel kar diya gaya hai. Koi sawal ho toh reply karein."}

function ordersTab(){
 var cm=customers();
 var h='<div class="row" style="margin:4px 0 12px"><button class="btn ghost" data-a="newOrder">+ Add order from DM or call</button><button class="btn ghost auto" data-a="refresh">Refresh</button></div>';
 if(!A.orders.length)return h+'<div class="card mut">No orders yet. New orders from the shop show up here.</div>';
 A.orders.forEach(function(o){var t=oTotal(o),cu=cm[pkey(o.phone)],rep=cu&&cu.count>1,rb=o.referred_by?A.orders.filter(function(x){return x.id===o.referred_by})[0]:null;
  h+='<div class="card'+(o.seen?'':' new')+'"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><h4>'+esc(o.customer)+(o.seen?'':' <span class="badge" style="background:var(--pink);color:#fff">New</span>')+(rep?' <span class="badge paid">Repeat ×'+cu.count+'</span>':'')+'</h4><span class="badge s-'+esc(o.status)+'">'+esc(o.status)+'</span></div><div class="mut">'+dateStr(o.ts)+' · #'+esc(ref(o.id))+(o.source?" · "+esc(o.source):"")+(o.phone?" · "+esc(o.phone):"")+'</div>';
  h+='<div style="margin-top:8px;font-size:13.5px">'+(o.items||[]).map(function(i){return'<b>'+esc(i.name)+'</b>'+(i.size?' ('+esc(i.size)+')':'')+' ×'+esc(i.qty)+(i.text?' — '+esc(i.text):'')+(i.color?' ('+esc(i.color)+(i.font?", "+esc(i.font)+" font":"")+(i.model?", "+esc(i.model):"")+')':'')+(+i.bulk_pct?' <span class="mut">bulk −'+i.bulk_pct+'%</span>':'')+(i.note?'<br><span class="mut">'+esc(i.note)+'</span>':'')}).join("<br>")+'</div>';
  if(o.delivery==="pickup")h+='<div style="margin-top:6px"><span class="badge s-Ready">Self pickup</span></div>';
  else if(o.address||o.city||o.pincode)h+='<div class="mut" style="margin-top:6px">Deliver to: '+esc([o.address,o.city,o.pincode].filter(Boolean).join(", "))+'</div>';
  if(o.gift)h+='<div class="mut" style="margin-top:4px">Gift wrap'+(o.gift_msg?': \u201c'+esc(o.gift_msg)+'\u201d':'')+'</div>';
  if(o.est_hours)h+='<div class="mut" style="margin-top:4px">Print time about '+(+o.est_hours)+' h</div>';
  if(rb)h+='<div class="mut" style="margin-top:4px">Referred by '+esc(rb.customer)+' (#'+esc(ref(rb.id))+')'+(o.reward_code&&rb.phone?' · <a href="https://wa.me/'+phoneDigits(rb.phone)+'?text='+encodeURIComponent("Namaste "+rb.customer+", aapke code se "+o.customer+" ne PrintAura par order kiya. Shukriya! Aapke agle order par "+CFG.ref_reward_pct+"% off ka code: "+o.reward_code)+'" target="_blank" rel="noopener">Send reward '+esc(o.reward_code)+'</a>':'')+'</div>';
  if((o.photos||[]).length)h+='<div class="thumbs">'+o.photos.map(function(p,k){var s=IMGS["o:"+p];return s?'<a class="th" href="'+esc(s)+'" target="_blank" rel="noopener" download="printaura-'+esc(ref(o.id))+'-'+(k+1)+'.jpg"><img src="'+esc(s)+'" alt="Customer photo '+(k+1)+'"></a>':'<button class="th" data-a="oPhoto" data-id="'+esc(p)+'">Photo '+(k+1)+'</button>'}).join("")+'</div>';
  h+='<div class="mut" style="margin-top:6px">'+(t!=null?"Total "+money(t)+(o.discount>0?" (code "+esc(o.coupon)+")":"")+(+o.advance?" · advance "+money(o.advance):""):"Price not set")+' · '+esc(o.pay||"—")+' · <span class="badge '+(o.paid?"paid":"unpaid")+'">'+(o.paid?"Paid":"Not paid")+'</span></div>';
  if(o.notes)h+='<div class="mut" style="margin-top:4px;white-space:pre-line">Note: '+esc(o.notes)+'</div>';
  h+='<div class="row"><select data-a="status" data-id="'+esc(o.id)+'" aria-label="Status">'+STATUSES.map(function(s){return'<option'+(s===o.status?" selected":"")+'>'+s+'</option>'}).join("")+'</select><button class="btn sm ghost" data-a="editOrder" data-id="'+esc(o.id)+'">Price &amp; payment</button></div><div class="row" style="margin-top:8px">';
  if(o.phone)h+='<a class="btn sm wa" href="https://wa.me/'+phoneDigits(o.phone)+'?text='+encodeURIComponent(statusMsg(o))+'" target="_blank" rel="noopener">Send "'+esc(o.status)+'" update</a>';
  h+='<button class="btn sm ghost" data-a="bill" data-id="'+esc(o.id)+'">Bill</button>'+(A.owner?'<button class="btn sm red" data-a="delOrder" data-id="'+esc(o.id)+'">Delete</button>':'')+'</div></div>'});
 if(lastUnseen)setTimeout(function(){rpc("pa_mark_seen",{p_pin:PIN}).then(function(){lastUnseen=0;A.orders.forEach(function(o){o.seen=true});var d=$("hDot");if(d)d.classList.add("hide")}).catch(function(){})},4000);
 return h}

function productsTab(){
 var h='<div class="row" style="margin:4px 0 12px"><button class="btn ghost" data-a="editProd" data-id="">+ New product</button></div><div class="mut" style="margin:0 2px 10px">Use ↑ ↓ to set the order products appear in the shop.</div>';
 A.products.forEach(function(p,i){var s=cover(p),fp=fromPrice(p),oos=p.in_stock===false;h+='<div class="card"><div style="display:flex;gap:12px;align-items:center"><div class="pt">'+(s?'<img src="'+esc(s)+'" alt="">':esc(p.icon||"🎁"))+'</div><div style="flex:1"><h4>'+esc(p.name)+'</h4><div class="mut">'+esc(p.cat)+" · "+(fp!==null?((p.variants||[]).length>1?"from ":"")+money(fp):"no price")+" · "+(p.images||[]).length+" photo"+((p.images||[]).length===1?"":"s")+(p.tag?" · "+esc(p.tag):"")+(+p.print_hours?" · "+(+p.print_hours)+" h":"")+(p.combo_ok?" · combo":"")+(p.on_show!==false?"":" · hidden")+'</div>'+(oos?'<span class="badge s-Cancelled">Out of stock</span>':'')+'</div><div class="mv2"><button class="x" data-a="pMove" data-i="'+i+'" data-d="-1" aria-label="Move up"'+(i?'':' disabled')+'>↑</button><button class="x" data-a="pMove" data-i="'+i+'" data-d="1" aria-label="Move down"'+(i<A.products.length-1?'':' disabled')+'>↓</button></div></div><div class="row"><button class="btn sm ghost" data-a="editProd" data-id="'+esc(p.id)+'">Edit</button><button class="btn sm '+(oos?"soft":"ghost")+'" data-a="stock" data-id="'+esc(p.id)+'">'+(oos?"Back in stock":"Mark out of stock")+'</button></div></div>'});
 return h}

function editProd(id){
 var p=A.products.filter(function(x){return x.id===id})[0]||{id:"",cat:(A.config.cats||["Gifts"])[0],name:"",descr:"",price:"",old_price:"",tag:"",preview:"none",images:[],text_label:"Text to print",need_model:false,on_show:true,variants:[],tiers:[],ready_days:"",in_stock:true,combo_ok:false,print_hours:0};
 ED={images:(p.images||[]).slice(),variants:clone(p.variants||[]),tiers:clone(p.tiers||[])};
 var h='<div class="top"><h2>'+(p.id?"Edit product":"New product")+'</h2><button class="x" data-a="close" aria-label="Close">×</button></div><input type="hidden" id="eId" value="'+esc(p.id)+'">'+
 '<label>Photos (up to '+MAXP+'). Tap ★ to make a photo the cover.</label><div class="thumbs big" id="ePh"></div><div class="row"><button class="btn sm ghost" data-a="pick" data-t="eCam">Take photo</button><button class="btn sm ghost" data-a="pick" data-t="eGal">From gallery</button></div><input type="file" id="eCam" accept="image/*" capture="environment" class="hide"><input type="file" id="eGal" accept="image/*" multiple class="hide">'+
 '<label for="eName">Name</label><input id="eName" value="'+esc(p.name)+'"><div class="row" style="margin-top:0"><div><label for="eCat">Category</label><select id="eCat">'+(A.config.cats||[]).map(function(c){return'<option'+(c===p.cat?" selected":"")+'>'+esc(c)+'</option>'}).join("")+'</select></div><div><label for="eTag">Tag</label><select id="eTag">'+TAGS.map(function(t){return'<option value="'+t+'"'+(t===(p.tag||"")?" selected":"")+'>'+(t||"No tag")+'</option>'}).join("")+'</select></div></div>'+
 '<label for="eDesc">Description</label><textarea id="eDesc" rows="2">'+esc(p.descr)+'</textarea><div class="row" style="margin-top:0"><div><label for="ePrice">Price ₹</label><input id="ePrice" inputmode="decimal" value="'+esc(p.price)+'" placeholder="Empty = on request"></div><div><label for="eOld">Old price ₹ (for Sale)</label><input id="eOld" inputmode="decimal" value="'+esc(p.old_price)+'"></div></div>'+
 '<label>Options / designs (optional)</label><div class="mut">Each option can have its own price. Leave empty if there is only one.</div><div id="eVar"></div><button class="btn sm ghost auto" data-a="addVar" style="margin-top:8px">+ Add option</button>'+
 '<label>Bulk price (optional)</label><div class="mut">Discount when someone orders many, e.g. 10+ pcs = 10% off.</div><div id="eTier"></div><button class="btn sm ghost auto" data-a="addTier" style="margin-top:8px">+ Add bulk price</button>'+
 '<div class="row" style="margin-top:0"><div><label for="eReady">Ready in</label><input id="eReady" value="'+esc(p.ready_days||"")+'" placeholder="e.g. 2-3 days"></div><div><label for="eHrs">Print time per piece (hours)</label><input id="eHrs" inputmode="decimal" value="'+esc(+p.print_hours||"")+'" placeholder="e.g. 1.5"></div></div>'+
 '<label for="ePv">Live preview shape</label><select id="ePv">'+PREVIEWS.map(function(v){return'<option value="'+v[0]+'"'+(v[0]===(p.preview||"none")?" selected":"")+'>'+v[1]+'</option>'}).join("")+'</select>'+
 '<label for="eTL">What to ask the customer</label><input id="eTL" value="'+esc(p.text_label)+'">'+
 '<label class="chk"><input type="checkbox" id="eModel"'+(p.need_model?" checked":"")+'> Ask for phone model</label><label class="chk"><input type="checkbox" id="eCombo"'+(p.combo_ok?" checked":"")+'> Can be picked in a combo</label><label class="chk"><input type="checkbox" id="eStock"'+(p.in_stock!==false?" checked":"")+'> In stock</label><label class="chk"><input type="checkbox" id="eOn"'+(p.on_show!==false?" checked":"")+'> Show in shop</label>'+
 '<div class="row" style="margin-top:16px"><button class="btn" data-a="saveProd">Save</button>'+(p.id&&A.owner?'<button class="btn red" data-a="delProd" data-id="'+esc(p.id)+'">Delete</button>':'')+'</div>';
 openSheet(h);drawEdPhotos();drawRows()}
function prodObj(p){return{id:p.id,cat:p.cat,name:p.name,descr:p.descr,price:p.price,old_price:p.old_price,tag:p.tag,preview:p.preview,images:p.images||[],text_label:p.text_label,need_model:p.need_model,on_show:p.on_show,variants:p.variants||[],tiers:p.tiers||[],ready_days:p.ready_days||"",in_stock:p.in_stock!==false,icon:p.icon,combo_ok:!!p.combo_ok,print_hours:+p.print_hours||0}}

function reviewsTab(){
 var h='<div class="mut" style="margin:4px 2px 10px">When you mark an order Delivered, the WhatsApp update has a review link. New reviews wait here for your approval.</div><button class="btn ghost" data-a="editRev" data-id="" style="margin:0 0 12px">+ Add review or photo of finished work</button>';
 if(!(A.reviews||[]).length)h+='<div class="card mut">No reviews yet.</div>';
 (A.reviews||[]).forEach(function(r){var s=imgSrc(r.image);h+='<div class="card'+(r.pending?' new':'')+'"><div style="display:flex;gap:12px;align-items:center"><div class="pt">'+(s?'<img src="'+esc(s)+'" alt="">':'★')+'</div><div style="flex:1"><h4>'+esc(r.name)+(r.pending?' <span class="badge" style="background:var(--pink);color:#fff">Waiting</span>':'')+'</h4><div class="mut">'+"★★★★★".slice(0,r.rating)+(r.order_ref?' · order #'+esc(r.order_ref):'')+(r.on_show?" · shown":" · hidden")+'</div><div style="font-size:13.5px;margin-top:4px">'+esc(r.body)+'</div></div></div><div class="row">'+(r.pending||!r.on_show?'<button class="btn sm soft" data-a="rvApprove" data-id="'+esc(r.id)+'">Approve and show</button>':'<button class="btn sm ghost" data-a="rvHide" data-id="'+esc(r.id)+'">Hide</button>')+'<button class="btn sm ghost" data-a="editRev" data-id="'+esc(r.id)+'">Edit</button></div></div>'});
 return h}

var EXC=["Filament","Electricity","Packing","Delivery","Tools and parts","Ads","Other"];
function expensesTab(){var now=new Date(),ym=now.getFullYear()+"-"+now.getMonth(),xs=A.expenses||[],mon=xs.filter(function(x){var d=new Date(x.day);return d.getFullYear()+"-"+d.getMonth()===ym}),tot=mon.reduce(function(s,x){return s+ +x.amount},0),by={};mon.forEach(function(x){by[x.cat]=(by[x.cat]||0)+ +x.amount});
 var h='<div class="kpi"><div><b>'+money(tot)+'</b><span>spent this month</span></div><div><b>'+mon.length+'</b><span>entries</span></div></div>';
 if(Object.keys(by).length)h+='<div class="card"><h4>This month by type</h4><div class="bars">'+Object.keys(by).sort(function(a,b){return by[b]-by[a]}).map(function(k){return'<div><div>'+esc(k)+'<span style="width:'+(by[k]/tot*100)+'%"></span></div><b>'+money(by[k])+'</b></div>'}).join("")+'</div></div>';
 h+='<div class="card"><h4>Add expense</h4><div class="row" style="margin-top:0"><div><label for="xAmt">Amount ₹</label><input id="xAmt" inputmode="decimal"></div><div><label for="xCat">Type</label><select id="xCat">'+EXC.map(function(c){return'<option>'+c+'</option>'}).join("")+'</select></div></div><div class="row" style="margin-top:0"><div><label for="xDay">Date</label><input id="xDay" type="date" value="'+toLocalInput(now).slice(0,10)+'"></div><div><label for="xNote">Note</label><input id="xNote" placeholder="e.g. 2 kg white PLA"></div></div><div style="margin-top:12px"><button class="btn" data-a="xAdd">Add expense</button></div></div>';
 xs.slice(0,60).forEach(function(x){h+='<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><b>'+money(x.amount)+'</b> · '+esc(x.cat)+'<div class="mut">'+new Date(x.day).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})+(x.note?' · '+esc(x.note):'')+'</div></div><button class="x" data-a="xDel" data-id="'+esc(x.id)+'" aria-label="Delete expense">×</button></div>'});
 return h}

function activityTab(){var l=A.log||[];if(!l.length)return'<div class="card mut">Changes made in Admin will show up here, with who made them.</div>';
 return'<div class="mut" style="margin:4px 2px 10px">Last '+l.length+' changes. Kept for 6 months.</div>'+l.map(function(x){return'<div class="logrow"><div><b>'+esc(x.who)+'</b> '+esc(x.action)+(x.ref?' <span class="mut">#'+esc(x.ref)+'</span>':'')+'</div><span class="mut">'+dateStr(x.ts)+'</span></div>'}).join("")}

function reportTab(){
 var now=new Date(),opts=[];for(var i=0;i<12;i++){var d=new Date(now.getFullYear(),now.getMonth()-i,1);opts.push([d.getFullYear()+"-"+(d.getMonth()+1),d.toLocaleString("en-IN",{month:"long",year:"numeric"})])}
 if(!RM)RM=opts[0][0];
 var ym=RM.split("-"),inM=function(t){var d=new Date(t);return d.getFullYear()==ym[0]&&d.getMonth()+1==ym[1]},list=A.orders.filter(function(o){return inM(o.ts)&&o.status!=="Cancelled"});
 var rev=0,cost=0,priced=0,costed=0,paid=0,by={},exp=(A.expenses||[]).filter(function(x){return inM(x.day)}).reduce(function(s,x){return s+ +x.amount},0);
 list.forEach(function(o){var t=oTotal(o);if(t!=null){rev+=t;priced++;if(o.paid)paid+=t}if(o.cost!=null){cost+=+o.cost;costed++}(o.items||[]).forEach(function(i){by[i.name]=(by[i.name]||0)+(+i.qty||1)})});
 var top=Object.keys(by).map(function(k){return[k,by[k]]}).sort(function(a,b){return b[1]-a[1]}).slice(0,5),mx=top.length?top[0][1]:1;
 var h='<label for="rm">Month</label><select id="rm">'+opts.map(function(o){return'<option value="'+o[0]+'"'+(o[0]===RM?" selected":"")+'>'+o[1]+'</option>'}).join("")+'</select>';
 h+='<div class="kpi"><div><b>'+money(rev)+'</b><span>Sales</span></div><div><b>'+money(rev-cost-exp)+'</b><span>Real profit</span></div><div><b>'+money(cost)+'</b><span>Order costs</span></div><div><b>'+money(exp)+'</b><span>Expenses</span></div></div>';
 h+='<div class="mut">Real profit = sales − order costs − expenses. '+money(paid)+' received so far. '+(list.length-priced?(list.length-priced)+" order"+(list.length-priced===1?"":"s")+" without a price. ":"")+(priced-costed>0?(priced-costed)+" order"+(priced-costed===1?"":"s")+" without a cost.":"")+'</div>';
 h+='<div class="card" style="margin-top:12px"><h4>Top products</h4>'+(top.length?'<div class="bars">'+top.map(function(t){return'<div><div>'+esc(t[0])+'<span style="width:'+(t[1]/mx*100)+'%"></span></div><b>'+t[1]+'</b></div>'}).join("")+'</div>':'<div class="mut">No orders this month.</div>')+'</div>';
 return h}

var ZN=null;
function settingsTab(){var c=A.config;HERO=c.hero_image||"";var hs=imgSrc(HERO);ZN=clone(c.zones||[]);
 var who='<div class="card"><h4>Logged in as '+esc(A.me||"")+'</h4><div class="mut">'+(A.owner?"Owner: you can change everything.":"Staff: you can manage orders, products, reviews, filament and expenses. Only the owner can change settings.")+'</div></div>';
 if(!A.owner)return who+'<div class="card"><h4>Install the app</h4><div class="mut">On Android: browser menu → "Add to Home screen". On iPhone: Share → "Add to Home Screen".</div></div><button class="btn ghost" data-a="logout">Log out</button>';
 var days=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
 return who+'<div class="card"><h4>Shop theme</h4><div class="mut">Tap to try it. Press Save settings to make it live for customers.</div><div class="thpick">'+THEMES.map(function(t){return'<label><input type="radio" name="thm" value="'+t[0]+'"'+((c.theme||"madgicx")===t[0]?" checked":"")+'><span class="sw2">'+t[2].map(function(x){return'<i style="background:'+x+'"></i>'}).join("")+'</span><b>'+t[1]+'</b></label>'}).join("")+'</div></div><div class="card"><h4>Contact</h4><label for="sWa">WhatsApp number</label><input id="sWa" inputmode="tel" placeholder="91XXXXXXXXXX" value="'+esc(c.wa)+'"><label for="sIg">Instagram username</label><input id="sIg" placeholder="printaura" value="'+esc(c.ig)+'"></div>'+
 '<div class="card"><h4>Payment</h4><label for="sUpi">UPI ID</label><input id="sUpi" placeholder="yourname@okaxis" value="'+esc(c.upi)+'"><label for="sUpiN">Name shown in UPI apps</label><input id="sUpiN" value="'+esc(c.upi_name)+'"><label class="chk"><input type="checkbox" id="sCod"'+(c.cod?" checked":"")+'> Allow cash on delivery</label>'+
 '<div class="row"><div><label for="sAdv">Advance % (0 = off)</label><input id="sAdv" inputmode="decimal" value="'+esc(c.advance_pct||0)+'"></div><div><label for="sAdvA">For orders above ₹</label><input id="sAdvA" inputmode="decimal" value="'+esc(c.advance_above||0)+'"></div></div></div>'+
 '<div class="card"><h4>Delivery areas</h4><div class="mut">Add pincodes you deliver to, each with its own charge. Use * for a range: 1100* means all pincodes starting with 1100. Leave empty to deliver everywhere at the normal charge.</div><div id="sZones"></div><button class="btn sm ghost auto" data-a="addZone" style="margin-top:8px">+ Add area</button>'+
 '<div class="row"><div><label for="sFee">Normal delivery charge ₹</label><input id="sFee" inputmode="decimal" value="'+esc(c.fee||0)+'"></div><div><label for="sFree">Free above ₹ (0 = never)</label><input id="sFree" inputmode="decimal" value="'+esc(c.free_above||0)+'"></div></div><label for="sGift">Gift wrap charge ₹ (0 = free)</label><input id="sGift" inputmode="decimal" value="'+esc(c.gift_fee||0)+'"></div>'+
 '<div class="card"><h4>Self pickup and timings</h4><label class="chk"><input type="checkbox" id="sPick"'+(c.pickup?" checked":"")+'> Allow free self pickup</label><label for="sPickA">Pickup address</label><input id="sPickA" placeholder="e.g. Najafgarh, near ..." value="'+esc(c.pickup_addr)+'"><label for="sMap">Google Maps link</label><input id="sMap" placeholder="https://maps.app.goo.gl/..." value="'+esc(c.maps_link)+'">'+
 '<div class="row" style="margin-top:0"><div><label for="sOpen">Opens</label><input id="sOpen" type="time" value="'+esc(c.open_time||"10:00")+'"></div><div><label for="sClose">Closes</label><input id="sClose" type="time" value="'+esc(c.close_time||"20:00")+'"></div></div><label for="sDay">Closed on</label><select id="sDay"><option value="-1">Open all days</option>'+days.map(function(d,i){return'<option value="'+i+'"'+(+c.closed_day===i?" selected":"")+'>'+d+'</option>'}).join("")+'</select></div>'+
 '<div class="card"><h4>Combo offer</h4><label class="chk"><input type="checkbox" id="sCombo"'+(c.combo_on?" checked":"")+'> Show "pick any" combo in the shop</label><div class="row" style="margin-top:0"><div><label for="sCbN">How many items</label><select id="sCbN">'+[2,3,4,5,6].map(function(n){return'<option'+(+c.combo_count===n?" selected":"")+'>'+n+'</option>'}).join("")+'</select></div><div><label for="sCbP">Combo price ₹</label><input id="sCbP" inputmode="decimal" value="'+esc(c.combo_price||"")+'"></div></div><label for="sCbT">Combo title (optional)</label><input id="sCbT" placeholder="Any 3 for ₹499" value="'+esc(c.combo_title)+'"><div class="mut" style="margin-top:6px">Tick "Can be picked in a combo" on the products you want in it.</div></div>'+
 '<div class="card"><h4>Referral</h4><div class="mut">After ordering, every customer gets a code like REF0525B4 to share. A new customer using it gets a discount, and the person who shared it gets a reward code to send on WhatsApp.</div><div class="row"><div><label for="sRef">New friend gets % off (0 = off)</label><input id="sRef" inputmode="decimal" value="'+esc(c.ref_pct||0)+'"></div><div><label for="sRefR">Sharer gets % off next order</label><input id="sRefR" inputmode="decimal" value="'+esc(c.ref_reward_pct||0)+'"></div></div></div>'+
 '<div class="card"><h4>Offer banner</h4><div class="mut">Shows on top of the shop. Leave empty to hide.</div><label for="sOff">Offer text</label><input id="sOff" maxlength="80" placeholder="New Year sale: 10% off with code NEW10" value="'+esc(c.offer_text)+'"><label for="sOffE">Ends on (optional, shows a countdown)</label><input id="sOffE" type="datetime-local" value="'+toLocalInput(c.offer_ends)+'"></div>'+
 '<div class="card"><h4>Home banner</h4><label for="sHT">Title</label><input id="sHT" placeholder="Gifts with your name on them" value="'+esc(c.hero_title)+'"><label for="sHS">Line below</label><input id="sHS" value="'+esc(c.hero_sub)+'"><label>Banner photo</label><div class="thumbs big" id="hPh">'+(hs?'<div class="th"><img src="'+esc(hs)+'" alt=""><button data-a="hRm" aria-label="Remove photo">×</button></div>':'')+'</div><div class="row"><button class="btn sm ghost" data-a="pick" data-t="hGal">Choose photo</button></div><input type="file" id="hGal" accept="image/*" class="hide"></div>'+
 '<button class="btn" data-a="saveSet">Save settings</button>'+
 '<div class="card" style="margin-top:14px"><h4>Staff</h4><div class="mut">Give helpers their own PIN. They can manage orders and products but not settings. Every change is saved in Activity with their name.</div>'+(A.staff||[]).map(function(s){return'<div class="vrow"><span style="flex:1"><b>'+esc(s.name)+'</b>'+(s.active?'':' <span class="mut">(off)</span>')+'</span><button class="btn sm ghost auto" data-a="stToggle" data-id="'+esc(s.id)+'">'+(s.active?"Turn off":"Turn on")+'</button><button class="x" data-a="stDel" data-id="'+esc(s.id)+'" aria-label="Remove '+esc(s.name)+'">×</button></div>'}).join("")+'<div class="row"><div><label for="stName">Name</label><input id="stName" placeholder="e.g. Bhabhi ji"></div><div><label for="stPin">PIN (6 to 8 digits)</label><input id="stPin" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></div></div><div style="margin-top:12px"><button class="btn ghost" data-a="stAdd">Add staff</button></div></div>'+
 '<div class="card"><h4>Backup</h4><div class="mut">Download as files that open in Excel or Google Sheets.</div><div class="row"><button class="btn sm ghost" data-a="csvOrders">Orders</button><button class="btn sm ghost" data-a="csvProducts">Products</button><button class="btn sm ghost" data-a="csvCustomers">Customers</button></div></div>'+
 '<div class="card"><h4>Change owner PIN</h4><input id="sPin" type="password" inputmode="numeric" maxlength="8" placeholder="New PIN (6 to 8 digits)" autocomplete="off"><div style="margin-top:12px"><button class="btn ghost" data-a="savePin">Update PIN</button></div></div>'+
 '<div class="card"><h4>Install the app</h4><div class="mut">On Android: browser menu → "Add to Home screen". On iPhone: Share → "Add to Home Screen". You get a PrintAura icon.</div></div>'+
 '<button class="btn ghost" data-a="logout">Log out</button>'}
function syncZones(){if(!$("sZones"))return;ZN=[].map.call(document.querySelectorAll("#sZones .zrow"),function(r){return{name:r.querySelector(".zn").value.trim(),pins:r.querySelector(".zp").value.trim(),fee:r.querySelector(".zf").value.trim()}})}
function drawZones(){var b=$("sZones");if(!b)return;b.innerHTML=ZN.map(function(z,i){return'<div class="zrow"><input class="zn" value="'+esc(z.name)+'" placeholder="Area, e.g. Najafgarh" aria-label="Area name"><input class="zp" value="'+esc(z.pins)+'" placeholder="110043, 110071" aria-label="Pincodes"><div class="vrow" style="margin-top:0"><input class="zf" inputmode="decimal" value="'+esc(z.fee)+'" placeholder="Charge ₹" aria-label="Delivery charge"><button class="x" data-a="rmZone" data-i="'+i+'" aria-label="Remove area">×</button></div></div>'}).join("")}



function fit(t,max){t=t||"Your name";var s=Math.min(max,Math.floor(max*9/Math.max(6,t.length)));return Math.max(14,s)}
function fontOf(n){return FONTS.filter(function(f){return f[0]===n})[0]||FONTS[0]}
function previewSVG(kind,text,color,font){
 var col=(COLORS.filter(function(c){return c[0]===color})[0]||COLORS[0])[1],ink=DARK[color]?"#ffffff":"#26215c",t=esc(text||L("Your name")),f=fontOf(font),ff='font-family="'+esc(f[1])+'" font-weight="'+f[2]+'"';
 if(kind==="keychain")return'<svg viewBox="0 0 300 150" role="img" aria-label="Keychain preview"><rect x="20" y="25" width="260" height="100" rx="26" fill="'+col+'" stroke="#c9c5d8" stroke-width="2"/><circle cx="52" cy="75" r="10" fill="#f5f3fa" stroke="#c9c5d8" stroke-width="2"/><text x="166" y="86" text-anchor="middle" '+ff+' font-size="'+fit(text,34)+'" fill="'+ink+'">'+t+'</text></svg>';
 if(kind==="cover")return'<svg viewBox="0 0 300 300" role="img" aria-label="Phone cover preview"><rect x="85" y="10" width="130" height="280" rx="26" fill="'+col+'" stroke="#c9c5d8" stroke-width="2"/><rect x="100" y="24" width="52" height="58" rx="14" fill="none" stroke="'+ink+'" stroke-opacity=".35" stroke-width="3"/><text x="150" y="210" text-anchor="middle" '+ff+' font-size="'+fit(text,26)+'" fill="'+ink+'" transform="rotate(-90 150 200)">'+t+'</text></svg>';
 if(kind==="plate")return'<svg viewBox="0 0 300 160" role="img" aria-label="Nameplate preview"><polygon points="40,120 260,120 280,150 20,150" fill="#d1cde0"/><rect x="30" y="30" width="240" height="92" rx="10" fill="'+col+'" stroke="#c9c5d8" stroke-width="2"/><text x="150" y="88" text-anchor="middle" '+ff+' font-size="'+fit(text,32)+'" fill="'+ink+'">'+t+'</text></svg>';
 if(kind==="sign")return'<svg viewBox="0 0 300 130" role="img" aria-label="Wall sign preview"><rect x="8" y="20" width="284" height="90" rx="8" fill="'+col+'" stroke="#c9c5d8" stroke-width="2"/><circle cx="24" cy="36" r="4" fill="#bdb8cc"/><circle cx="276" cy="36" r="4" fill="#bdb8cc"/><text x="150" y="78" text-anchor="middle" '+ff+' font-size="'+fit(text,34)+'" fill="'+ink+'">'+t+'</text></svg>';
 return""}
function drawPreview(){var b=$("pv");if(!b||!cur)return;b.innerHTML=previewSVG(cur.p.preview,($("fText")||{}).value,cur.color,cur.font)}

function gallery(imgs,icon){
 var srcs=(imgs||[]).map(imgSrc).filter(Boolean);
 if(!srcs.length)return'<div class="ph">'+esc(icon||"🎁")+'</div>';
 var h='<div class="gal"><div class="gtrack" id="gtrack">'+srcs.map(function(s,i){return'<img src="'+esc(s)+'" alt="'+L("Photo")+' '+(i+1)+'" data-a="zoom" data-i="'+i+'">'}).join("")+'</div><span class="zhint">'+L("Tap to zoom")+'</span>';
 if(srcs.length>1)h+='<button class="gnav l" data-a="gal" data-d="-1" aria-label="Previous photo">‹</button><button class="gnav r" data-a="gal" data-d="1" aria-label="Next photo">›</button><div class="dots" id="gdots">'+srcs.map(function(_,i){return'<i class="'+(i?"":"on")+'"></i>'}).join("")+'</div>';
 return h+'</div>'}

function variantPrice(p,size){var vs=p.variants||[];for(var i=0;i<vs.length;i++)if(vs[i].name===size)return num(vs[i].price);return num(p.price)}
function tierPct(tiers,qn){var b=0;(tiers||[]).forEach(function(t){if(qn>=+t.min&&+t.pct>b)b=+t.pct});return Math.min(b,90)}
function lineTotal(price,qn,tiers){var pr=num(price);if(pr===null)return null;return Math.round(pr*qn*(1-tierPct(tiers,qn)/100))}
function drawLine(){var e=$("pLine");if(!e||!cur)return;var pr=variantPrice(cur.p,cur.size);if(pr===null){e.innerHTML='<div class="pr req">'+L("Price on request")+'</div>';return}
 var t=lineTotal(pr,cur.qty,cur.p.tiers),pc=tierPct(cur.p.tiers,cur.qty),op=num(cur.p.old_price);
 e.innerHTML='<div class="pr">'+money(t)+(cur.qty===1&&op&&op>pr&&!(cur.p.variants||[]).length?'<s>'+money(op)+'</s>':'')+'</div>'+(cur.qty>1?'<div class="mut">'+cur.qty+' × '+money(pr)+(pc?' · '+L("bulk discount")+' '+pc+'%':'')+'</div>':'')}
function openProduct(id){
 var p=PRODUCTS.filter(function(x){return x.id===id})[0];if(!p)return;
 var vs=p.variants||[],oos=p.in_stock===false;
 cur={p:p,color:"White",qty:1,photos:[],size:vs.length?vs[0].name:"",font:"Modern"};
 try{history.replaceState(null,"","#p="+encodeURIComponent(p.id))}catch(e){}
 var h='<div class="top"><h2>'+esc(p.name)+'</h2><div style="display:flex;gap:8px"><button class="x" data-a="share" aria-label="'+L("Share")+'"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg></button><button class="x" data-a="close" aria-label="Close">×</button></div></div>'+gallery(p.images,p.icon);
 h+=(oos?'<span class="badge s-Cancelled" style="margin-bottom:6px">'+L("Out of stock")+'</span> ':'')+(p.tag&&!oos?'<span class="badge s-Printing" style="margin-bottom:6px">'+esc(L(p.tag))+'</span>':'')+'<div class="mut" style="font-size:14px">'+esc(p.descr)+'</div>';
 h+='<div id="pLine" style="margin-top:6px"></div>';
 if(p.ready_days)h+='<div class="rd" style="margin-top:4px">'+L("Ready in")+' '+esc(p.ready_days)+'</div>';
 if((p.tiers||[]).length)h+='<div class="tiers">'+p.tiers.slice().sort(function(a,b){return a.min-b.min}).map(function(t){return'<span>'+Lf("{n}+ pcs: {p}% off",{n:t.min,p:t.pct})+'</span>'}).join("")+'</div>';
 if(oos){h+='<div class="note">'+L("This item is out of stock right now. Message us on WhatsApp to know when it is back.")+'</div>';openSheet(h);drawLine();return}
 if(vs.length)h+='<label>'+L(p.var_label||"Option")+'</label><div class="chips wrap" id="sz">'+vs.map(function(v,i){var pr=num(v.price);return'<button class="chip'+(i?"":" on")+'" data-a="size" data-s="'+esc(v.name)+'">'+esc(v.name)+(pr!==null?' · '+money(pr):'')+'</button>'}).join("")+'</div>';
 if(p.need_model)h+='<label for="fModel">'+L("Phone model")+' *</label><input id="fModel" placeholder="'+L("e.g. iPhone 17 Pro, Redmi Note 13")+'">';
 h+='<label for="fText">'+esc(p.text_label&&p.text_label!=="Text to print"?p.text_label:L("Text to print"))+' *</label><input id="fText" maxlength="40" placeholder="'+L("Type here")+'">';
 h+='<label>'+L("Font style")+'</label><div class="fonts" id="fonts">'+FONTS.map(function(f,i){return'<button class="'+(i?"":"on")+'" data-a="font" data-f="'+f[0]+'" style="font-family:'+esc(f[1])+';font-weight:'+f[2]+'">'+L(f[0])+'</button>'}).join("")+'</div>';
 h+='<label>'+L("Colour")+'</label><div class="sw" id="sw">';
 COLORS.forEach(function(c){h+='<button style="background:'+c[1]+'" data-a="color" data-c="'+c[0]+'" class="'+(c[0]==="White"?"on":"")+'" aria-label="'+c[0]+'" aria-pressed="'+(c[0]==="White")+'"></button>'});
 h+='</div><div class="mut" id="cname" style="margin-top:6px">'+L("Colour")+': '+L("White")+'</div>';
 if(p.preview&&p.preview!=="none")h+='<div class="prev"><div id="pv"></div><div class="mut">'+L("Preview only. The final print may look slightly different.")+'</div></div>';
 h+='<label>'+L("Quantity")+'</label><div class="qty"><button data-a="q-" aria-label="Less">−</button><span id="qv">1</span><button data-a="q+" aria-label="More">+</button></div>';
 h+='<label>'+L("Your photo (optional)")+'</label><div class="mut">'+Lf("For photo lamps, frames or your own design. Up to {n} photos per order.",{n:MAXC})+'</div><div class="thumbs" id="cPh"></div><div class="row"><button class="btn sm ghost" data-a="pick" data-t="cCam">'+L("Take photo")+'</button><button class="btn sm ghost" data-a="pick" data-t="cGal">'+L("From gallery")+'</button></div><input type="file" id="cCam" accept="image/*" capture="environment" class="hide"><input type="file" id="cGal" accept="image/*" multiple class="hide">';
 h+='<label for="fNote">'+L("Anything else? (size, design, deadline)")+'</label><textarea id="fNote" rows="2" placeholder="'+L("Optional")+'"></textarea>';
 h+='<div style="margin-top:18px"><button class="btn" data-a="add">'+L("Add to order")+'</button></div>';
 openSheet(h);drawPreview();drawLine();
 var tr=$("gtrack");if(tr)tr.addEventListener("scroll",function(){var i=Math.round(tr.scrollLeft/tr.clientWidth);[].forEach.call(document.querySelectorAll("#gdots i"),function(d,k){d.classList.toggle("on",k===i)})},{passive:true})}

function subtotal(){var s=0;for(var i=0;i<cart.length;i++){var t=lineTotal(cart[i].price,cart[i].qty,cart[i].tiers);if(t===null)return null;s+=t}return s}




function lineText(i,n){var t=n+") "+i.name+" x"+i.qty;if(i.size)t+="\n   Option: "+i.size;if(i.model)t+="\n   Phone model: "+i.model;if(i.text)t+="\n   Text: "+i.text+" ("+(i.font||"Modern")+" font)";t+="\n   Colour: "+i.color;if(i.note)t+="\n   Note: "+i.note;if(i.photoCount)t+="\n   Photos: "+i.photoCount+" (sent in the app)";return t}

function orderText(o){var t="*PrintAura order "+o.ref+"*\nName: "+o.customer+"\nPhone: "+o.phone+"\n";
 if(o.delivery==="pickup")t+="Self pickup\n";else if(o.address||o.city)t+="Address: "+[o.address,o.city,o.pincode].filter(Boolean).join(", ")+"\n";
 t+="Payment: "+o.pay+"\n";if(o.gift)t+="Gift wrap: yes"+(o.gift_msg?" (card: "+o.gift_msg+")":"")+"\n";
 t+="\n"+o.items.map(function(i,k){return lineText(i,k+1)}).join("\n\n");if(o.total!=null)t+="\n\nTotal: "+money(o.total);if(o.notes)t+="\n\nNote: "+o.notes;return t}



function trackSheet(){openSheet('<div class="top"><h2>'+L("Track my order")+'</h2><button class="x" data-a="close" aria-label="Close">×</button></div><label for="tRef">'+L("Order number")+'</label><input id="tRef" maxlength="6" placeholder="0525B4" style="text-transform:uppercase"><label for="tPh">'+L("Phone number used for the order")+'</label><input id="tPh" inputmode="tel"><div style="margin-top:14px"><button class="btn" data-a="doTrack">'+L("Check status")+'</button></div><div id="tOut" aria-live="polite"></div>')}

function doTrack(){var r=$("tRef").value.trim(),p=$("tPh").value.trim();wait(true,L("Checking…"));
 rpc("pa_track",{p_ref:r,p_phone:p}).then(function(x){wait(false);var steps=["New","Printing","Ready","Delivered"],i=steps.indexOf(x.status),lab={New:"Order received",Printing:"Printing",Ready:"Ready for delivery",Delivered:"Delivered",Cancelled:"Cancelled"};
  $("tOut").innerHTML='<div class="card" style="margin-top:14px"><div style="display:flex;justify-content:space-between"><h4>'+L("Order")+' '+esc(r.toUpperCase())+'</h4><span class="badge s-'+esc(x.status)+'">'+esc(L(x.status==="New"?"Received":x.status))+'</span></div><div class="mut">'+L("Placed")+' '+dateStr(x.ts)+'</div><div class="mut" style="margin-top:6px">'+(x.items||[]).map(function(it){return esc(it.name)+" × "+esc(it.qty)}).join(", ")+'</div>'+
  (x.status==="Cancelled"?'':'<ol class="steps">'+steps.map(function(s,k){return'<li class="'+(k<i?"done":k===i?"now":"")+'"><i>'+(k<=i?"✓":"")+'</i>'+L(lab[s])+'</li>'}).join("")+'</ol>')+
  (x.total!=null?'<div class="mut" style="margin-top:6px">'+L("Total")+' '+money(x.total)+' · '+(x.paid?L("Paid"):L("Payment pending"))+'</div>':'')+'</div>'}).catch(function(e){wait(false);$("tOut").innerHTML='<div class="err" style="margin-top:10px">'+esc(errMsg(e.message))+'</div>'})}


function pkey(p){var d=String(p||"").replace(/\D/g,"");return d.slice(-10)}
function customers(){var m={};A.orders.forEach(function(o){var k=pkey(o.phone);if(k.length<10)return;var c=m[k]||(m[k]={key:k,name:o.customer,phone:o.phone,count:0,spent:0,last:o.ts,first:o.ts});if(o.status!=="Cancelled"){c.count++;var t=oTotal(o);if(t!=null)c.spent+=t}if(new Date(o.ts)>new Date(c.last)){c.last=o.ts;c.name=o.customer}if(new Date(o.ts)<new Date(c.first))c.first=o.ts});return m}


function customersTab(){
 var list=Object.keys(customers()).map(function(k){return customers()[k]}).sort(function(a,b){return b.count-a.count||b.spent-a.spent});
 if(!list.length)return'<div class="card mut">Customers show up here after their first order.</div>';
 var rep=list.filter(function(c){return c.count>1}).length;
 var h='<div class="kpi"><div><b>'+list.length+'</b><span>customers</span></div><div><b>'+rep+'</b><span>came back again</span></div></div>';
 list.forEach(function(c){h+='<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h4>'+esc(c.name)+'</h4>'+(c.count>1?'<span class="badge paid">Repeat</span>':'')+'</div><div class="mut">'+esc(c.phone)+' · '+c.count+' order'+(c.count===1?"":"s")+' · '+money(c.spent)+' spent</div><div class="mut">Last order '+dateStr(c.last)+'</div><div class="row"><a class="btn sm wa" href="https://wa.me/'+phoneDigits(c.phone)+'?text='+encodeURIComponent("Namaste "+c.name+", PrintAura se. ")+'" target="_blank" rel="noopener">WhatsApp</a></div></div>'});
 return h}
function billSheet(id){var o=A.orders.filter(function(x){return x.id===id})[0];if(!o)return;var t=oTotal(o);
 var rows=(o.items||[]).map(function(i){var lt=i.line!=null?+i.line:lineTotal(i.price,+i.qty||1,[]);return'<tr><td>'+esc(i.name)+(i.size?' ('+esc(i.size)+')':'')+'<br><span class="mut">'+esc(i.text||"")+' · '+esc(i.color)+'</span></td><td>'+esc(i.qty)+'</td><td>'+(lt!=null&&!isNaN(lt)?money(lt):"—")+'</td></tr>'}).join("");
 var h='<div class="top noprint"><h2>Bill</h2><button class="x" data-a="close" aria-label="Close">×</button></div><div class="bill"><div class="bh"><div><div class="wm">Print<span>Aura</span></div><div class="mut">Personalised 3D printing · Delhi NCR'+(CFG.wa?'<br>WhatsApp '+esc(CFG.wa):'')+'</div></div><div style="text-align:right"><b>Bill #'+esc(ref(o.id))+'</b><div class="mut">'+new Date(o.ts).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})+'</div></div></div>'+
 '<div class="mut" style="margin:12px 0">Bill to: <b style="color:var(--ink)">'+esc(o.customer)+'</b> · '+esc(o.phone)+(o.delivery==="pickup"?'<br>Self pickup':(o.address||o.city?'<br>'+esc([o.address,o.city,o.pincode].filter(Boolean).join(", ")):''))+'</div>'+
 '<table><thead><tr><th>Item</th><th>Qty</th><th>Amount</th></tr></thead><tbody>'+rows+'</tbody></table><div class="sum">'+(o.subtotal!=null?'<div><span>Items</span><span>'+money(o.subtotal)+'</span></div>':'')+(+o.discount?'<div><span>Coupon '+esc(o.coupon)+'</span><span>−'+money(o.discount)+'</span></div>':'')+(o.subtotal!=null?'<div><span>'+(o.delivery==="pickup"?"Pickup":"Delivery")+'</span><span>'+(+o.fee?money(o.fee):"Free")+'</span></div>':'')+(+o.gift_fee?'<div><span>Gift wrap</span><span>'+money(o.gift_fee)+'</span></div>':'')+(o.final_price!=null&&o.total!=null&&+o.final_price!==+o.total?'<div><span>Adjusted</span><span>'+money(o.final_price-o.total)+'</span></div>':'')+'<div class="big"><span>Total</span><span>'+(t!=null?money(t):"To be confirmed")+'</span></div><div><span>Payment</span><span>'+(o.paid?"Paid":"Due")+(o.pay?" · "+esc(o.pay):"")+'</span></div></div>'+(!o.paid&&CFG.upi?'<div class="mut" style="margin-top:8px">Pay by UPI: '+esc(CFG.upi)+'</div>':'')+'<div class="mut" style="margin-top:14px;text-align:center">Thank you for choosing PrintAura</div></div>'+
 '<div class="row noprint"><button class="btn" data-a="print">Print / Save PDF</button>'+(o.phone?'<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/'+phoneDigits(o.phone)+'?text='+encodeURIComponent(billText(o))+'">Send on WhatsApp</a>':'')+'</div>';
 openSheet(h)}
function billText(o){var t=oTotal(o);return"*PrintAura bill #"+ref(o.id)+"*\n"+o.customer+"\n\n"+(o.items||[]).map(function(i){return"• "+i.name+(i.size?" ("+i.size+")":"")+" x"+i.qty+(i.line!=null?" — "+money(i.line):"")}).join("\n")+(+o.discount?"\nCoupon: −"+money(o.discount):"")+(o.subtotal!=null?"\n"+(o.delivery==="pickup"?"Pickup":"Delivery")+": "+(+o.fee?money(o.fee):"Free"):"")+(+o.gift_fee?"\nGift wrap: "+money(o.gift_fee):"")+"\n\n*Total: "+(t!=null?money(t):"to be confirmed")+"*\n"+(o.paid?"Paid. Thank you!":(CFG.upi?"Pay by UPI: "+CFG.upi:"Payment due"))}



function syncRows(){if(!$("eVar"))return;ED.variants=[].map.call(document.querySelectorAll("#eVar .vrow"),function(r){return{name:r.querySelector(".a").value.trim(),price:r.querySelector(".b").value.trim()}});ED.tiers=[].map.call(document.querySelectorAll("#eTier .vrow"),function(r){return{min:r.querySelector(".a").value.trim(),pct:r.querySelector(".b").value.trim()}})}
function drawRows(){
 $("eVar").innerHTML=ED.variants.map(function(v,i){return'<div class="vrow"><input class="a" value="'+esc(v.name)+'" placeholder="Small / 10 cm" aria-label="Size name"><input class="b" inputmode="decimal" value="'+esc(v.price)+'" placeholder="₹ price" aria-label="Size price"><button class="x" data-a="rmVar" data-i="'+i+'" aria-label="Remove size">×</button></div>'}).join("");
 $("eTier").innerHTML=ED.tiers.map(function(v,i){return'<div class="vrow"><input class="a" inputmode="numeric" value="'+esc(v.min)+'" placeholder="Min pcs, e.g. 10" aria-label="Minimum pieces"><input class="b" inputmode="decimal" value="'+esc(v.pct)+'" placeholder="% off" aria-label="Percent off"><button class="x" data-a="rmTier" data-i="'+i+'" aria-label="Remove bulk price">×</button></div>'}).join("")}

function toLocalInput(d){if(!d)return"";var x=new Date(d);x=new Date(x.getTime()-x.getTimezoneOffset()*60000);return x.toISOString().slice(0,16)}

function csv(rows){return rows.map(function(r){return r.map(function(c){c=c==null?"":String(c);return/[",\n\r]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c}).join(",")}).join("\r\n")}
function download(name,rows){var b=new Blob(["\ufeff"+csv(rows)],{type:"text/csv;charset=utf-8"}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove()},1000);toast("Downloaded "+name)}

function clone(x){return JSON.parse(JSON.stringify(x))}
function ref(id){return String(id||"").slice(0,6).toUpperCase()}
function phoneDigits(p){var d=String(p||"").replace(/\D/g,"");if(d.length===10)d="91"+d;return d}
function dateStr(t){return new Date(t).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}

/* owner's device-only tools */
var T=lsGet(KEY)||{};
if(!T.maint)T.maint=[{id:"m1",name:"Y-axis rail lubrication",every:30,last:""},{id:"m2",name:"Nozzle and hotend check",every:60,last:""},{id:"m3",name:"Build plate clean (IPA)",every:7,last:""}];
if(!T.calc)T.calc={kg:"",kwh:"",watt:"",labour:"",margin:""};
function saveT(){lsSet(KEY,T)}

/* ---------- language ---------- */
var LANG=lsGet("pa_lang")==="hi"?"hi":"en";
var HI={"10-digit mobile number":"10 अंकों का मोबाइल नंबर","Add to order":"ऑर्डर में जोड़ें","Admin":"एडमिन","All":"सभी","Anything else? (size, design, deadline)":"कुछ और? (साइज़, डिज़ाइन, कब तक चाहिए)","Apply":"लगाएँ","Back to the shop":"शॉप पर वापस","Cash on delivery":"कैश ऑन डिलीवरी","Check status":"स्टेटस देखें","Checking…":"देख रहे हैं…","City":"शहर","Colour":"रंग","Copy order text":"ऑर्डर कॉपी करें","Could not load the shop. Check your internet.":"शॉप नहीं खुली। इंटरनेट चेक करें।","Coupon":"कूपन","Coupon code":"कूपन कोड","Decide later":"बाद में तय करें","Delivery":"डिलीवरी","Delivery address":"डिलीवरी का पता","Ends in":"खत्म होने में","Every piece is printed to order.":"हर पीस ऑर्डर पर प्रिंट होता है।","Explore the collection":"कलेक्शन देखें","Featured":"खास","Font style":"फ़ॉन्ट स्टाइल","For photo lamps, frames or your own design. Up to {n} photos per order.":"फ़ोटो लैंप, फ़्रेम या अपने डिज़ाइन के लिए। एक ऑर्डर में {n} फ़ोटो तक।","Free":"फ्री","Free delivery on orders above {n}":"{n} से ऊपर के ऑर्डर पर फ्री डिलीवरी","Free pickup":"फ्री पिकअप","From":"शुरू","From gallery":"गैलरी से","Gift wrap":"गिफ़्ट रैप","Gift wrap this order":"इस ऑर्डर को गिफ़्ट रैप करें","Gifts with your name on them":"आपके नाम वाले तोहफ़े","Happy customers":"खुश ग्राहक","Home delivery":"घर पर डिलीवरी","House, street, area":"मकान, गली, इलाका","How do you want it?":"कैसे चाहिए?","Items":"सामान","Keychains, phone covers, nameplates and décor, printed to order with your text and colours.":"कीचेन, फ़ोन कवर, नेमप्लेट और सजावट, आपके नाम और रंग के साथ ऑर्डर पर प्रिंट।","Loading the collection…":"कलेक्शन लोड हो रहा है…","Made to order":"ऑर्डर पर बनता है","Message for the card":"कार्ड पर संदेश","Newest":"नए","No products match":"कोई प्रोडक्ट नहीं मिला","Note":"नोट","Nothing in this category yet.":"इस कैटेगरी में अभी कुछ नहीं है।","Open Instagram DM":"इंस्टाग्राम DM खोलें","Open WhatsApp and send":"WhatsApp खोलकर भेजें","Optional":"ज़रूरी नहीं","Order":"ऑर्डर","Order notes":"ऑर्डर के बारे में","Order number":"ऑर्डर नंबर","Order received":"ऑर्डर मिल गया","Out of stock":"स्टॉक में नहीं","Owner login":"मालिक लॉगिन","Paid":"पेमेंट हो गई","Pay by UPI":"UPI से पेमेंट","Pay with UPI app":"UPI ऐप से पेमेंट करें","Pay {n} by UPI":"UPI से {n} पेमेंट करें","Payment":"पेमेंट","Payment pending":"पेमेंट बाकी","Personalised 3D printing · Delhi NCR":"पर्सनलाइज़्ड 3D प्रिंटिंग · दिल्ली NCR","Phone model":"फ़ोन मॉडल","Phone number":"फ़ोन नंबर","Phone number used for the order":"ऑर्डर में दिया फ़ोन नंबर","Photo":"फ़ोटो","Photos":"फ़ोटो","Pickup":"पिकअप","Pickup from":"यहाँ से लें","Pincode":"पिनकोड","Place order":"ऑर्डर करें","Place order and chat on WhatsApp":"ऑर्डर करें और WhatsApp पर बात करें","Place order and message on Instagram":"ऑर्डर करें और इंस्टाग्राम पर मैसेज करें","Placed":"ऑर्डर किया","Placing your order…":"ऑर्डर हो रहा है…","Please enter a 10-digit phone number":"कृपया 10 अंकों का फ़ोन नंबर डालें","Please enter your name":"कृपया अपना नाम डालें","Preview only. The final print may look slightly different.":"यह सिर्फ़ झलक है। असली प्रिंट थोड़ा अलग दिख सकता है।","Price on request":"कीमत पूछें","Price: high to low":"कीमत: ज़्यादा से कम","Price: low to high":"कीमत: कम से ज़्यादा","Quantity":"मात्रा","Ready in":"तैयार होगा","Review":"देखें","Save it to track your order. We will contact you to confirm the design and price.":"ऑर्डर ट्रैक करने के लिए इसे सेव करें। डिज़ाइन और कीमत पक्की करने के लिए हम आपसे संपर्क करेंगे।","Save it to track your order. We will contact you to confirm the design.":"ऑर्डर ट्रैक करने के लिए इसे सेव करें। डिज़ाइन पक्का करने के लिए हम आपसे संपर्क करेंगे।","Scan with any UPI app, or tap below on your phone.":"किसी भी UPI ऐप से स्कैन करें, या फ़ोन पर नीचे दबाएँ।","Search products":"प्रोडक्ट खोजें","Self pickup (free)":"खुद लें (फ्री)","Sending your photos…":"आपकी फ़ोटो भेज रहे हैं…","Share":"शेयर","Size":"साइज़","Some items are priced after we review your design. We will confirm the final price with you.":"कुछ चीज़ों की कीमत डिज़ाइन देखकर तय होती है। हम आपको फ़ाइनल कीमत बताएँगे।","Sorry, {n} is out of stock right now":"माफ़ करें, {n} अभी स्टॉक में नहीं है","Sort":"क्रम","Take photo":"फ़ोटो खींचें","Tap to zoom":"बड़ा देखने के लिए दबाएँ","Text":"नाम/टेक्स्ट","Text to print":"प्रिंट होने वाला नाम/टेक्स्ट","Thank you, {n}. Your order number is":"धन्यवाद, {n}। आपका ऑर्डर नंबर है","The collection":"कलेक्शन","This item is out of stock right now. Message us on WhatsApp to know when it is back.":"यह अभी स्टॉक में नहीं है। वापस कब आएगा, जानने के लिए WhatsApp करें।","Total":"कुल","Track my order":"मेरा ऑर्डर ट्रैक करें","Try again":"फिर कोशिश करें","Type here":"यहाँ लिखें","We will message you when it is ready.":"तैयार होने पर हम आपको मैसेज करेंगे।","We will send you the UPI payment details once the price is confirmed.":"कीमत पक्की होने पर हम UPI पेमेंट की जानकारी भेजेंगे।","White":"सफ़ेद","Your name":"आपका नाम","Your order":"आपका ऑर्डर","Your order and photos reach us directly. We will call or message you to confirm.":"आपका ऑर्डर और फ़ोटो सीधे हम तक पहुँचते हैं। पक्का करने के लिए हम कॉल या मैसेज करेंगे।","Your photo (optional)":"आपकी फ़ोटो (ज़रूरी नहीं)","Your text":"आपका नाम","bulk discount":"थोक छूट","e.g. Happy birthday Riya!":"जैसे: जन्मदिन मुबारक रिया!","e.g. Najafgarh":"जैसे: नजफ़गढ़","e.g. iPhone 17 Pro, Redmi Note 13":"जैसे: iPhone 17 Pro, Redmi Note 13","in Delhi":"दिल्ली में","or cash on delivery":"या कैश ऑन डिलीवरी","your colours":"आपके रंग","{n}+ pcs: {p}% off":"{n}+ पीस: {p}% छूट",
"Modern":"मॉडर्न","Classic":"क्लासिक","Script":"स्क्रिप्ट","Tall":"लंबा","Fun":"मज़ेदार","Black":"काला","Pink":"गुलाबी","Purple":"बैंगनी","Orange":"नारंगी","Red":"लाल","Blue":"नीला","Green":"हरा","Yellow":"पीला","New":"नया","Bestseller":"सबसे ज़्यादा बिकने वाला","Sale":"सेल","Combo":"कॉम्बो","Received":"मिल गया","Printing":"प्रिंट हो रहा है","Ready":"तैयार","Ready for delivery":"डिलीवरी के लिए तैयार","Delivered":"डिलीवर हो गया","Cancelled":"रद्द","Please enter the phone model":"कृपया फ़ोन मॉडल डालें","Please enter the text to print":"कृपया प्रिंट होने वाला नाम डालें","Added to your order":"ऑर्डर में जुड़ गया","Coupon applied":"कूपन लग गया","Link copied":"लिंक कॉपी हो गया","Copied. Paste it into the chat":"कॉपी हो गया। चैट में पेस्ट करें","That photo could not be added":"यह फ़ोटो नहीं जुड़ पाई","Adding photo…":"फ़ोटो जुड़ रही है…","Checking coupon…":"कूपन देख रहे हैं…","Please wait…":"कृपया रुकें…",
"Too many orders right now. Try again in a few minutes":"अभी बहुत ऑर्डर आ रहे हैं। कुछ मिनट बाद कोशिश करें","Please check your order details":"कृपया ऑर्डर की जानकारी जाँचें","You can send up to 3 photos per order":"एक ऑर्डर में 3 फ़ोटो तक भेज सकते हैं","This coupon code is not valid":"यह कूपन कोड सही नहीं है","Add more items to use this coupon":"यह कूपन लगाने के लिए और सामान जोड़ें","Enter the order number and your phone number":"ऑर्डर नंबर और फ़ोन नंबर डालें","No order found. Check the order number and phone number":"कोई ऑर्डर नहीं मिला। ऑर्डर नंबर और फ़ोन नंबर जाँचें","Something went wrong. Please check your internet and try again":"कुछ गड़बड़ हुई। इंटरनेट चेक करके फिर कोशिश करें","That photo could not be saved":"यह फ़ोटो सेव नहीं हो पाई","Open now": "अभी खुला है", "Closed now": "अभी बंद है", "closed": "बंद", "Open in Google Maps": "Google Maps में खोलें", "Remove from saved": "सेव से हटाएँ", "Save for later": "बाद के लिए सेव करें", "Order again": "फिर से ऑर्डर करें", "Any {n} for {p}": "कोई भी {n} सिर्फ़ {p} में", "Pick any {n} items and pay one price": "कोई भी {n} चीज़ें चुनें, एक ही दाम दें", "Build combo": "कॉम्बो बनाएँ", "Saved": "सेव किए", "Want something different?": "कुछ अलग चाहिए?", "Send your idea or a photo. We will tell you the price.": "अपना आइडिया या फ़ोटो भेजें। हम कीमत बताएँगे।", "Custom order": "कस्टम ऑर्डर", "Tap the heart on a product to save it.": "सेव करने के लिए प्रोडक्ट पर दिल दबाएँ।", "picked": "चुने", "Names or text for each item": "हर चीज़ के लिए नाम/टेक्स्ट", "e.g. Keychain: RIYA, Cover: R♥": "जैसे: कीचेन: RIYA, कवर: R♥", "Add combo to order": "कॉम्बो ऑर्डर में जोड़ें", "Tell us what you want made. Add a photo or sketch if you have one. We will reply with the price before printing.": "बताइए क्या बनवाना है। फ़ोटो या स्केच हो तो जोड़ें। प्रिंट से पहले हम कीमत बताएँगे।", "What do you want?": "क्या चाहिए?", "e.g. A lamp with our wedding photo, 15 cm": "जैसे: शादी की फ़ोटो वाला लैंप, 15 सेमी", "Photos (optional)": "फ़ोटो (ज़रूरी नहीं)", "Budget (optional)": "बजट (ज़रूरी नहीं)", "Needed by": "कब तक चाहिए", "Send request": "रिक्वेस्ट भेजें", "Rate your order": "अपने ऑर्डर को रेटिंग दें", "Thank you for ordering from PrintAura. How was it?": "PrintAura से ऑर्डर करने के लिए धन्यवाद। कैसा लगा?", "Stars": "स्टार", "Your review": "आपका रिव्यू", "Send review": "रिव्यू भेजें", "Advance to pay now ({p}%)": "अभी एडवांस ({p}%)", "We deliver here. Delivery charge {n}": "यहाँ डिलीवरी होती है। चार्ज {n}", "Sorry, we do not deliver to this pincode. You can choose self pickup.": "माफ़ करें, इस पिनकोड पर डिलीवरी नहीं है। आप खुद ले सकते हैं।", "Sorry, we do not deliver to this pincode yet.": "माफ़ करें, इस पिनकोड पर अभी डिलीवरी नहीं है।", "Sorry, we do not deliver to this pincode yet": "माफ़ करें, इस पिनकोड पर अभी डिलीवरी नहीं है", "Coupon or referral code": "कूपन या रेफ़रल कोड", "Please enter your 6-digit pincode": "कृपया 6 अंकों का पिनकोड डालें", "Please pay an advance of {a} now. The remaining {b} is paid on delivery.": "कृपया अभी {a} एडवांस दें। बाकी {b} डिलीवरी पर।", "Get {p}% off your first PrintAura order with my code {c}": "मेरे कोड {c} से PrintAura के पहले ऑर्डर पर {p}% छूट पाएँ", "Share and save: friends get {p}% off": "शेयर करें: दोस्तों को {p}% छूट", "When a friend orders with your code, you get {p}% off your next order.": "दोस्त आपके कोड से ऑर्डर करे तो आपको अगले ऑर्डर पर {p}% छूट।", "Share on WhatsApp": "WhatsApp पर शेयर करें", "Today": "आज", "Removed from saved": "सेव से हटा दिया", "Saved for later": "बाद के लिए सेव हो गया", "These items are not available right now": "ये चीज़ें अभी उपलब्ध नहीं हैं", "You can pick {n} items": "आप {n} चीज़ें चुन सकते हैं", "Please pick {n} items": "कृपया {n} चीज़ें चुनें", "Please tell us what you want": "कृपया बताएँ क्या चाहिए", "Sending…": "भेज रहे हैं…", "Thank you!": "धन्यवाद!", "Your review has been sent. It will show in the shop after a quick check.": "आपका रिव्यू भेज दिया गया। जाँच के बाद शॉप पर दिखेगा।", "Sunday": "रविवार", "Monday": "सोमवार", "Tuesday": "मंगलवार", "Wednesday": "बुधवार", "Thursday": "गुरुवार", "Friday": "शुक्रवार", "Saturday": "शनिवार", "You cannot use your own referral code": "अपना ही रेफ़रल कोड इस्तेमाल नहीं कर सकते", "Referral codes are for first orders only": "रेफ़रल कोड सिर्फ़ पहले ऑर्डर के लिए है", "You can review once your order is delivered": "ऑर्डर डिलीवर होने के बाद रिव्यू दे सकते हैं", "You have already reviewed this order. Thank you!": "आप इस ऑर्डर का रिव्यू दे चुके हैं। धन्यवाद!", "Please write a few words": "कृपया कुछ शब्द लिखें"};
function L(s){return LANG==="hi"&&HI[s]?HI[s]:s}
var THEMES=[["madgicx","Madgicx violet",["#07021E","#6647FF","#31F3AD","#F8F9FB"]],["brutal","Brutal grid",["#f4f1ea","#2f5bff","#ffd400","#111"]],["pop","Brutal pop",["#fff7fb","#7cf7b2","#ff4fd8","#8a5cff"]],["glass","Liquid glass",["#9db0ff","#ffb1cf","#8fe9d6","#0f1326"]],["bento","Bento pro",["#f5f5f7","#ffffff","#ff6b3d","#1d1d1f"]],["white","Studio white",["#ffffff","#f5f3fa","#534ab7","#26215c"]]];
function applyTheme(t){t=t||"madgicx";document.documentElement.setAttribute("data-theme",t);lsSet("pa_theme",t);var m=document.querySelector("meta[name=theme-color]");if(m)m.content={brutal:"#f4f1ea",pop:"#fff7fb",glass:"#e4e9f5",bento:"#f5f5f7",white:"#ffffff",madgicx:"#07021E"}[t]||"#ffffff"}
applyTheme(lsGet("pa_theme")||document.documentElement.getAttribute("data-theme"));
function Lf(s,a){var t=L(s);for(var k in a)t=t.split("{"+k+"}").join(a[k]);return t}
var FONTS=[["Modern","Inter,Arial,sans-serif","800"],["Classic","'Playfair Display',Georgia,serif","700"],["Script","Pacifico,'Brush Script MT',cursive","400"],["Tall","'Bebas Neue',Impact,sans-serif","400"],["Fun","Righteous,'Arial Rounded MT Bold',sans-serif","400"]];
setInterval(function(){var e=$("offCd");if(e&&CFG.offer_ends)e.textContent=cd(new Date(CFG.offer_ends))},30000);
function zoom(src){var z=$("zoom");if(!z){z=document.createElement("div");z.id="zoom";z.setAttribute("role","dialog");z.setAttribute("aria-modal","true");document.body.appendChild(z);z.addEventListener("click",function(e){if(e.target.tagName==="IMG"){e.target.classList.toggle("big");return}z.classList.remove("on")})}
 z.innerHTML='<button class="x" aria-label="Close">×</button><img src="'+esc(src)+'" alt="">';z.classList.add("on")}
function shareProduct(){if(!cur)return;var url=location.origin+location.pathname+"#p="+encodeURIComponent(cur.p.id),title=cur.p.name+" · PrintAura";
 if(navigator.share){navigator.share({title:title,text:title,url:url}).catch(function(){});return}
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(function(){toast(L("Link copied"))},function(){showText(url)})}else showText(url)}

/* ---------- api ---------- */
function hdr(){return{"apikey":SBKEY,"Authorization":"Bearer "+SBKEY,"Content-Type":"application/json"}}
function withTimeout(p,ms){return Promise.race([p,new Promise(function(_,no){setTimeout(function(){no(new Error("network"))},ms)})])}
function get(path){return withTimeout(fetch(SB+"/rest/v1/"+path,{headers:hdr()}),15000).then(function(r){if(!r.ok)throw new Error("network");return r.json()})}
function rpc(fn,args){return withTimeout(fetch(SB+"/rest/v1/rpc/"+fn,{method:"POST",headers:hdr(),body:JSON.stringify(args||{})}),40000).then(function(r){if(!r.ok)throw new Error("network");return r.json()}).then(function(r){if(r&&r.err){var e=new Error(r.err);e.data=r;throw e}return r})}

/* ---------- images ---------- */
var IMGS={};
function isId(i){return /^[0-9a-f-]{36}$/.test(i||"")}
function imgSrc(id){if(id&&id.indexOf("data:image/")===0)return id;var d=IMGS[id];return d&&d.indexOf("data:image/")===0?d:""}
function fetchImages(ids){var need=ids.filter(function(i){return isId(i)&&!IMGS[i]});need=need.filter(function(v,i){return need.indexOf(v)===i});
 if(!need.length)return Promise.resolve();
 var parts=[];for(var i=0;i<need.length;i+=25)parts.push(need.slice(i,i+25));
 return Promise.all(parts.map(function(p){return get("pa_images?select=id,data&id=in.("+p.join(",")+")").then(function(rows){rows.forEach(function(r){IMGS[r.id]=r.data})})})).catch(function(){})}
function compress(file,max,q){return new Promise(function(ok,no){var r=new FileReader();r.onerror=no;r.onload=function(){var im=new Image();im.onerror=no;im.onload=function(){var s=Math.min(1,max/Math.max(im.width,im.height));var c=document.createElement("canvas");c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);var g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);ok(c.toDataURL("image/jpeg",q))};im.src=r.result};r.readAsDataURL(file)})}
function uploadFiles(files,max,cb){wait(true,"Uploading photo…");
 return files.reduce(function(p,f){return p.then(function(){return compress(f,max,.8).then(function(d){return rpc("pa_upload_image",{p_pin:PIN,p_data:d}).then(function(r){IMGS[r.id]=d;cb(r.id)})})})},Promise.resolve()).then(function(){wait(false)})}

/* ---------- state ---------- */
var CFG={cats:[],wa:"",ig:"",upi:"",upi_name:"PrintAura",fee:0,free_above:0,cod:true,hero_image:"",hero_title:"",hero_sub:""};
var PRODUCTS=[],REVIEWS=[],loaded=false,failed=false;
var A=null,PIN="";
var cart=lsGet("pa_cart")||[];function saveCart(){lsSet("pa_cart",cart.map(function(i){var c=Object.assign({},i);c.photos=[];return c}))}
var mode="shop",cat="All",q="",sort="",tab="orders",busy=false,lastUnseen=0,poll=null;

/* ---------- sheets ---------- */
function openSheet(html){$("sheet").innerHTML=html;$("sbg").classList.add("on");$("sheet").scrollTop=0}
function closeSheet(){$("sbg").classList.remove("on")}
$("sbg").addEventListener("click",function(e){if(e.target===$("sbg"))closeSheet()});
document.addEventListener("keydown",function(e){if(e.key==="Escape")closeSheet()});
document.addEventListener("click",function(e){var el=e.target.closest("[data-a]");if(!el||el.tagName==="SELECT"||(el.tagName==="INPUT"&&el.type!=="button"))return;act(el.dataset.a,el.dataset,el)});
var askCb=null;function ask(msg,yes,cb){askCb=cb;openSheet('<div class="top"><h2>Are you sure?</h2><button class="x" data-a="close" aria-label="Close">×</button></div><div class="mut" style="font-size:14px">'+esc(msg)+'</div><div class="row" style="margin-top:18px"><button class="btn ghost" data-a="close">Cancel</button><button class="btn red" data-a="askYes">'+esc(yes)+'</button></div>')}
function wait(on,label){busy=on;var b=$("busy");b.textContent=label||"Please wait…";b.classList.toggle("on",on)}

/* ---------- render ---------- */

function cover(p){for(var i=0;i<(p.images||[]).length;i++){var s=imgSrc(p.images[i]);if(s)return s}return""}




/* ---------- live preview ---------- */



/* ---------- product sheet ---------- */
var cur=null;


function cartPhotoCount(){return cart.reduce(function(s,i){return s+(i.photos||[]).length},0)}
function drawCustPhotos(){var b=$("cPh");if(!b)return;b.innerHTML=cur.photos.map(function(d,i){return'<div class="th"><img src="'+esc(d)+'" alt=""><button data-a="cRm" data-i="'+i+'" aria-label="Remove photo">×</button></div>'}).join("")}

/* ---------- checkout ---------- */
var CO={coupon:"",discount:0};

function feeFor(sub){if(sub===null)return 0;var f=num(CFG.fee)||0,fa=num(CFG.free_above)||0;return fa&&sub-CO.discount>=fa?0:f}


function applyCoupon(){var code=$("cCoupon").value.trim().toUpperCase(),e=$("cpErr");e.textContent="";
 if(!code){CO={coupon:"",discount:0};$("sum").innerHTML=sumHTML();return}
 wait(true,L("Checking coupon…"));rpc("pa_coupon",{p_code:code,p_subtotal:subtotal()}).then(function(r){wait(false);CO={coupon:r.code,discount:+r.discount};$("sum").innerHTML=sumHTML();toast(L("Coupon applied"))})
 .catch(function(x){wait(false);CO={coupon:"",discount:0};$("sum").innerHTML=sumHTML();e.textContent=errMsg(x.message)})}



function upiLink(o){return"upi://pay?pa="+encodeURIComponent(CFG.upi)+"&pn="+encodeURIComponent(CFG.upi_name||"PrintAura")+"&am="+Math.round(o.total)+"&cu=INR&tn="+encodeURIComponent("PrintAura order "+o.ref)}

/* ---------- tracking ---------- */


/* ---------- admin ---------- */
var hasPin=null;
function pinHTML(){
 if(hasPin===null){rpc("pa_has_pin").then(function(v){hasPin=!!v;render()}).catch(function(){hasPin=true;render()});return'<div class="card mut" style="margin-top:24px">Checking…</div>'}
 var first=!hasPin;
 return'<div class="card" style="margin-top:24px"><h4>'+(first?"Create admin PIN":"Admin login")+'</h4><div class="mut">'+(first?"Choose a 6 to 8 digit PIN. Only you and bhabhi ji should know it.":"Enter your PIN.")+'</div><label for="pin">PIN</label><input id="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off"><div style="margin-top:14px"><button class="btn" data-a="pin">'+(first?"Set PIN":"Log in")+'</button></div></div>'}
function loadAdmin(){return rpc("pa_admin_get",{p_pin:PIN}).then(function(r){A=r;CFG=Object.assign(CFG,r.config);applyTheme(CFG.theme);PRODUCTS=r.products.filter(function(p){return p.on_show!==false});lastUnseen=r.orders.filter(function(o){return!o.seen}).length;
 var ids=[CFG.hero_image];r.products.forEach(function(p){ids=ids.concat(p.images||[])});r.reviews.forEach(function(x){ids.push(x.image)});return fetchImages(ids)}).then(render)}
function login(pin){wait(true,"Logging in…");PIN=pin;loadAdmin().then(function(){wait(false);startPoll()}).catch(function(e){PIN="";fail(e)})}
function logout(silent){A=null;PIN="";stopPoll();lastUnseen=0;if(!silent){mode="shop";toast("Logged out")}render()}
function beep(){try{var c=new(window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=880;g.gain.setValueAtTime(.2,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.6);o.start();o.stop(c.currentTime+.6)}catch(e){}}
function startPoll(){stopPoll();poll=setInterval(function(){if(!PIN||document.hidden)return;rpc("pa_unseen",{p_pin:PIN}).then(function(r){if(r.n>lastUnseen){beep();toast("New order received");lastUnseen=r.n;if(mode==="admin"&&tab==="orders"){loadAdmin()}else render()}}).catch(function(){})},30000)}
function stopPoll(){if(poll)clearInterval(poll);poll=null}
function lowFil(){return(A.filament||[]).filter(function(f){return+f.grams<=+f.alert_at})}

function oTotal(o){return o.final_price!=null?+o.final_price:(o.total!=null?+o.total:null)}

function editOrder(id){var o=A.orders.filter(function(x){return x.id===id})[0];if(!o)return;
 openSheet('<div class="top"><h2>Order '+esc(ref(o.id))+'</h2><button class="x" data-a="close" aria-label="Close">×</button></div><div class="mut">'+esc(o.customer)+(o.total!=null?" · shop total "+money(o.total):"")+'</div>'+
 '<input type="hidden" id="oId" value="'+esc(o.id)+'"><div class="row"><div><label for="oFinal">Final price ₹</label><input id="oFinal" inputmode="decimal" value="'+esc(o.final_price!=null?o.final_price:(o.total!=null?o.total:""))+'"></div><div><label for="oCost">Your cost ₹</label><input id="oCost" inputmode="decimal" value="'+esc(o.cost!=null?o.cost:"")+'"></div></div>'+
 '<div class="row"><div><label for="oHrs">Print time (hours)</label><input id="oHrs" inputmode="decimal" value="'+esc(o.est_hours!=null?o.est_hours:"")+'"></div><div><label for="oPaid">Payment</label><select id="oPaid"><option value="false">Not paid</option><option value="true"'+(o.paid?" selected":"")+'>Paid</option></select></div></div>'+
 '<div class="note">Cost is filament, electricity and packing. Use the Pricing tab to work it out. Profit reports use these numbers.</div><div style="margin-top:14px"><button class="btn" data-a="saveOrder">Save</button></div>')}
function queueTab(){
 var list=A.orders.filter(function(o){return o.status==="New"||o.status==="Printing"}).sort(function(a,b){return(a.status==="Printing"?0:1)-(b.status==="Printing"?0:1)||(a.queue-b.queue)||(new Date(a.ts)-new Date(b.ts))});
 if(!list.length)return'<div class="card mut">Nothing to print right now.</div>';
 var acc=0,h='<div class="mut" style="margin:4px 2px 10px">Printing first, then new orders in your order. Add print hours in "Price &amp; payment".</div>';
 list.forEach(function(o,i){var hr=+o.est_hours||0;acc+=hr;
  h+='<div class="card"><div style="display:flex;justify-content:space-between;gap:8px"><h4>'+(i+1)+'. '+esc(o.customer)+'</h4><span class="badge s-'+esc(o.status)+'">'+esc(o.status)+'</span></div><div class="mut">'+(o.items||[]).map(function(x){return esc(x.name)+" ×"+esc(x.qty)}).join(", ")+'</div><div class="mut" style="margin-top:4px">'+(hr?hr+" h · ready in about "+(Math.round(acc*10)/10)+" h of printing":"Print time not set")+'</div>'+
  '<div class="row"><button class="btn sm ghost" data-a="qMove" data-id="'+esc(o.id)+'" data-d="-1"'+(i?'':' disabled')+'>Move up</button><button class="btn sm ghost" data-a="qMove" data-id="'+esc(o.id)+'" data-d="1">Move down</button>'+(o.status==="New"?'<button class="btn sm soft" data-a="qStart" data-id="'+esc(o.id)+'">Start printing</button>':'<button class="btn sm soft" data-a="qReady" data-id="'+esc(o.id)+'">Mark ready</button>')+'</div></div>'});
 return'<div class="kpi"><div><b>'+list.length+'</b><span>orders waiting</span></div><div><b>'+(Math.round(acc*10)/10)+' h</b><span>total print time</span></div></div>'+h}

var ED=null;

function drawEdPhotos(){var b=$("ePh");if(!b)return;
 b.innerHTML=ED.images.map(function(id,i){var s=imgSrc(id);return'<div class="th">'+(s?'<img src="'+esc(s)+'" alt="">':'')+(i===0?'<span class="cv">Cover</span>':'<button class="mv" data-a="eFirst" data-i="'+i+'" aria-label="Make cover">★</button>')+'<button data-a="eRm" data-i="'+i+'" aria-label="Remove photo">×</button></div>'}).join("")||'<div class="mut">No photos yet.</div>'}
function catsTab(){
 var cats=A.config.cats||[],h='<div class="mut" style="margin:4px 2px 12px">These show as filters in the shop. Tip: make a "Combos" category for bundles.</div>';
 cats.forEach(function(c,i){var n=A.products.filter(function(p){return p.cat===c}).length;
  h+='<div class="card"><div class="row" style="margin:0;align-items:center"><input id="cat'+i+'" value="'+esc(c)+'" aria-label="Category name" style="flex:3"><button class="btn sm ghost auto" data-a="catRen" data-i="'+i+'">Rename</button><button class="btn sm red auto" data-a="catDel" data-i="'+i+'">Delete</button></div><div class="mut" style="margin-top:6px">'+n+' product'+(n===1?"":"s")+'</div></div>'});
 return h+'<div class="card"><h4>New category</h4><input id="catNew" placeholder="e.g. Lamps, Combos"><div style="margin-top:12px"><button class="btn" data-a="catAdd">Add category</button></div></div>'}
function couponsTab(){
 var h='<div class="mut" style="margin:4px 2px 12px">Customers type the code at checkout. The discount is worked out on our server.</div>';
 (A.coupons||[]).forEach(function(c){h+='<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><h4>'+esc(c.code)+'</h4><span class="badge '+(c.active?"paid":"unpaid")+'">'+(c.active?"Active":"Off")+'</span></div><div class="mut">'+(+c.pct?c.pct+"% off":"")+(+c.pct&&+c.flat?" + ":"")+(+c.flat?money(c.flat)+" off":"")+(+c.min_total?" · on orders above "+money(c.min_total):"")+'</div><div class="row"><button class="btn sm ghost" data-a="cpToggle" data-c="'+esc(c.code)+'">'+(c.active?"Turn off":"Turn on")+'</button><button class="btn sm red" data-a="cpDel" data-c="'+esc(c.code)+'">Delete</button></div></div>'});
 return h+'<div class="card"><h4>New coupon</h4><label for="ncCode">Code</label><input id="ncCode" placeholder="FIRST10" style="text-transform:uppercase"><div class="row" style="margin-top:0"><div><label for="ncPct">% off</label><input id="ncPct" inputmode="decimal" placeholder="10"></div><div><label for="ncFlat">₹ off</label><input id="ncFlat" inputmode="decimal" placeholder="0"></div><div><label for="ncMin">Minimum order ₹</label><input id="ncMin" inputmode="decimal" placeholder="0"></div></div><div style="margin-top:12px"><button class="btn" data-a="cpAdd">Add coupon</button></div></div>'}
var RV=null;

function editRev(id){var r=(A.reviews||[]).filter(function(x){return x.id===id})[0]||{id:"",name:"",body:"",rating:5,image:"",on_show:true};RV={image:r.image||""};
 openSheet('<div class="top"><h2>'+(r.id?"Edit review":"New review")+'</h2><button class="x" data-a="close" aria-label="Close">×</button></div><input type="hidden" id="rId" value="'+esc(r.id)+'"><label>Photo of the finished piece</label><div class="thumbs big" id="rPh"></div><div class="row"><button class="btn sm ghost" data-a="pick" data-t="rCam">Take photo</button><button class="btn sm ghost" data-a="pick" data-t="rGal">From gallery</button></div><input type="file" id="rCam" accept="image/*" capture="environment" class="hide"><input type="file" id="rGal" accept="image/*" class="hide">'+
 '<label for="rName">Customer name</label><input id="rName" value="'+esc(r.name)+'"><label for="rBody">What they said</label><textarea id="rBody" rows="3">'+esc(r.body)+'</textarea><label for="rRating">Stars</label><select id="rRating">'+[5,4,3,2,1].map(function(n){return'<option value="'+n+'"'+(n===r.rating?" selected":"")+'>'+n+' stars</option>'}).join("")+'</select><label><input type="checkbox" id="rOn" style="width:auto"'+(r.on_show?" checked":"")+'> Show in shop</label>'+
 '<div class="row" style="margin-top:16px"><button class="btn" data-a="saveRev">Save</button>'+(r.id?'<button class="btn red" data-a="delRev" data-id="'+esc(r.id)+'">Delete</button>':'')+'</div>');drawRevPhoto()}
function drawRevPhoto(){var b=$("rPh");if(!b)return;var s=imgSrc(RV.image);b.innerHTML=s?'<div class="th"><img src="'+esc(s)+'" alt=""><button data-a="rRm" aria-label="Remove photo">×</button></div>':'<div class="mut">No photo yet.</div>'}
function filamentTab(){
 var h='<div class="mut" style="margin:4px 2px 12px">Update grams after each print. You get a warning when a colour runs low.</div>';
 (A.filament||[]).forEach(function(f){var pct=Math.max(0,Math.min(100,f.grams/10)),low=+f.grams<=+f.alert_at;
  h+='<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><h4>'+esc(f.color)+' <span class="mut" style="font-family:var(--sans)">'+esc(f.material)+'</span></h4><b'+(low?' style="color:var(--bad)"':'')+'>'+Math.round(f.grams)+' g</b></div><div class="meter'+(low?' low':'')+'"><i style="width:'+pct+'%"></i></div>'+(low?'<div class="mut" style="color:var(--bad);margin-top:4px">Running low. Order more.</div>':'')+
  '<div class="row"><input id="fu'+esc(f.id)+'" inputmode="decimal" placeholder="Grams used" aria-label="Grams used"><button class="btn sm soft" data-a="filUse" data-id="'+esc(f.id)+'">Used</button><button class="btn sm ghost" data-a="filNew" data-id="'+esc(f.id)+'">New spool</button><button class="btn sm red auto" data-a="filDel" data-id="'+esc(f.id)+'" aria-label="Delete '+esc(f.color)+'">×</button></div></div>'});
 return h+'<div class="card"><h4>Add a spool</h4><div class="row" style="margin-top:0"><div><label for="nfC">Colour</label><input id="nfC" placeholder="White"></div><div><label for="nfM">Material</label><select id="nfM"><option>PLA</option><option>PETG</option><option>TPU</option><option>PLA Silk</option><option>ABS</option></select></div></div><div class="row" style="margin-top:0"><div><label for="nfG">Grams</label><input id="nfG" inputmode="decimal" value="1000"></div><div><label for="nfA">Warn below (g)</label><input id="nfA" inputmode="decimal" value="150"></div></div><div style="margin-top:12px"><button class="btn" data-a="filAdd">Add spool</button></div></div>'}
var RM=null;

function calcTab(){var c=T.calc;
 return'<div class="card"><h4>Print cost calculator</h4><div class="mut">Enter your rates once, then the grams and hours for each print. Saved on this device.</div>'+
 '<div class="row"><div><label for="cKg">Filament ₹ per kg</label><input id="cKg" inputmode="decimal" value="'+esc(c.kg)+'"></div><div><label for="cKwh">Electricity ₹ per unit</label><input id="cKwh" inputmode="decimal" value="'+esc(c.kwh)+'"></div></div>'+
 '<div class="row"><div><label for="cWatt">Printer power (watts)</label><input id="cWatt" inputmode="decimal" value="'+esc(c.watt)+'"></div><div><label for="cMar">Margin %</label><input id="cMar" inputmode="decimal" value="'+esc(c.margin)+'"></div></div>'+
 '<div class="row"><div><label for="cLab">Labour and packing ₹</label><input id="cLab" inputmode="decimal" value="'+esc(c.labour)+'"></div></div>'+
 '<h4 style="margin-top:16px">This print</h4><div class="row"><div><label for="cG">Filament (grams)</label><input id="cG" inputmode="decimal"></div><div><label for="cH">Print time (hours)</label><input id="cH" inputmode="decimal"></div></div><div id="calcOut"></div></div>'}
function calcOut(){var n=function(id){var v=parseFloat(($(id)||{}).value);return isNaN(v)?0:v};
 T.calc={kg:$("cKg").value,kwh:$("cKwh").value,watt:$("cWatt").value,margin:$("cMar").value,labour:$("cLab").value};saveT();
 var fil=n("cG")/1000*n("cKg"),el=n("cH")*n("cWatt")/1000*n("cKwh"),lab=n("cLab"),cost=fil+el+lab,sell=cost*(1+n("cMar")/100);
 $("calcOut").innerHTML='<div class="out"><div><span>Filament</span><span>'+money(fil)+'</span></div><div><span>Electricity</span><span>'+money(el)+'</span></div><div><span>Labour and packing</span><span>'+money(lab)+'</span></div><div><span>Total cost</span><span>'+money(cost)+'</span></div><div class="big"><span>Suggested price</span><span>'+money(sell)+'</span></div></div>'}
function daysSince(d){if(!d)return null;return Math.floor((Date.now()-new Date(d).getTime())/864e5)}
function maintTab(){var h='<div class="mut" style="margin:4px 2px 12px">Tap "Done today" after each task. Saved on this device.</div>';
 T.maint.forEach(function(m){var d=daysSince(m.last),due=d===null||d>=m.every;
  h+='<div class="card"><div style="display:flex;justify-content:space-between;gap:8px"><h4>'+esc(m.name)+'</h4><span class="badge '+(due?"unpaid":"paid")+'">'+(due?"Due":"OK")+'</span></div><div class="mut">Every '+m.every+' days · '+(d===null?"no record yet":d+" days ago")+'</div><div class="row"><button class="btn sm" data-a="mDone" data-id="'+m.id+'">Done today</button><input data-a="mEvery" data-id="'+m.id+'" inputmode="numeric" value="'+m.every+'" style="max-width:90px" aria-label="Every how many days"></div></div>'});
 return h}
var HERO=null;

function newOrder(){
 openSheet('<div class="top"><h2>Add order</h2><button class="x" data-a="close" aria-label="Close">×</button></div><label for="nName">Customer name</label><input id="nName"><label for="nPhone">Phone</label><input id="nPhone" inputmode="tel"><label for="nProd">Product</label><select id="nProd">'+A.products.map(function(p){return'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>'}).join("")+'</select><label for="nText">Text / details</label><input id="nText"><div class="row" style="margin-top:0"><div><label for="nCol">Colour</label><select id="nCol">'+COLORS.map(function(c){return'<option>'+c[0]+'</option>'}).join("")+'</select></div><div><label for="nQty">Quantity</label><input id="nQty" inputmode="numeric" value="1"></div></div><label for="nSrc">Source</label><select id="nSrc"><option>Instagram DM</option><option>WhatsApp</option><option>Call / in person</option></select><div style="margin-top:16px"><button class="btn" data-a="saveNew">Save order</button></div>')}
function showText(t){openSheet('<div class="top"><h2>Copy your order</h2><button class="x" data-a="close" aria-label="Close">×</button></div><div class="mut">Select all of this and copy it.</div><textarea rows="12" readonly>'+esc(t)+'</textarea>')}
function saveCats(cats,rename,msg){var c={cats:cats};if(rename)c.rename=rename;wait(true);rpc("pa_save_config",{p_pin:PIN,c:c}).then(loadAdmin).then(function(){wait(false);toast(msg)}).catch(fail)}
function updOrder(id,patch,msg){wait(true);return rpc("pa_update_order",{p_pin:PIN,p_id:id,p:patch}).then(loadAdmin).then(function(){wait(false);if(msg)toast(msg)}).catch(fail)}
function saveRow(kind,row,msg){wait(true);return rpc("pa_save_row",{p_pin:PIN,p_kind:kind,r:row}).then(function(){closeSheet();return loadAdmin()}).then(function(){wait(false);if(msg)toast(msg)}).catch(fail)}
function delRow(kind,id,msg){wait(true);return rpc("pa_delete_row",{p_pin:PIN,p_kind:kind,p_id:id}).then(function(){closeSheet();return loadAdmin()}).then(function(){wait(false);if(msg)toast(msg)}).catch(fail)}

/* ---------- actions ---------- */
function act(a,d,el){
 var o,f;
 switch(a){case "csColor":var k=$("csKey");if(k)k.style.background=d.h;[].forEach.call(document.querySelectorAll(".mg-sw button"),function(b){b.classList.toggle("on",b===el)});break;
 
 case "wish":var wi=WISH.indexOf(d.id);if(wi>-1)WISH.splice(wi,1);else WISH.push(d.id);lsSet("pa_wish",WISH);toast(wi>-1?L("Removed from saved"):L("Saved for later"));if($("grid")){if(cat==="__saved"&&!WISH.length)cat="All";render()}break;
 case "reorder":var lo=lastOrder(),added=0;if(lo)lo.items.forEach(function(i){if(i.pid==="combo"){if(CFG.combo_on&&+CFG.combo_price>0){cart.push(Object.assign({},i,{price:String(CFG.combo_price),photos:[]}));added++}return}var pp=PRODUCTS.filter(function(x){return x.id===i.pid})[0];if(!pp||pp.in_stock===false)return;var vp=variantPrice(pp,i.size);cart.push(Object.assign({},i,{name:pp.name,price:vp===null?"":String(vp),tiers:pp.tiers||[],photos:[]}));added++});saveCart();render();toast(added?L("Added to your order"):L("These items are not available right now"));if(added)checkout();break;
 case "combo":comboSheet();break;
 case "cbPick":var ci=CB.picks.indexOf(d.id),cn=+CFG.combo_count;if(ci>-1)CB.picks.splice(ci,1);else{if(CB.picks.length>=cn){toast(Lf("You can pick {n} items",{n:cn}));return}CB.picks.push(d.id)}el.classList.toggle("on",ci<0);el.setAttribute("aria-pressed",ci<0);$("cbCount").textContent=CB.picks.length+" / "+cn+" "+L("picked");break;
 case "cbColor":CB.color=d.c;[].forEach.call(document.querySelectorAll("#cbsw button"),function(b){b.classList.toggle("on",b.dataset.c===d.c)});break;
 case "cbQ":CB.qty=Math.max(1,Math.min(99,CB.qty+(+d.d)));$("cbQv").textContent=CB.qty;break;
 case "cbAdd":var cbn=+CFG.combo_count,cbt=$("cbText").value.trim();if(CB.picks.length!==cbn){toast(Lf("Please pick {n} items",{n:cbn}));return}if(!cbt){toast(L("Please enter the text to print"));return}cart.push({pid:"combo",picks:CB.picks.slice(),name:"Combo: "+CB.picks.map(function(id){return(PRODUCTS.filter(function(x){return x.id===id})[0]||{}).name}).join(" + "),price:String(CFG.combo_price),qty:CB.qty,text:cbt,color:CB.color,font:"Modern",size:"",model:"",note:"",tiers:[],photos:[]});saveCart();closeSheet();render();toast(L("Added to your order"));break;
 case "custom":customSheet();break;
 case "cuRm":CU.photos.splice(+d.i,1);drawCuPhotos();break;
 case "cuSend":if(busy)return;var ui=$("uIdea").value.trim(),un=$("uName").value.trim(),up=$("uPhone").value.trim();if(!ui){toast(L("Please tell us what you want"));$("uIdea").focus();return}if(!un){toast(L("Please enter your name"));return}if(up.replace(/\D/g,"").length<10){toast(L("Please enter a 10-digit phone number"));return}var uo={customer:un,phone:up,pincode:$("uPin").value.trim(),notes:[$("uBudget").value.trim()?"Budget: ₹"+$("uBudget").value.trim():"",$("uWhen").value?"Needed by: "+$("uWhen").value:""].filter(Boolean).join("\n"),pay:"",source:"Custom",delivery:"delivery",items:[{pid:"custom",name:"Custom request",qty:1,text:ui,color:"",photoCount:CU.photos.length}]};wait(true,CU.photos.length?L("Sending your photos…"):L("Sending…"));rpc("pa_place_order",{o:uo,photos:CU.photos}).then(function(r){wait(false);uo.ref=ref(r.id);uo.total=null;uo.advance=0;doneSheet(uo,"App")}).catch(fail);break;
 case "rvStar":window.__rv=+d.n;[].forEach.call(document.querySelectorAll("#rvStars button"),function(b){b.classList.toggle("on",+b.dataset.n<=+d.n)});break;
 case "rvSend":$("rvErr").textContent="";wait(true,L("Sending…"));rpc("pa_submit_review",{p_ref:$("rvRef").value.trim(),p_phone:$("rvPh").value.trim(),p_name:$("rvName").value.trim(),p_rating:window.__rv||5,p_body:$("rvBody").value.trim()}).then(function(){wait(false);openSheet('<div class="top"><h2>'+L("Thank you!")+'</h2><button class="x" data-a="close" aria-label="Close">×</button></div><div class="mut">'+L("Your review has been sent. It will show in the shop after a quick check.")+'</div><div style="margin-top:14px"><button class="btn ghost" data-a="close">'+L("Back to the shop")+'</button></div>')}).catch(function(e){wait(false);$("rvErr").textContent=errMsg(e.message)});break;
 case "rvApprove":case "rvHide":o=(A.reviews||[]).filter(function(x){return x.id===d.id})[0];if(o)saveRow("review",{id:o.id,name:o.name,body:o.body,rating:o.rating,image:o.image,on_show:a==="rvApprove"},a==="rvApprove"?"Review is now in the shop":"Review hidden");break;
 case "xAdd":var xa=num($("xAmt").value);if(!xa){toast("Enter the amount");return}saveRow("expense",{amount:xa,cat:$("xCat").value,day:$("xDay").value,note:$("xNote").value.trim()},"Expense added");break;
 case "xDel":ask("This expense will be deleted.","Delete",function(){delRow("expense",d.id,"Deleted")});break;
 case "pMove":var pi=+d.i,pj=pi+(+d.d);if(pj<0||pj>=A.products.length)return;var arr=A.products.slice(),tmp2=arr[pi];arr[pi]=arr[pj];arr[pj]=tmp2;wait(true);rpc("pa_sort",{p_pin:PIN,ids:arr.map(function(x){return x.id})}).then(loadAdmin).then(function(){wait(false)}).catch(fail);break;
 case "addZone":syncZones();if(ZN.length>=12){toast("Up to 12 areas");return}ZN.push({name:"",pins:"",fee:""});drawZones();break;
 case "rmZone":syncZones();ZN.splice(+d.i,1);drawZones();break;
 case "stAdd":var sn=$("stName").value.trim(),sp=$("stPin").value.trim();if(!sn){toast("Enter a name");return}if(!/^\d{6,8}$/.test(sp)){toast("Use a 6 to 8 digit PIN");return}wait(true);rpc("pa_staff_save",{p_pin:PIN,r:{name:sn,pin:sp}}).then(loadAdmin).then(function(){wait(false);toast("Staff added")}).catch(fail);break;
 case "stToggle":o=(A.staff||[]).filter(function(x){return x.id===d.id})[0];if(!o)return;wait(true);rpc("pa_staff_save",{p_pin:PIN,r:{id:o.id,name:o.name,active:!o.active}}).then(loadAdmin).then(function(){wait(false)}).catch(fail);break;
 case "stDel":ask("This staff PIN will stop working.","Remove",function(){wait(true);rpc("pa_staff_delete",{p_pin:PIN,p_id:d.id}).then(loadAdmin).then(function(){wait(false);toast("Removed")}).catch(fail)});break;
 case "close":closeSheet();if(/^#p=/.test(location.hash)){try{history.replaceState(null,"",location.pathname)}catch(e){}}break;
 case "lang":LANG=LANG==="hi"?"en":"hi";lsSet("pa_lang",LANG);render();break;
 case "zoom":zoom(el.src);break;
 case "share":shareProduct();break;
 case "size":cur.size=d.s;[].forEach.call(document.querySelectorAll("#sz .chip"),function(b){b.classList.toggle("on",b.dataset.s===d.s)});drawLine();break;
 case "font":cur.font=d.f;[].forEach.call(document.querySelectorAll("#fonts button"),function(b){b.classList.toggle("on",b.dataset.f===d.f)});drawPreview();break;
 case "bill":billSheet(d.id);break;
 case "print":window.print();break;
 case "addVar":syncRows();if(ED.variants.length>=6){toast("Up to 6 sizes");return}ED.variants.push({name:"",price:""});drawRows();break;
 case "rmVar":syncRows();ED.variants.splice(+d.i,1);drawRows();break;
 case "addTier":syncRows();if(ED.tiers.length>=4){toast("Up to 4 bulk prices");return}ED.tiers.push({min:"",pct:""});drawRows();break;
 case "rmTier":syncRows();ED.tiers.splice(+d.i,1);drawRows();break;
 case "stock":o=A.products.filter(function(x){return x.id===d.id})[0];if(!o)return;var po=prodObj(o);po.in_stock=!po.in_stock;wait(true);rpc("pa_save_product",{p_pin:PIN,p:po}).then(loadAdmin).then(function(){wait(false);toast(po.in_stock?"Back in stock":"Marked out of stock")}).catch(fail);break;
 case "csvOrders":download("printaura-orders.csv",[["Order","Date","Customer","Phone","Status","Items","Delivery","Address","Pincode","Gift","Coupon","Total","Final price","Cost","Paid","Payment","Source","Notes"]].concat(A.orders.map(function(o){return[ref(o.id),new Date(o.ts).toLocaleString("en-IN"),o.customer,o.phone,o.status,(o.items||[]).map(function(i){return i.name+(i.size?" ("+i.size+")":"")+" x"+i.qty+" ["+(i.text||"")+", "+i.color+"]"}).join("; "),o.delivery,[o.address,o.city].filter(Boolean).join(", "),o.pincode,o.gift?("Yes "+(o.gift_msg||"")):"",o.coupon,o.total,o.final_price,o.cost,o.paid?"Yes":"No",o.pay,o.source,o.notes]})));break;
 case "csvProducts":download("printaura-products.csv",[["ID","Name","Category","Price","Old price","Sizes","Bulk prices","Tag","Ready in","In stock","Shown"]].concat(A.products.map(function(p){return[p.id,p.name,p.cat,p.price,p.old_price,(p.variants||[]).map(function(v){return v.name+"="+v.price}).join("; "),(p.tiers||[]).map(function(t){return t.min+"+="+t.pct+"%"}).join("; "),p.tag,p.ready_days,p.in_stock!==false?"Yes":"No",p.on_show!==false?"Yes":"No"]})));break;
 case "csvCustomers":var cm=customers();download("printaura-customers.csv",[["Name","Phone","Orders","Spent","First order","Last order"]].concat(Object.keys(cm).map(function(k){var c=cm[k];return[c.name,c.phone,c.count,c.spent,new Date(c.first).toLocaleDateString("en-IN"),new Date(c.last).toLocaleDateString("en-IN")]})));break;
 case "askYes":f=askCb;askCb=null;closeSheet();if(f)f();break;
 case "scroll":var e=$("prods");if(e)e.scrollIntoView({behavior:"smooth"});break;
 case "reload":loadShop();break;
 case "cat":cat=d.c;render();break;
 case "open":openProduct(d.id);break;
 case "track":trackSheet();break;
 case "doTrack":doTrack();break;
 case "gal":var tr=$("gtrack");if(tr)tr.scrollBy({left:tr.clientWidth*(+d.d),behavior:"smooth"});break;
 case "color":cur.color=d.c;[].forEach.call(document.querySelectorAll("#sw button"),function(b){var on=b.dataset.c===d.c;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});$("cname").textContent=L("Colour")+": "+L(d.c);drawPreview();break;
 case "q+":cur.qty=Math.min(999,cur.qty+1);$("qv").textContent=cur.qty;drawLine();break;
 case "q-":cur.qty=Math.max(1,cur.qty-1);$("qv").textContent=cur.qty;drawLine();break;
 case "pick":var inp=$(d.t);if(inp){inp.value="";inp.click()}break;
 case "cRm":cur.photos.splice(+d.i,1);drawCustPhotos();break;
 case "add":
  var tx=$("fText").value.trim(),md=cur.p.need_model?$("fModel").value.trim():"";
  if(cur.p.need_model&&!md){toast(L("Please enter the phone model"));return}
  if(!tx){toast(L("Please enter the text to print"));return}
  var vp=variantPrice(cur.p,cur.size);cart.push({pid:cur.p.id,name:cur.p.name,price:vp===null?"":String(vp),size:cur.size,font:cur.font,tiers:cur.p.tiers||[],qty:cur.qty,text:tx,model:md,color:cur.color,note:$("fNote").value.trim(),photos:cur.photos.slice()});
  saveCart();closeSheet();try{history.replaceState(null,"",location.pathname)}catch(e){}render();toast(L("Added to your order"));break;
 case "checkout":checkout();break;
 case "rm":cart.splice(+d.k,1);saveCart();CO={coupon:"",discount:0};if(cart.length)checkout();else{closeSheet();render()}break;
 case "coupon":applyCoupon();break;
 case "send":sendOrder(d.s);break;
 case "copyOrder":var t=window.__otext||"";if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){toast(L("Copied. Paste it into the chat"))},function(){showText(t)});else showText(t);break;
 case "toAdmin":mode="admin";window.scrollTo(0,0);render();if(A)loadAdmin().catch(fail);break;
 case "toShop":mode="shop";window.scrollTo(0,0);render();break;
 case "logout":logout();break;
 case "pin":if(busy)return;var pv=$("pin").value.trim();
  if(!hasPin){if(!/^\d{6,8}$/.test(pv)){toast("Use a 6 to 8 digit PIN");return}wait(true,"Saving PIN…");rpc("pa_setup_pin",{p_new:pv}).then(function(){wait(false);hasPin=true;login(pv)}).catch(function(e){wait(false);if(e.message==="pin_exists"){hasPin=true;render()}toast(errMsg(e.message))})}
  else{if(!pv){toast("Enter your PIN");return}login(pv)}break;
 case "tab":tab=d.t;render();window.scrollTo(0,0);if(tab==="calc")calcOut();break;
 case "refresh":wait(true,"Refreshing…");loadAdmin().then(function(){wait(false);toast("Up to date")}).catch(fail);break;
 case "oPhoto":wait(true,"Loading photo…");rpc("pa_order_photo",{p_pin:PIN,p_id:d.id}).then(function(r){wait(false);if(r.data&&r.data.indexOf("data:image/")===0){IMGS["o:"+d.id]=r.data;render()}else toast("Photo not found")}).catch(fail);break;
 case "editOrder":editOrder(d.id);break;
 case "saveOrder":var id=$("oId").value;closeSheet();updOrder(id,{final_price:$("oFinal").value.trim(),cost:$("oCost").value.trim(),est_hours:$("oHrs").value.trim(),paid:$("oPaid").value==="true"},"Order saved");break;
 case "newOrder":newOrder();break;
 case "saveNew":
  var pn=A.products.filter(function(x){return x.id===$("nProd").value})[0],nm=$("nName").value.trim();if(!nm){toast("Please enter the customer name");return}if(!pn){toast("Add a product first");return}
  wait(true);rpc("pa_add_order",{p_pin:PIN,o:{customer:nm,phone:$("nPhone").value.trim(),notes:"",source:$("nSrc").value,items:[{pid:pn.id,name:pn.name,price:pn.price,qty:Math.max(1,parseInt($("nQty").value)||1),text:$("nText").value.trim(),model:"",color:$("nCol").value,note:""}]}}).then(function(){closeSheet();return loadAdmin()}).then(function(){wait(false);toast("Order added")}).catch(fail);break;
 case "delOrder":ask("This order will be deleted for good.","Delete",function(){wait(true);rpc("pa_delete_order",{p_pin:PIN,p_id:d.id}).then(loadAdmin).then(function(){wait(false)}).catch(fail)});break;
 case "qMove":
  var ql=A.orders.filter(function(x){return x.status==="New"||x.status==="Printing"}).sort(function(a,b){return(a.status==="Printing"?0:1)-(b.status==="Printing"?0:1)||(a.queue-b.queue)||(new Date(a.ts)-new Date(b.ts))});
  var ix=ql.map(function(x){return x.id}).indexOf(d.id),jx=ix+(+d.d);if(jx<0||jx>=ql.length)return;var tmp=ql[ix];ql[ix]=ql[jx];ql[jx]=tmp;
  wait(true);Promise.all(ql.map(function(x,k){return x.queue===k?null:rpc("pa_update_order",{p_pin:PIN,p_id:x.id,p:{queue:k}})})).then(loadAdmin).then(function(){wait(false)}).catch(fail);break;
 case "qStart":updOrder(d.id,{status:"Printing"},"Printing started");break;
 case "qReady":updOrder(d.id,{status:"Ready"},"Marked ready");break;
 case "editProd":editProd(d.id);break;
 case "eRm":ED.images.splice(+d.i,1);drawEdPhotos();break;
 case "eFirst":var m=ED.images.splice(+d.i,1)[0];ED.images.unshift(m);drawEdPhotos();break;
 case "saveProd":
  var nmv=$("eName").value.trim();if(!nmv){toast("Please enter a name");return}
  syncRows();var obj={id:$("eId").value,variants:ED.variants.filter(function(v){return v.name}).map(function(v){return{name:v.name.slice(0,30),price:v.price}}),tiers:ED.tiers.filter(function(t){return +t.min>1&&+t.pct>0}).map(function(t){return{min:Math.round(+t.min),pct:Math.min(90,+t.pct)}}),ready_days:$("eReady").value.trim(),in_stock:$("eStock").checked,combo_ok:$("eCombo").checked,print_hours:num($("eHrs").value)||0,cat:$("eCat").value,name:nmv,descr:$("eDesc").value.trim(),price:$("ePrice").value.trim(),old_price:$("eOld").value.trim(),tag:$("eTag").value,preview:$("ePv").value,images:ED.images,text_label:$("eTL").value.trim()||"Text to print",need_model:$("eModel").checked,on_show:$("eOn").checked};
  wait(true,"Saving…");rpc("pa_save_product",{p_pin:PIN,p:obj}).then(function(){closeSheet();return loadAdmin()}).then(function(){wait(false);toast("Product saved")}).catch(fail);break;
 case "delProd":ask("This product will be removed from the shop.","Delete",function(){wait(true);rpc("pa_delete_product",{p_pin:PIN,p_id:d.id}).then(loadAdmin).then(function(){wait(false);toast("Product deleted")}).catch(fail)});break;
 case "catAdd":var nc=$("catNew").value.trim();if(!nc){toast("Type a category name");return}if((A.config.cats||[]).indexOf(nc)>-1){toast("That category already exists");return}saveCats((A.config.cats||[]).concat([nc]),null,"Category added");break;
 case "catRen":var i=+d.i,oldc=A.config.cats[i],newc=$("cat"+i).value.trim();if(!newc||newc===oldc){toast("Type a new name first");return}if(A.config.cats.indexOf(newc)>-1){toast("That category already exists");return}
  var cs=A.config.cats.slice();cs[i]=newc;saveCats(cs,{from:oldc,to:newc},"Category renamed");break;
 case "catDel":var dc=A.config.cats[+d.i],used=A.products.filter(function(p){return p.cat===dc}).length;
  if(used){toast("Move or delete its "+used+" product"+(used===1?"":"s")+" first");return}if(A.config.cats.length<2){toast("Keep at least one category");return}
  ask('The category "'+dc+'" will be removed.',"Delete",function(){saveCats(A.config.cats.filter(function(c){return c!==dc}),null,"Category deleted")});break;
 case "cpAdd":var code=$("ncCode").value.trim().toUpperCase(),pc=num($("ncPct").value)||0,fl=num($("ncFlat").value)||0;
  if(!/^[A-Z0-9]{3,20}$/.test(code)){toast("Use 3 to 20 letters or numbers for the code");return}if(!pc&&!fl){toast("Enter a % or ₹ discount");return}if(pc>90){toast("Keep the discount at 90% or less");return}
  saveRow("coupon",{code:code,pct:pc,flat:fl,min_total:num($("ncMin").value)||0,active:true},"Coupon added");break;
 case "cpToggle":o=(A.coupons||[]).filter(function(c){return c.code===d.c})[0];if(o)saveRow("coupon",Object.assign({},o,{active:!o.active}),o.active?"Coupon turned off":"Coupon turned on");break;
 case "cpDel":ask("Coupon "+d.c+" will be deleted.","Delete",function(){delRow("coupon",d.c,"Coupon deleted")});break;
 case "editRev":editRev(d.id);break;
 case "rRm":RV.image="";drawRevPhoto();break;
 case "saveRev":var rn=$("rName").value.trim();if(!rn){toast("Enter the customer name");return}
  saveRow("review",{id:$("rId").value,name:rn,body:$("rBody").value.trim(),rating:+$("rRating").value,image:RV.image,on_show:$("rOn").checked},"Review saved");break;
 case "delRev":ask("This review will be deleted.","Delete",function(){delRow("review",d.id,"Review deleted")});break;
 case "filAdd":var fc=$("nfC").value.trim();if(!fc){toast("Enter the colour");return}saveRow("filament",{color:fc,material:$("nfM").value,grams:num($("nfG").value)||1000,alert_at:num($("nfA").value)||150},"Spool added");break;
 case "filUse":f=(A.filament||[]).filter(function(x){return x.id===d.id})[0];var g=num($("fu"+d.id).value);if(!g){toast("Enter grams used");return}saveRow("filament",Object.assign({},f,{grams:Math.max(0,f.grams-g)}),"Updated");break;
 case "filNew":f=(A.filament||[]).filter(function(x){return x.id===d.id})[0];saveRow("filament",Object.assign({},f,{grams:1000}),"New 1 kg spool added");break;
 case "filDel":ask("This spool will be removed from the list.","Delete",function(){delRow("filament",d.id,"Removed")});break;
 case "mDone":T.maint.forEach(function(m){if(m.id===d.id)m.last=new Date().toISOString()});saveT();render();break;
 case "hRm":HERO="";$("hPh").innerHTML="";break;
 case "saveSet":
  var c={wa:$("sWa").value.trim(),ig:$("sIg").value.trim().replace(/^@/,""),upi:$("sUpi").value.trim(),upi_name:$("sUpiN").value.trim()||"PrintAura",cod:$("sCod").checked,fee:num($("sFee").value)||0,free_above:num($("sFree").value)||0,hero_title:$("sHT").value.trim(),hero_sub:$("sHS").value.trim(),hero_image:HERO,gift_fee:num($("sGift").value)||0,pickup:$("sPick").checked,pickup_addr:$("sPickA").value.trim(),offer_text:$("sOff").value.trim(),offer_ends:$("sOffE").value?new Date($("sOffE").value).toISOString():"",advance_pct:num($("sAdv").value)||0,advance_above:num($("sAdvA").value)||0,ref_pct:num($("sRef").value)||0,ref_reward_pct:num($("sRefR").value)||0,combo_on:$("sCombo").checked,combo_count:+$("sCbN").value,combo_price:num($("sCbP").value)||0,combo_title:$("sCbT").value.trim(),maps_link:$("sMap").value.trim(),open_time:$("sOpen").value||"10:00",close_time:$("sClose").value||"20:00",closed_day:+$("sDay").value,theme:(document.querySelector("input[name=thm]:checked")||{}).value||"madgicx",zones:(syncZones(),ZN.filter(function(z){return z.pins}).map(function(z){return{name:z.name.slice(0,40),pins:z.pins.replace(/[^0-9*,]/g,""),fee:num(z.fee)||0}}))};
  if(c.maps_link&&!/^https:\/\//.test(c.maps_link)){toast("The map link should start with https://");return}
  if(c.combo_on&&!c.combo_price){toast("Enter the combo price");return}
  if(c.upi&&!/^[\w.\-]{2,}@[A-Za-z]{2,}$/.test(c.upi)){toast("That UPI ID does not look right");return}
  wait(true);rpc("pa_save_config",{p_pin:PIN,c:c}).then(loadAdmin).then(function(){wait(false);toast("Settings saved")}).catch(fail);break;
 case "savePin":var np=$("sPin").value.trim();if(!/^\d{6,8}$/.test(np)){toast("Use a 6 to 8 digit PIN");return}
  wait(true);rpc("pa_change_pin",{p_pin:PIN,p_new:np}).then(function(){PIN=np;wait(false);$("sPin").value="";toast("PIN updated")}).catch(fail);break}
}

/* ---------- inputs ---------- */
document.addEventListener("input",function(e){var t=e.target;
 if(t.id==="csInput"){var nm=t.value.trim().toUpperCase()||"YOUR NAME";var e=$("csName");if(e)e.textContent=nm;var o=$("csOrder");if(o){var wa2=phoneDigits(CFG.wa)||"917827787117";o.href="https://wa.me/"+wa2+"?text="+encodeURIComponent("Hi PrintAura, I want a Key Chain (₹199) with name: "+nm)}return}
 if(t.id==="q"){q=t.value;$("grid").innerHTML=gridHTML();return}
 if(t.id==="cPin"){pinMsg();$("sum").innerHTML=sumHTML();return}
 if(t.id==="fText"){drawPreview();return}
 if(["cKg","cKwh","cWatt","cMar","cLab","cG","cH"].indexOf(t.id)>-1)calcOut()});
document.addEventListener("keydown",function(e){var el=e.target;if((e.key==="Enter"||e.key===" ")&&el.classList&&el.classList.contains("pc")){e.preventDefault();openProduct(el.dataset.id)}});
document.addEventListener("change",function(e){
 var t=e.target;
 if(t.name==="thm"){applyTheme(t.value);return}
 if(t.name==="dl"){var pk=t.value==="pickup";$("addrBox").classList.toggle("hide",pk);$("pickBox").classList.toggle("hide",!pk);$("sum").innerHTML=sumHTML();return}
 if(t.id==="cGift"){$("giftBox").classList.toggle("hide",!t.checked);$("sum").innerHTML=sumHTML();return}
 if(t.id==="sort"){sort=t.value;$("grid").innerHTML=gridHTML();return}
 if(t.id==="rm"){RM=t.value;render();return}
 if(t.dataset&&t.dataset.a==="status"){updOrder(t.dataset.id,{status:t.value},"Status updated");return}
 if(t.dataset&&t.dataset.a==="mEvery"){T.maint.forEach(function(m){if(m.id===t.dataset.id)m.every=Math.max(1,parseInt(t.value)||30)});saveT();render();return}
 if(!t.files||!t.files.length)return;
 var files=[].slice.call(t.files);
 if(t.id==="eCam"||t.id==="eGal"){var room=MAXP-ED.images.length;if(room<1){toast("You can add up to "+MAXP+" photos");return}
  uploadFiles(files.slice(0,room),1100,function(id){ED.images.push(id);drawEdPhotos()}).then(function(){if(files.length>room)toast("Only "+room+" more photo"+(room===1?"":"s")+" could be added")}).catch(fail);return}
 if(t.id==="rCam"||t.id==="rGal"){uploadFiles(files.slice(0,1),1000,function(id){RV.image=id;drawRevPhoto()}).catch(fail);return}
 if(t.id==="hGal"){uploadFiles(files.slice(0,1),1400,function(id){HERO=id;var s=imgSrc(id);$("hPh").innerHTML='<div class="th"><img src="'+esc(s)+'" alt=""><button data-a="hRm" aria-label="Remove photo">×</button></div>'}).catch(fail);return}
 if(t.id==="uCam"||t.id==="uGal"){var ul=3-CU.photos.length,ufs=files.slice(0,Math.max(0,ul));if(!ufs.length){toast(L("You can send up to 3 photos per order"));return}wait(true,L("Adding photo…"));ufs.reduce(function(pp,f){return pp.then(function(){return compress(f,1200,.78).then(function(dd){CU.photos.push(dd);drawCuPhotos()})})},Promise.resolve()).then(function(){wait(false)}).catch(function(){wait(false);toast(L("That photo could not be added"))});return}
 if(t.id==="cCam"||t.id==="cGal"){var left=MAXC-cartPhotoCount()-cur.photos.length,fs=files.slice(0,Math.max(0,left));
  if(!fs.length){toast("You can send up to "+MAXC+" photos per order");return}
  wait(true,L("Adding photo…"));fs.reduce(function(p,f){return p.then(function(){return compress(f,1200,.78).then(function(d){cur.photos.push(d);drawCustPhotos()})})},Promise.resolve()).then(function(){wait(false)}).catch(function(){wait(false);toast(L("That photo could not be added"))})}
});

/* ---------- start ---------- */
function loadShop(){failed=false;loaded=false;render();
 Promise.all([get("pa_config?id=eq.1&select=*"),get("pa_products?select=*&order=sort.asc,updated_at.asc"),get("pa_reviews?select=*&order=created_at.desc&limit=12")]).then(function(r){
  CFG=Object.assign(CFG,r[0][0]||{});applyTheme("madgicx");PRODUCTS=r[1];
  var CAT=window.PA_CATALOG||{};if(!CFG.wa&&CAT.wa)CFG.wa=CAT.wa;
  if((CAT.cats||[]).length)CFG.cats=CAT.cats.slice();
  var catIds={},catNames={};(CAT.products||[]).forEach(function(sp){catIds[sp.id]=1;catNames[String(sp.name).toLowerCase()]=1});
  PRODUCTS=PRODUCTS.filter(function(p){return catIds[p.id]||catNames[String(p.name).toLowerCase()]||!/^aura\b/i.test(String(p.name||"").trim())});
  (CAT.products||[]).forEach(function(sp){var ex=null;PRODUCTS.forEach(function(p){if(p.id===sp.id||String(p.name).toLowerCase()===String(sp.name).toLowerCase())ex=p});
   if(ex){["cat","descr","price","old_price","tag","variants","need_model","text_label","preview","var_label","sort"].forEach(function(k){if(sp[k]!==""&&sp[k]!=null&&!(Array.isArray(sp[k])&&!sp[k].length))ex[k]=sp[k]});if(!(ex.images||[]).length&&sp.images)ex.images=sp.images}
   else PRODUCTS.push(sp)});
  var seen={};PRODUCTS=PRODUCTS.filter(function(p){var k=String(p.name).toLowerCase();if(seen[k])return false;seen[k]=1;return true});
  PRODUCTS.sort(function(a,b){return (a.sort==null?999:a.sort)-(b.sort==null?999:b.sort)});REVIEWS=r[2];var ids=[CFG.hero_image];PRODUCTS.forEach(function(p){ids=ids.concat(p.images||[])});REVIEWS.forEach(function(x){ids.push(x.image)});
  loaded=true;render();return fetchImages(ids)}).then(function(){if(mode==="shop")render();var m=/^#p=(.+)$/.exec(location.hash),rv=/^#review=([0-9A-Fa-f]{6})$/.exec(location.hash);if(m&&mode==="shop")openProduct(decodeURIComponent(m[1]));else if(rv&&mode==="shop")reviewSheet(rv[1].toUpperCase())}).catch(function(){loaded=true;failed=true;render()})}
loadShop();
if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").catch(function(){});
})();
