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
var ERR={bad_pin:"Incorrect PIN",locked:"Too many wrong tries. Wait 15 minutes",no_pin:"Set up a PIN first",pin_format:"Use a 6 to 8 digit PIN",pin_exists:"A PIN is already set. Log in instead",bad_image:"That photo could not be saved",busy:"Too many orders right now. Try again in a few minutes",bad_order:"Please check your order details",bad_phone:"Please enter a 10-digit phone number",too_many_photos:"You can send up to 3 photos per order",bad_coupon:"This coupon code is not valid",coupon_min:"Add more items to use this coupon",track_input:"Enter the order number and your phone number",track_none:"No order found. Check the order number and phone number"};

/* ---------- helpers ---------- */
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function $(id){return document.getElementById(id)}
var tt;function toast(m){var t=$("toast");t.textContent=m;t.classList.add("on");clearTimeout(tt);tt=setTimeout(function(){t.classList.remove("on")},2800)}
function num(p){var n=parseFloat(String(p==null?"":p).replace(/[^0-9.]/g,""));return isNaN(n)?null:n}
function money(n){return "₹"+Math.round(n).toLocaleString("en-IN")}
function lsGet(k){try{var r=localStorage.getItem(k);return r?JSON.parse(r):null}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function errMsg(e){return ERR[e]||"Something went wrong. Please check your internet and try again"}
function clone(x){return JSON.parse(JSON.stringify(x))}
function ref(id){return String(id||"").slice(0,6).toUpperCase()}
function phoneDigits(p){var d=String(p||"").replace(/\D/g,"");if(d.length===10)d="91"+d;return d}
function dateStr(t){return new Date(t).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}

/* owner's device-only tools */
var T=lsGet(KEY)||{};
if(!T.maint)T.maint=[{id:"m1",name:"Y-axis rail lubrication",every:30,last:""},{id:"m2",name:"Nozzle and hotend check",every:60,last:""},{id:"m3",name:"Build plate clean (IPA)",every:7,last:""}];
if(!T.calc)T.calc={kg:"",kwh:"",watt:"",labour:"",margin:""};
function saveT(){lsSet(KEY,T)}

/* ---------- api ---------- */
function hdr(){return{"apikey":SBKEY,"Authorization":"Bearer "+SBKEY,"Content-Type":"application/json"}}
function withTimeout(p,ms){return Promise.race([p,new Promise(function(_,no){setTimeout(function(){no(new Error("network"))},ms)})])}
function get(path){return withTimeout(fetch(SB+"/rest/v1/"+path,{headers:hdr()}),15000).then(function(r){if(!r.ok)throw new Error("network");return r.json()})}
function rpc(fn,args){return withTimeout(fetch(SB+"/rest/v1/rpc/"+fn,{method:"POST",headers:hdr(),body:JSON.stringify(args||{})}),40000).then(function(r){if(!r.ok)throw new Error("network");return r.json()}).then(function(r){if(r&&r.err){var e=new Error(r.err);e.data=r;throw e}return r})}

/* ---------- images ---------- */
var IMGS={};
function isId(i){return /^[0-9a-f-]{36}$/.test(i||"")}
function imgSrc(id){var d=IMGS[id];return d&&d.indexOf("data:image/")===0?d:""}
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
function fail(e){wait(false);var m=e&&e.message;toast(errMsg(m));if(m==="bad_pin"||m==="locked"){logout(true)}}

/* ---------- render ---------- */
function render(){
 var a=$("app"),bar=$("bar"),n=cart.reduce(function(s,i){return s+i.qty},0);
 $("hAct").textContent=mode==="shop"?"Admin":"Shop";
 $("hAct").dataset.a=mode==="shop"?"toAdmin":"toShop";
 var d=$("hDot");if(A&&lastUnseen){d.textContent=lastUnseen;d.classList.remove("hide")}else d.classList.add("hide");
 if(mode==="shop"){a.innerHTML=shopHTML();
  if(n){bar.classList.remove("hide");$("barBtn").innerHTML="<span>Your order ("+n+")</span><span>Review →</span>"}else bar.classList.add("hide")}
 else{bar.classList.add("hide");a.innerHTML=A?adminHTML():pinHTML()}
 var wa=phoneDigits(CFG.wa),f=$("fwa");
 if(mode==="shop"&&wa){f.href="https://wa.me/"+wa+"?text="+encodeURIComponent("Hi PrintAura, I have a question.");f.classList.remove("hide");f.classList.toggle("low",!n)}else f.classList.add("hide");
}
function cover(p){for(var i=0;i<(p.images||[]).length;i++){var s=imgSrc(p.images[i]);if(s)return s}return""}
function priceHTML(p){var pr=num(p.price),op=num(p.old_price);if(pr===null)return'<div class="pr req">Price on request</div>';return'<div class="pr">'+money(pr)+(op&&op>pr?'<s>'+money(op)+'</s>':'')+'</div>'}
function shopHTML(){
 var hi=imgSrc(CFG.hero_image);
 var h='<div class="hero'+(hi?' img':'')+'"><div class="tx"><small>Personalised 3D printing · Delhi NCR</small><h1>'+esc(CFG.hero_title||"Gifts with your name on them")+'</h1><p>'+esc(CFG.hero_sub||"Keychains, phone covers, nameplates and décor, printed to order with your text and colours.")+'</p><button class="btn auto" data-a="scroll">Explore the collection</button></div>'+(hi?'<div class="pic"><img src="'+esc(hi)+'" alt=""></div>':'')+'</div>';
 h+='<div class="trust"><span><b>Made to order</b> in Delhi</span><span><b>Your text</b>, your colours</span><span><b>UPI</b>'+(CFG.cod?' or cash on delivery':'')+'</span></div>';
 h+='<div class="sec" id="prods"><h2>The collection</h2><button class="mut" data-a="track" style="text-decoration:underline">Track my order</button></div>';
 if(!loaded)return h+'<div class="card mut" style="text-align:center">Loading the collection…</div>'+footer();
 if(failed)return h+'<div class="card" style="text-align:center"><div class="mut">Could not load the shop. Check your internet.</div><button class="btn sm ghost auto" style="margin-top:10px" data-a="reload">Try again</button></div>'+footer();
 var cats=CFG.cats||[];if(cat!=="All"&&cats.indexOf(cat)<0)cat="All";
 h+='<div class="tools"><input id="q" type="search" placeholder="Search products" value="'+esc(q)+'" aria-label="Search products"><select id="sort" aria-label="Sort"><option value="">Featured</option><option value="lo"'+(sort==="lo"?" selected":"")+'>Price: low to high</option><option value="hi"'+(sort==="hi"?" selected":"")+'>Price: high to low</option><option value="new"'+(sort==="new"?" selected":"")+'>Newest</option></select></div>';
 h+='<div class="chips">';["All"].concat(cats).forEach(function(c){h+='<button class="chip'+(c===cat?" on":"")+'" data-a="cat" data-c="'+esc(c)+'">'+esc(c)+'</button>'});
 h+='</div><div class="grid" id="grid">'+gridHTML()+'</div>';
 if(REVIEWS.length){h+='<div class="sec"><h2>Happy customers</h2></div><div class="revs">'+REVIEWS.map(function(r){var s=imgSrc(r.image);return'<div class="rev">'+(s?'<img src="'+esc(s)+'" alt="Photo from '+esc(r.name)+'" loading="lazy">':'')+'<div class="b"><div class="stars" aria-label="'+r.rating+' out of 5">'+"★★★★★".slice(0,r.rating)+'<span style="color:var(--line)">'+"★★★★★".slice(r.rating)+'</span></div><b style="font-size:14px">'+esc(r.name)+'</b><p>'+esc(r.body)+'</p></div></div>'}).join("")+'</div>'}
 return h+footer()}
function gridHTML(){
 var ql=q.trim().toLowerCase();
 var list=PRODUCTS.filter(function(p){return p.on_show!==false&&(cat==="All"||p.cat===cat)&&(!ql||(p.name+" "+p.descr+" "+p.cat).toLowerCase().indexOf(ql)>-1)});
 if(sort==="lo"||sort==="hi"){var big=sort==="lo"?1e9:-1;list.sort(function(a,b){var x=num(a.price),y=num(b.price);x=x===null?big:x;y=y===null?big:y;return sort==="lo"?x-y:y-x})}
 if(sort==="new")list.sort(function(a,b){return new Date(b.updated_at)-new Date(a.updated_at)});
 if(!list.length)return'<div class="empty">'+(ql?"No products match \u201c"+esc(q)+"\u201d.":"Nothing in this category yet.")+'</div>';
 return list.map(function(p){var src=cover(p),n=(p.images||[]).length;
  return'<div class="pc" data-a="open" data-id="'+esc(p.id)+'" role="button" tabindex="0" aria-label="'+esc(p.name)+'"><div class="im">'+(src?'<img src="'+esc(src)+'" alt="" loading="lazy">':esc(p.icon||"🎁"))+(p.tag?'<span class="tag '+esc(p.tag)+'">'+esc(p.tag)+'</span>':'')+(n>1?'<span class="cnt">1/'+n+'</span>':'')+'</div><div class="b"><h3>'+esc(p.name)+'</h3>'+priceHTML(p)+'</div></div>'}).join("")}
function footer(){return'<footer>PrintAura · Delhi NCR<br>Every piece is printed to order.<br><button data-a="track">Track my order</button> · <button data-a="toAdmin">Owner login</button></footer>'}

/* ---------- live preview ---------- */
function fit(t,max){t=t||"Your name";var s=Math.min(max,Math.floor(max*9/Math.max(6,t.length)));return Math.max(14,s)}
function previewSVG(kind,text,color){
 var col=(COLORS.filter(function(c){return c[0]===color})[0]||COLORS[0])[1],ink=DARK[color]?"#ffffff":"#26215c",t=esc(text||"Your name");
 if(kind==="keychain")return'<svg viewBox="0 0 300 150" role="img" aria-label="Keychain preview"><rect x="20" y="25" width="260" height="100" rx="26" fill="'+col+'" stroke="#c9c5d8" stroke-width="2"/><circle cx="52" cy="75" r="10" fill="#f5f3fa" stroke="#c9c5d8" stroke-width="2"/><text x="166" y="86" text-anchor="middle" font-family="Inter,Arial" font-weight="800" font-size="'+fit(text,34)+'" fill="'+ink+'">'+t+'</text></svg>';
 if(kind==="cover")return'<svg viewBox="0 0 300 300" role="img" aria-label="Phone cover preview"><rect x="85" y="10" width="130" height="280" rx="26" fill="'+col+'" stroke="#c9c5d8" stroke-width="2"/><rect x="100" y="24" width="52" height="58" rx="14" fill="none" stroke="'+ink+'" stroke-opacity=".35" stroke-width="3"/><text x="150" y="210" text-anchor="middle" font-family="Inter,Arial" font-weight="800" font-size="'+fit(text,26)+'" fill="'+ink+'" transform="rotate(-90 150 200)">'+t+'</text></svg>';
 if(kind==="plate")return'<svg viewBox="0 0 300 160" role="img" aria-label="Nameplate preview"><polygon points="40,120 260,120 280,150 20,150" fill="#d1cde0"/><rect x="30" y="30" width="240" height="92" rx="10" fill="'+col+'" stroke="#c9c5d8" stroke-width="2"/><text x="150" y="88" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="'+fit(text,32)+'" fill="'+ink+'">'+t+'</text></svg>';
 if(kind==="sign")return'<svg viewBox="0 0 300 130" role="img" aria-label="Wall sign preview"><rect x="8" y="20" width="284" height="90" rx="8" fill="'+col+'" stroke="#c9c5d8" stroke-width="2"/><circle cx="24" cy="36" r="4" fill="#bdb8cc"/><circle cx="276" cy="36" r="4" fill="#bdb8cc"/><text x="150" y="78" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="'+fit(text,34)+'" fill="'+ink+'">'+t+'</text></svg>';
 return""}
function drawPreview(){var b=$("pv");if(!b||!cur)return;b.innerHTML=previewSVG(cur.p.preview,($("fText")||{}).value,cur.color)}

/* ---------- product sheet ---------- */
var cur=null;
function gallery(imgs,icon){
 var srcs=(imgs||[]).map(imgSrc).filter(Boolean);
 if(!srcs.length)return'<div class="ph">'+esc(icon||"🎁")+'</div>';
 var h='<div class="gal"><div class="gtrack" id="gtrack">'+srcs.map(function(s,i){return'<img src="'+esc(s)+'" alt="Photo '+(i+1)+'">'}).join("")+'</div>';
 if(srcs.length>1)h+='<button class="gnav l" data-a="gal" data-d="-1" aria-label="Previous photo">‹</button><button class="gnav r" data-a="gal" data-d="1" aria-label="Next photo">›</button><div class="dots" id="gdots">'+srcs.map(function(_,i){return'<i class="'+(i?"":"on")+'"></i>'}).join("")+'</div>';
 return h+'</div>'}
function openProduct(id){
 var p=PRODUCTS.filter(function(x){return x.id===id})[0];if(!p)return;
 cur={p:p,color:"White",qty:1,photos:[]};
 var h='<div class="top"><h2>'+esc(p.name)+'</h2><button class="x" data-a="close" aria-label="Close">×</button></div>'+gallery(p.images,p.icon);
 h+=(p.tag?'<span class="badge s-Printing" style="margin-bottom:6px">'+esc(p.tag)+'</span>':'')+'<div class="mut" style="font-size:14px">'+esc(p.descr)+'</div><div style="margin-top:6px">'+priceHTML(p)+'</div>';
 if(p.need_model)h+='<label for="fModel">Phone model *</label><input id="fModel" placeholder="e.g. iPhone 17 Pro, Redmi Note 13">';
 h+='<label for="fText">'+esc(p.text_label||"Text to print")+' *</label><input id="fText" maxlength="40" placeholder="Type here">';
 h+='<label>Colour</label><div class="sw" id="sw">';
 COLORS.forEach(function(c){h+='<button style="background:'+c[1]+'" data-a="color" data-c="'+c[0]+'" class="'+(c[0]==="White"?"on":"")+'" aria-label="'+c[0]+'" aria-pressed="'+(c[0]==="White")+'"></button>'});
 h+='</div><div class="mut" id="cname" style="margin-top:6px">Colour: White</div>';
 if(p.preview&&p.preview!=="none")h+='<div class="prev"><div id="pv"></div><div class="mut">Preview only. The final print may look slightly different.</div></div>';
 h+='<label>Quantity</label><div class="qty"><button data-a="q-" aria-label="Less">−</button><span id="qv">1</span><button data-a="q+" aria-label="More">+</button></div>';
 h+='<label>Your photo (optional)</label><div class="mut">For photo lamps, frames or your own design. Up to '+MAXC+' photos per order.</div><div class="thumbs" id="cPh"></div><div class="row"><button class="btn sm ghost" data-a="pick" data-t="cCam">Take photo</button><button class="btn sm ghost" data-a="pick" data-t="cGal">From gallery</button></div><input type="file" id="cCam" accept="image/*" capture="environment" class="hide"><input type="file" id="cGal" accept="image/*" multiple class="hide">';
 h+='<label for="fNote">Anything else? (size, design, deadline)</label><textarea id="fNote" rows="2" placeholder="Optional"></textarea>';
 h+='<div style="margin-top:18px"><button class="btn" data-a="add">Add to order</button></div>';
 openSheet(h);drawPreview();
 var tr=$("gtrack");if(tr)tr.addEventListener("scroll",function(){var i=Math.round(tr.scrollLeft/tr.clientWidth);[].forEach.call(document.querySelectorAll("#gdots i"),function(d,k){d.classList.toggle("on",k===i)})},{passive:true})}
function cartPhotoCount(){return cart.reduce(function(s,i){return s+(i.photos||[]).length},0)}
function drawCustPhotos(){var b=$("cPh");if(!b)return;b.innerHTML=cur.photos.map(function(d,i){return'<div class="th"><img src="'+esc(d)+'" alt=""><button data-a="cRm" data-i="'+i+'" aria-label="Remove photo">×</button></div>'}).join("")}

/* ---------- checkout ---------- */
var CO={coupon:"",discount:0};
function subtotal(){var s=0;for(var i=0;i<cart.length;i++){var p=num(cart[i].price);if(p===null)return null;s+=p*cart[i].qty}return s}
function feeFor(sub){if(sub===null)return 0;var f=num(CFG.fee)||0,fa=num(CFG.free_above)||0;return fa&&sub-CO.discount>=fa?0:f}
function sumHTML(){var s=subtotal();if(s===null)return'<div class="note">Some items are priced after we review your design. We will confirm the final price with you.</div>';
 var f=feeFor(s),t=s-CO.discount+f,fa=num(CFG.free_above)||0;
 return'<div class="sum"><div><span>Items</span><span>'+money(s)+'</span></div>'+(CO.discount?'<div style="color:var(--ok)"><span>Coupon '+esc(CO.coupon)+'</span><span>−'+money(CO.discount)+'</span></div>':'')+'<div><span>Delivery</span><span>'+(f?money(f):"Free")+'</span></div><div class="big"><span>Total</span><span>'+money(t)+'</span></div>'+(f&&fa?'<div class="mut">Free delivery on orders above '+money(fa)+'</div>':'')+'</div>'}
function checkout(){
 var h='<div class="top"><h2>Your order</h2><button class="x" data-a="close" aria-label="Close">×</button></div>';
 cart.forEach(function(i,k){h+='<div class="line"><div class="t"><b>'+esc(i.name)+' × '+i.qty+'</b>'+(i.model?'Phone model: '+esc(i.model)+'<br>':'')+'Text: '+esc(i.text)+'<br>Colour: '+esc(i.color)+(i.note?'<br>Note: '+esc(i.note):'')+((i.photos||[]).length?'<br>Photos: '+i.photos.length:'')+'</div><button class="rm" data-a="rm" data-k="'+k+'" aria-label="Remove '+esc(i.name)+'">×</button></div>'});
 var s=subtotal();
 if(s!==null)h+='<label for="cCoupon">Coupon code</label><div class="row" style="margin-top:0"><input id="cCoupon" value="'+esc(CO.coupon)+'" placeholder="e.g. FIRST10" style="flex:3;text-transform:uppercase"><button class="btn sm ghost" data-a="coupon" style="flex:1">Apply</button></div><div class="err" id="cpErr" aria-live="polite"></div>';
 h+='<div id="sum">'+sumHTML()+'</div>';
 h+='<label for="cName">Your name *</label><input id="cName" autocomplete="name"><label for="cPhone">Phone number *</label><input id="cPhone" inputmode="tel" autocomplete="tel" placeholder="10-digit mobile number">';
 h+='<label for="cAddr">Delivery address</label><textarea id="cAddr" rows="2" autocomplete="street-address" placeholder="House, street, area"></textarea><div class="row" style="margin-top:0"><div><label for="cCity">City</label><input id="cCity" placeholder="e.g. Najafgarh"></div><div><label for="cPin">Pincode</label><input id="cPin" inputmode="numeric" maxlength="6" autocomplete="postal-code"></div></div>';
 h+='<label>Payment</label><div class="seg">'+(CFG.upi?'<label><input type="radio" name="pay" value="UPI" checked> Pay by UPI</label>':'')+(CFG.cod?'<label><input type="radio" name="pay" value="COD"'+(CFG.upi?'':' checked')+'> Cash on delivery</label>':'')+(!CFG.upi&&!CFG.cod?'<label><input type="radio" name="pay" value="Later" checked> Decide later</label>':'')+'</div>';
 h+='<label for="cNotes">Order notes</label><textarea id="cNotes" rows="2"></textarea>';
 h+='<div style="display:grid;gap:10px;margin-top:16px"><button class="btn" data-a="send" data-s="App">Place order</button>'+(CFG.wa?'<button class="btn wa" data-a="send" data-s="WhatsApp">Place order and chat on WhatsApp</button>':'')+(CFG.ig?'<button class="btn ghost" data-a="send" data-s="Instagram DM">Place order and message on Instagram</button>':'')+'</div>';
 h+='<div class="note">Your order and photos reach us directly. We will call or message you to confirm.</div>';
 openSheet(h)}
function applyCoupon(){var code=$("cCoupon").value.trim().toUpperCase(),e=$("cpErr");e.textContent="";
 if(!code){CO={coupon:"",discount:0};$("sum").innerHTML=sumHTML();return}
 wait(true,"Checking coupon…");rpc("pa_coupon",{p_code:code,p_subtotal:subtotal()}).then(function(r){wait(false);CO={coupon:r.code,discount:+r.discount};$("sum").innerHTML=sumHTML();toast("Coupon applied")})
 .catch(function(x){wait(false);CO={coupon:"",discount:0};$("sum").innerHTML=sumHTML();e.textContent=x.message==="coupon_min"?"Add items worth "+money(x.data.min)+" or more to use this coupon":errMsg(x.message)})}
function lineText(i,n){var t=n+") "+i.name+" x"+i.qty;if(i.model)t+="\n   Phone model: "+i.model;if(i.text)t+="\n   Text: "+i.text;t+="\n   Colour: "+i.color;if(i.note)t+="\n   Note: "+i.note;if(i.photoCount)t+="\n   Photos: "+i.photoCount+" (sent in the app)";return t}
function orderText(o){var t="*PrintAura order "+o.ref+"*\nName: "+o.customer+"\nPhone: "+o.phone+"\n";if(o.address||o.city)t+="Address: "+[o.address,o.city,o.pincode].filter(Boolean).join(", ")+"\n";
 t+="Payment: "+o.pay+"\n\n"+o.items.map(function(i,k){return lineText(i,k+1)}).join("\n\n");if(o.total!=null)t+="\n\nTotal: "+money(o.total);if(o.notes)t+="\n\nNote: "+o.notes;return t}
function sendOrder(src){
 if(busy)return;var name=$("cName").value.trim(),ph=$("cPhone").value.trim();
 if(!name){toast("Please enter your name");$("cName").focus();return}
 if(ph.replace(/\D/g,"").length<10){toast("Please enter a 10-digit phone number");$("cPhone").focus();return}
 var pay=(document.querySelector("input[name=pay]:checked")||{}).value||"";
 var o={customer:name,phone:ph,address:$("cAddr").value.trim(),city:$("cCity").value.trim(),pincode:$("cPin").value.trim(),notes:$("cNotes").value.trim(),pay:pay,coupon:CO.coupon,source:src,
  items:cart.map(function(i){return{pid:i.pid,name:i.name,qty:i.qty,text:i.text,model:i.model,color:i.color,note:i.note,photoCount:(i.photos||[]).length}})};
 var photos=[];cart.forEach(function(i){photos=photos.concat(i.photos||[])});
 wait(true,photos.length?"Sending your photos…":"Placing your order…");
 rpc("pa_place_order",{o:o,photos:photos}).then(function(r){wait(false);o.ref=ref(r.id);o.total=r.total;cart=[];saveCart();CO={coupon:"",discount:0};render();doneSheet(o,src)}).catch(fail)}
function upiLink(o){return"upi://pay?pa="+encodeURIComponent(CFG.upi)+"&pn="+encodeURIComponent(CFG.upi_name||"PrintAura")+"&am="+Math.round(o.total)+"&cu=INR&tn="+encodeURIComponent("PrintAura order "+o.ref)}
function doneSheet(o,src){
 var txt=orderText(o),wa=phoneDigits(CFG.wa),ig=(CFG.ig||"").replace(/[^A-Za-z0-9._]/g,"");window.__otext=txt.replace(/\*/g,"");
 var h='<div class="top"><h2>Order received</h2><button class="x" data-a="close" aria-label="Close">×</button></div>';
 h+='<div style="font-size:15px">Thank you, '+esc(o.customer)+'. Your order number is <b>'+esc(o.ref)+'</b>.</div><div class="mut" style="margin-top:4px">Save it to track your order. We will contact you to confirm the design'+(o.total==null?' and price':'')+'.</div>';
 var canPay=o.pay==="UPI"&&CFG.upi&&o.total!=null&&o.total>0;
 if(canPay)h+='<div class="card" style="margin-top:14px;text-align:center"><h4>Pay '+money(o.total)+' by UPI</h4><div class="qr" id="qr"></div><div class="mut">Scan with any UPI app, or tap below on your phone.</div><a class="btn" style="margin-top:10px" href="'+esc(upiLink(o))+'">Pay with UPI app</a><div class="mut" style="margin-top:8px">UPI ID: '+esc(CFG.upi)+'</div></div>';
 else if(o.pay==="UPI"&&o.total==null)h+='<div class="note">We will send you the UPI payment details once the price is confirmed.</div>';
 h+='<div style="display:grid;gap:10px;margin-top:14px">';
 if(src==="WhatsApp"&&wa)h+='<a class="btn wa" href="https://wa.me/'+wa+'?text='+encodeURIComponent(txt)+'" target="_blank" rel="noopener">Open WhatsApp and send</a>';
 if(src==="Instagram DM"){h+='<button class="btn soft" data-a="copyOrder">Copy order text</button>';if(ig)h+='<a class="btn ghost" href="https://ig.me/m/'+ig+'" target="_blank" rel="noopener">Open Instagram DM</a>'}
 h+='<button class="btn ghost" data-a="close">Back to the shop</button></div>';
 openSheet(h);
 if(canPay&&window.QRCode){try{new QRCode($("qr"),{text:upiLink(o),width:190,height:190,colorDark:"#1c1a24",colorLight:"#ffffff"})}catch(e){}}}

/* ---------- tracking ---------- */
function trackSheet(){openSheet('<div class="top"><h2>Track my order</h2><button class="x" data-a="close" aria-label="Close">×</button></div><label for="tRef">Order number</label><input id="tRef" maxlength="6" placeholder="e.g. 0525B4" style="text-transform:uppercase"><label for="tPh">Phone number used for the order</label><input id="tPh" inputmode="tel"><div style="margin-top:14px"><button class="btn" data-a="doTrack">Check status</button></div><div id="tOut" aria-live="polite"></div>')}
function doTrack(){var r=$("tRef").value.trim(),p=$("tPh").value.trim();wait(true,"Checking…");
 rpc("pa_track",{p_ref:r,p_phone:p}).then(function(x){wait(false);var steps=["New","Printing","Ready","Delivered"],i=steps.indexOf(x.status);
  $("tOut").innerHTML='<div class="card" style="margin-top:14px"><div style="display:flex;justify-content:space-between"><h4>Order '+esc(r.toUpperCase())+'</h4><span class="badge s-'+esc(x.status)+'">'+esc(x.status==="New"?"Received":x.status)+'</span></div><div class="mut">Placed '+dateStr(x.ts)+'</div><div class="mut" style="margin-top:6px">'+(x.items||[]).map(function(it){return esc(it.name)+" × "+esc(it.qty)}).join(", ")+'</div>'+
  (x.status==="Cancelled"?'':'<ol class="steps">'+steps.map(function(s,k){return'<li class="'+(k<i?"done":k===i?"now":"")+'"><i>'+(k<=i?"✓":"")+'</i>'+(s==="New"?"Order received":s==="Ready"?"Ready for delivery":s)+'</li>'}).join("")+'</ol>')+(x.total!=null?'<div class="mut" style="margin-top:6px">Total '+money(x.total)+' · '+(x.paid?"Paid":"Payment pending")+'</div>':'')+'</div>'}).catch(function(e){wait(false);$("tOut").innerHTML='<div class="err" style="margin-top:10px">'+esc(errMsg(e.message))+'</div>'})}

/* ---------- admin ---------- */
var hasPin=null;
function pinHTML(){
 if(hasPin===null){rpc("pa_has_pin").then(function(v){hasPin=!!v;render()}).catch(function(){hasPin=true;render()});return'<div class="card mut" style="margin-top:24px">Checking…</div>'}
 var first=!hasPin;
 return'<div class="card" style="margin-top:24px"><h4>'+(first?"Create admin PIN":"Admin login")+'</h4><div class="mut">'+(first?"Choose a 6 to 8 digit PIN. Only you and bhabhi ji should know it.":"Enter your PIN.")+'</div><label for="pin">PIN</label><input id="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off"><div style="margin-top:14px"><button class="btn" data-a="pin">'+(first?"Set PIN":"Log in")+'</button></div></div>'}
function loadAdmin(){return rpc("pa_admin_get",{p_pin:PIN}).then(function(r){A=r;CFG=Object.assign(CFG,r.config);PRODUCTS=r.products.filter(function(p){return p.on_show!==false});lastUnseen=r.orders.filter(function(o){return!o.seen}).length;
 var ids=[CFG.hero_image];r.products.forEach(function(p){ids=ids.concat(p.images||[])});r.reviews.forEach(function(x){ids.push(x.image)});return fetchImages(ids)}).then(render)}
function login(pin){wait(true,"Logging in…");PIN=pin;loadAdmin().then(function(){wait(false);startPoll()}).catch(function(e){PIN="";fail(e)})}
function logout(silent){A=null;PIN="";stopPoll();lastUnseen=0;if(!silent){mode="shop";toast("Logged out")}render()}
function beep(){try{var c=new(window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=880;g.gain.setValueAtTime(.2,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.6);o.start();o.stop(c.currentTime+.6)}catch(e){}}
function startPoll(){stopPoll();poll=setInterval(function(){if(!PIN||document.hidden)return;rpc("pa_unseen",{p_pin:PIN}).then(function(r){if(r.n>lastUnseen){beep();toast("New order received");lastUnseen=r.n;if(mode==="admin"&&tab==="orders"){loadAdmin()}else render()}}).catch(function(){})},30000)}
function stopPoll(){if(poll)clearInterval(poll);poll=null}
function lowFil(){return(A.filament||[]).filter(function(f){return+f.grams<=+f.alert_at})}
function adminHTML(){
 var c=function(s){return A.orders.filter(function(o){return o.status===s}).length};
 var h='<div class="stats"><div class="st"><b>'+c("New")+'</b><span>New</span></div><div class="st"><b>'+c("Printing")+'</b><span>Printing</span></div><div class="st"><b>'+c("Ready")+'</b><span>Ready</span></div><div class="st"><b>'+A.orders.filter(function(o){return o.status!=="Cancelled"&&!o.paid&&(o.final_price||o.total)}).length+'</b><span>Unpaid</span></div></div>';
 var lf=lowFil();if(lf.length)h+='<div class="alert">Low filament: '+lf.map(function(f){return esc(f.color)+" ("+Math.round(f.grams)+" g)"}).join(", ")+'</div>';
 h+='<div class="tabs">';[["orders","Orders"+(lastUnseen?" ("+lastUnseen+" new)":"")],["queue","Print queue"],["products","Products"],["cats","Categories"],["coupons","Coupons"],["reviews","Reviews"],["filament","Filament"],["report","Profit"],["calc","Pricing"],["maint","Maintenance"],["settings","Settings"]].forEach(function(t){h+='<button class="chip'+(tab===t[0]?" on":"")+'" data-a="tab" data-t="'+t[0]+'">'+t[1]+'</button>'});
 h+='</div>';
 h+=({orders:ordersTab,queue:queueTab,products:productsTab,cats:catsTab,coupons:couponsTab,reviews:reviewsTab,filament:filamentTab,report:reportTab,calc:calcTab,maint:maintTab,settings:settingsTab}[tab]||ordersTab)();
 return h}
function oTotal(o){return o.final_price!=null?+o.final_price:(o.total!=null?+o.total:null)}
function ordersTab(){
 var h='<div class="row" style="margin:4px 0 12px"><button class="btn ghost" data-a="newOrder">+ Add order from DM or call</button><button class="btn ghost auto" data-a="refresh">Refresh</button></div>';
 if(!A.orders.length)return h+'<div class="card mut">No orders yet. New orders from the shop show up here.</div>';
 A.orders.forEach(function(o){var t=oTotal(o);
  h+='<div class="card'+(o.seen?'':' new')+'"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><h4>'+esc(o.customer)+(o.seen?'':' <span class="badge" style="background:var(--pink);color:#fff">New</span>')+'</h4><span class="badge s-'+esc(o.status)+'">'+esc(o.status)+'</span></div><div class="mut">'+dateStr(o.ts)+' · #'+esc(ref(o.id))+(o.source?" · "+esc(o.source):"")+(o.phone?" · "+esc(o.phone):"")+'</div>';
  h+='<div style="margin-top:8px;font-size:13.5px">'+(o.items||[]).map(function(i){return'<b>'+esc(i.name)+'</b> ×'+esc(i.qty)+' — '+esc(i.text||"")+' ('+esc(i.color)+(i.model?", "+esc(i.model):"")+')'+(i.note?'<br><span class="mut">'+esc(i.note)+'</span>':'')}).join("<br>")+'</div>';
  if(o.address||o.city||o.pincode)h+='<div class="mut" style="margin-top:6px">Deliver to: '+esc([o.address,o.city,o.pincode].filter(Boolean).join(", "))+'</div>';
  if((o.photos||[]).length)h+='<div class="thumbs">'+o.photos.map(function(p,k){var s=IMGS["o:"+p];return s?'<a class="th" href="'+esc(s)+'" target="_blank" rel="noopener" download="printaura-'+esc(ref(o.id))+'-'+(k+1)+'.jpg"><img src="'+esc(s)+'" alt="Customer photo '+(k+1)+'"></a>':'<button class="th" data-a="oPhoto" data-id="'+esc(p)+'">Photo '+(k+1)+'</button>'}).join("")+'</div>';
  h+='<div class="mut" style="margin-top:6px">'+(t!=null?"Total "+money(t)+(o.discount>0?" (coupon "+esc(o.coupon)+")":""):"Price not set")+' · '+esc(o.pay||"—")+' · <span class="badge '+(o.paid?"paid":"unpaid")+'">'+(o.paid?"Paid":"Not paid")+'</span></div>';
  if(o.notes)h+='<div class="mut" style="margin-top:4px">Note: '+esc(o.notes)+'</div>';
  h+='<div class="row"><select data-a="status" data-id="'+esc(o.id)+'" aria-label="Status">'+STATUSES.map(function(s){return'<option'+(s===o.status?" selected":"")+'>'+s+'</option>'}).join("")+'</select><button class="btn sm ghost" data-a="editOrder" data-id="'+esc(o.id)+'">Price &amp; payment</button>';
  if(o.phone)h+='<a class="btn sm wa" href="https://wa.me/'+phoneDigits(o.phone)+'?text='+encodeURIComponent("Hello "+o.customer+", this is PrintAura about your order "+ref(o.id)+".")+'" target="_blank" rel="noopener">WhatsApp</a>';
  h+='<button class="btn sm red" data-a="delOrder" data-id="'+esc(o.id)+'">Delete</button></div></div>'});
 if(lastUnseen)setTimeout(function(){rpc("pa_mark_seen",{p_pin:PIN}).then(function(){lastUnseen=0;A.orders.forEach(function(o){o.seen=true});var d=$("hDot");if(d)d.classList.add("hide")}).catch(function(){})},4000);
 return h}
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
function productsTab(){
 var h='<button class="btn ghost" data-a="editProd" data-id="" style="margin:4px 0 12px">+ New product</button>';
 A.products.forEach(function(p){var s=cover(p);h+='<div class="card" style="display:flex;gap:12px;align-items:center"><div class="pt">'+(s?'<img src="'+esc(s)+'" alt="">':esc(p.icon||"🎁"))+'</div><div style="flex:1"><h4>'+esc(p.name)+'</h4><div class="mut">'+esc(p.cat)+" · "+(num(p.price)!==null?money(num(p.price)):"no price")+" · "+(p.images||[]).length+" photo"+((p.images||[]).length===1?"":"s")+(p.tag?" · "+esc(p.tag):"")+(p.on_show!==false?"":" · hidden")+'</div></div><button class="btn sm ghost auto" data-a="editProd" data-id="'+esc(p.id)+'">Edit</button></div>'});
 return h}
var ED=null;
function editProd(id){
 var p=A.products.filter(function(x){return x.id===id})[0]||{id:"",cat:(A.config.cats||["Gifts"])[0],name:"",descr:"",price:"",old_price:"",tag:"",preview:"none",images:[],text_label:"Text to print",need_model:false,on_show:true};
 ED={images:(p.images||[]).slice()};
 var h='<div class="top"><h2>'+(p.id?"Edit product":"New product")+'</h2><button class="x" data-a="close" aria-label="Close">×</button></div><input type="hidden" id="eId" value="'+esc(p.id)+'">'+
 '<label>Photos (up to '+MAXP+'). Tap ★ to make a photo the cover.</label><div class="thumbs big" id="ePh"></div><div class="row"><button class="btn sm ghost" data-a="pick" data-t="eCam">Take photo</button><button class="btn sm ghost" data-a="pick" data-t="eGal">From gallery</button></div><input type="file" id="eCam" accept="image/*" capture="environment" class="hide"><input type="file" id="eGal" accept="image/*" multiple class="hide">'+
 '<label for="eName">Name</label><input id="eName" value="'+esc(p.name)+'"><div class="row" style="margin-top:0"><div><label for="eCat">Category</label><select id="eCat">'+(A.config.cats||[]).map(function(c){return'<option'+(c===p.cat?" selected":"")+'>'+esc(c)+'</option>'}).join("")+'</select></div><div><label for="eTag">Tag</label><select id="eTag">'+TAGS.map(function(t){return'<option value="'+t+'"'+(t===(p.tag||"")?" selected":"")+'>'+(t||"No tag")+'</option>'}).join("")+'</select></div></div>'+
 '<label for="eDesc">Description</label><textarea id="eDesc" rows="2">'+esc(p.descr)+'</textarea><div class="row" style="margin-top:0"><div><label for="ePrice">Price ₹</label><input id="ePrice" inputmode="decimal" value="'+esc(p.price)+'" placeholder="Empty = on request"></div><div><label for="eOld">Old price ₹ (for Sale)</label><input id="eOld" inputmode="decimal" value="'+esc(p.old_price)+'"></div></div>'+
 '<label for="eTL">What to ask the customer</label><input id="eTL" value="'+esc(p.text_label)+'"><label for="ePv">Live preview shape</label><select id="ePv">'+PREVIEWS.map(function(v){return'<option value="'+v[0]+'"'+(v[0]===(p.preview||"none")?" selected":"")+'>'+v[1]+'</option>'}).join("")+'</select>'+
 '<label><input type="checkbox" id="eModel" style="width:auto"'+(p.need_model?" checked":"")+'> Ask for phone model</label><label><input type="checkbox" id="eOn" style="width:auto"'+(p.on_show!==false?" checked":"")+'> Show in shop</label>'+
 '<div class="row" style="margin-top:16px"><button class="btn" data-a="saveProd">Save</button>'+(p.id?'<button class="btn red" data-a="delProd" data-id="'+esc(p.id)+'">Delete</button>':'')+'</div>';
 openSheet(h);drawEdPhotos()}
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
function reviewsTab(){
 var h='<button class="btn ghost" data-a="editRev" data-id="" style="margin:4px 0 12px">+ Add review or photo of finished work</button>';
 if(!(A.reviews||[]).length)h+='<div class="card mut">No reviews yet. Add what customers say, with a photo of the finished piece.</div>';
 (A.reviews||[]).forEach(function(r){var s=imgSrc(r.image);h+='<div class="card" style="display:flex;gap:12px;align-items:center"><div class="pt">'+(s?'<img src="'+esc(s)+'" alt="">':'★')+'</div><div style="flex:1"><h4>'+esc(r.name)+'</h4><div class="mut">'+"★★★★★".slice(0,r.rating)+' · '+esc(String(r.body).slice(0,60))+(r.on_show?"":" · hidden")+'</div></div><button class="btn sm ghost auto" data-a="editRev" data-id="'+esc(r.id)+'">Edit</button></div>'});
 return h}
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
function reportTab(){
 var now=new Date(),opts=[];for(var i=0;i<12;i++){var d=new Date(now.getFullYear(),now.getMonth()-i,1);opts.push([d.getFullYear()+"-"+(d.getMonth()+1),d.toLocaleString("en-IN",{month:"long",year:"numeric"})])}
 if(!RM)RM=opts[0][0];
 var ym=RM.split("-"),list=A.orders.filter(function(o){var d=new Date(o.ts);return d.getFullYear()==ym[0]&&d.getMonth()+1==ym[1]&&o.status!=="Cancelled"});
 var rev=0,cost=0,priced=0,costed=0,paid=0,by={};
 list.forEach(function(o){var t=oTotal(o);if(t!=null){rev+=t;priced++;if(o.paid)paid+=t}if(o.cost!=null){cost+=+o.cost;costed++}(o.items||[]).forEach(function(i){by[i.name]=(by[i.name]||0)+(+i.qty||1)})});
 var top=Object.keys(by).map(function(k){return[k,by[k]]}).sort(function(a,b){return b[1]-a[1]}).slice(0,5),mx=top.length?top[0][1]:1;
 var h='<label for="rm">Month</label><select id="rm" data-a="rmonth">'+opts.map(function(o){return'<option value="'+o[0]+'"'+(o[0]===RM?" selected":"")+'>'+o[1]+'</option>'}).join("")+'</select>';
 h+='<div class="kpi"><div><b>'+money(rev)+'</b><span>Sales</span></div><div><b>'+money(rev-cost)+'</b><span>Profit</span></div><div><b>'+money(cost)+'</b><span>Costs</span></div><div><b>'+list.length+'</b><span>Orders</span></div></div>';
 h+='<div class="mut">'+money(paid)+' received so far. '+(list.length-priced?(list.length-priced)+" order"+(list.length-priced===1?"":"s")+" without a price. ":"")+(priced-costed>0?(priced-costed)+" order"+(priced-costed===1?"":"s")+" without a cost, so profit may be higher than real.":"")+'</div>';
 h+='<div class="card" style="margin-top:12px"><h4>Top products</h4>'+(top.length?'<div class="bars">'+top.map(function(t){return'<div><div>'+esc(t[0])+'<span style="width:'+(t[1]/mx*100)+'%"></span></div><b>'+t[1]+'</b></div>'}).join("")+'</div>':'<div class="mut">No orders this month.</div>')+'</div>';
 return h}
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
function settingsTab(){var c=A.config;HERO=c.hero_image||"";var hs=imgSrc(HERO);
 return'<div class="card"><h4>Contact</h4><label for="sWa">WhatsApp number</label><input id="sWa" inputmode="tel" placeholder="91XXXXXXXXXX" value="'+esc(c.wa)+'"><label for="sIg">Instagram username</label><input id="sIg" placeholder="printaura" value="'+esc(c.ig)+'"></div>'+
 '<div class="card"><h4>Payment</h4><label for="sUpi">UPI ID</label><input id="sUpi" placeholder="yourname@okaxis" value="'+esc(c.upi)+'"><label for="sUpiN">Name shown in UPI apps</label><input id="sUpiN" value="'+esc(c.upi_name)+'"><label><input type="checkbox" id="sCod" style="width:auto"'+(c.cod?" checked":"")+'> Allow cash on delivery</label></div>'+
 '<div class="card"><h4>Delivery</h4><div class="row" style="margin-top:0"><div><label for="sFee">Delivery charge ₹</label><input id="sFee" inputmode="decimal" value="'+esc(c.fee||0)+'"></div><div><label for="sFree">Free above ₹ (0 = never)</label><input id="sFree" inputmode="decimal" value="'+esc(c.free_above||0)+'"></div></div></div>'+
 '<div class="card"><h4>Home banner</h4><label for="sHT">Title</label><input id="sHT" placeholder="Gifts with your name on them" value="'+esc(c.hero_title)+'"><label for="sHS">Line below</label><input id="sHS" value="'+esc(c.hero_sub)+'"><label>Banner photo</label><div class="thumbs big" id="hPh">'+(hs?'<div class="th"><img src="'+esc(hs)+'" alt=""><button data-a="hRm" aria-label="Remove photo">×</button></div>':'')+'</div><div class="row"><button class="btn sm ghost" data-a="pick" data-t="hGal">Choose photo</button></div><input type="file" id="hGal" accept="image/*" class="hide"></div>'+
 '<button class="btn" data-a="saveSet">Save settings</button>'+
 '<div class="card" style="margin-top:14px"><h4>Change PIN</h4><input id="sPin" type="password" inputmode="numeric" maxlength="8" placeholder="New PIN (6 to 8 digits)" autocomplete="off"><div style="margin-top:12px"><button class="btn ghost" data-a="savePin">Update PIN</button></div></div>'+
 '<div class="card"><h4>Install the app</h4><div class="mut">On Android: browser menu → "Add to Home screen". On iPhone: Share → "Add to Home Screen". You get a PrintAura icon.</div></div>'+
 '<button class="btn ghost" data-a="logout">Log out</button>'}
function newOrder(){
 openSheet('<div class="top"><h2>Add order</h2><button class="x" data-a="close" aria-label="Close">×</button></div><label for="nName">Customer name</label><input id="nName"><label for="nPhone">Phone</label><input id="nPhone" inputmode="tel"><label for="nProd">Product</label><select id="nProd">'+A.products.map(function(p){return'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>'}).join("")+'</select><label for="nText">Text / details</label><input id="nText"><div class="row" style="margin-top:0"><div><label for="nCol">Colour</label><select id="nCol">'+COLORS.map(function(c){return'<option>'+c[0]+'</option>'}).join("")+'</select></div><div><label for="nQty">Quantity</label><input id="nQty" inputmode="numeric" value="1"></div></div><label for="nSrc">Source</label><select id="nSrc"><option>Instagram DM</option><option>WhatsApp</option><option>Call / in person</option></select><div style="margin-top:16px"><button class="btn" data-a="saveNew">Save order</button></div>')}
function showText(t){openSheet('<div class="top"><h2>Copy your order</h2><button class="x" data-a="close" aria-label="Close">×</button></div><div class="mut">Select all of this and copy it.</div><textarea rows="12" readonly>'+esc(t)+'</textarea>')}
function saveCats(cats,rename,msg){var c={cats:cats};if(rename)c.rename=rename;wait(true);rpc("pa_save_config",{p_pin:PIN,c:c}).then(loadAdmin).then(function(){wait(false);toast(msg)}).catch(fail)}
function updOrder(id,patch,msg){wait(true);return rpc("pa_update_order",{p_pin:PIN,p_id:id,p:patch}).then(loadAdmin).then(function(){wait(false);if(msg)toast(msg)}).catch(fail)}
function saveRow(kind,row,msg){wait(true);return rpc("pa_save_row",{p_pin:PIN,p_kind:kind,r:row}).then(function(){closeSheet();return loadAdmin()}).then(function(){wait(false);if(msg)toast(msg)}).catch(fail)}
function delRow(kind,id,msg){wait(true);return rpc("pa_delete_row",{p_pin:PIN,p_kind:kind,p_id:id}).then(function(){closeSheet();return loadAdmin()}).then(function(){wait(false);if(msg)toast(msg)}).catch(fail)}

/* ---------- actions ---------- */
function act(a,d){
 var o,f;
 switch(a){
 case "close":closeSheet();break;
 case "askYes":f=askCb;askCb=null;closeSheet();if(f)f();break;
 case "scroll":var e=$("prods");if(e)e.scrollIntoView({behavior:"smooth"});break;
 case "reload":loadShop();break;
 case "cat":cat=d.c;render();break;
 case "open":openProduct(d.id);break;
 case "track":trackSheet();break;
 case "doTrack":doTrack();break;
 case "gal":var tr=$("gtrack");if(tr)tr.scrollBy({left:tr.clientWidth*(+d.d),behavior:"smooth"});break;
 case "color":cur.color=d.c;[].forEach.call(document.querySelectorAll("#sw button"),function(b){var on=b.dataset.c===d.c;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});$("cname").textContent="Colour: "+d.c;drawPreview();break;
 case "q+":cur.qty=Math.min(999,cur.qty+1);$("qv").textContent=cur.qty;break;
 case "q-":cur.qty=Math.max(1,cur.qty-1);$("qv").textContent=cur.qty;break;
 case "pick":var inp=$(d.t);if(inp){inp.value="";inp.click()}break;
 case "cRm":cur.photos.splice(+d.i,1);drawCustPhotos();break;
 case "add":
  var tx=$("fText").value.trim(),md=cur.p.need_model?$("fModel").value.trim():"";
  if(cur.p.need_model&&!md){toast("Please enter the phone model");return}
  if(!tx){toast("Please enter the text to print");return}
  cart.push({pid:cur.p.id,name:cur.p.name,price:cur.p.price,qty:cur.qty,text:tx,model:md,color:cur.color,note:$("fNote").value.trim(),photos:cur.photos.slice()});
  saveCart();closeSheet();render();toast("Added to your order");break;
 case "checkout":checkout();break;
 case "rm":cart.splice(+d.k,1);saveCart();CO={coupon:"",discount:0};if(cart.length)checkout();else{closeSheet();render()}break;
 case "coupon":applyCoupon();break;
 case "send":sendOrder(d.s);break;
 case "copyOrder":var t=window.__otext||"";if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){toast("Copied. Paste it into the chat")},function(){showText(t)});else showText(t);break;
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
  var obj={id:$("eId").value,cat:$("eCat").value,name:nmv,descr:$("eDesc").value.trim(),price:$("ePrice").value.trim(),old_price:$("eOld").value.trim(),tag:$("eTag").value,preview:$("ePv").value,images:ED.images,text_label:$("eTL").value.trim()||"Text to print",need_model:$("eModel").checked,on_show:$("eOn").checked};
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
  var c={wa:$("sWa").value.trim(),ig:$("sIg").value.trim().replace(/^@/,""),upi:$("sUpi").value.trim(),upi_name:$("sUpiN").value.trim()||"PrintAura",cod:$("sCod").checked,fee:num($("sFee").value)||0,free_above:num($("sFree").value)||0,hero_title:$("sHT").value.trim(),hero_sub:$("sHS").value.trim(),hero_image:HERO};
  if(c.upi&&!/^[\w.\-]{2,}@[A-Za-z]{2,}$/.test(c.upi)){toast("That UPI ID does not look right");return}
  wait(true);rpc("pa_save_config",{p_pin:PIN,c:c}).then(loadAdmin).then(function(){wait(false);toast("Settings saved")}).catch(fail);break;
 case "savePin":var np=$("sPin").value.trim();if(!/^\d{6,8}$/.test(np)){toast("Use a 6 to 8 digit PIN");return}
  wait(true);rpc("pa_change_pin",{p_pin:PIN,p_new:np}).then(function(){PIN=np;wait(false);$("sPin").value="";toast("PIN updated")}).catch(fail);break}
}

/* ---------- inputs ---------- */
document.addEventListener("input",function(e){var t=e.target;
 if(t.id==="q"){q=t.value;$("grid").innerHTML=gridHTML();return}
 if(t.id==="fText"){drawPreview();return}
 if(["cKg","cKwh","cWatt","cMar","cLab","cG","cH"].indexOf(t.id)>-1)calcOut()});
document.addEventListener("keydown",function(e){var el=e.target;if((e.key==="Enter"||e.key===" ")&&el.classList&&el.classList.contains("pc")){e.preventDefault();openProduct(el.dataset.id)}});
document.addEventListener("change",function(e){
 var t=e.target;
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
 if(t.id==="cCam"||t.id==="cGal"){var left=MAXC-cartPhotoCount()-cur.photos.length,fs=files.slice(0,Math.max(0,left));
  if(!fs.length){toast("You can send up to "+MAXC+" photos per order");return}
  wait(true,"Adding photo…");fs.reduce(function(p,f){return p.then(function(){return compress(f,1200,.78).then(function(d){cur.photos.push(d);drawCustPhotos()})})},Promise.resolve()).then(function(){wait(false)}).catch(function(){wait(false);toast("That photo could not be added")})}
});

/* ---------- start ---------- */
function loadShop(){failed=false;loaded=false;render();
 Promise.all([get("pa_config?id=eq.1&select=*"),get("pa_products?select=*&order=sort.asc,updated_at.asc"),get("pa_reviews?select=*&order=created_at.desc&limit=12")]).then(function(r){
  CFG=Object.assign(CFG,r[0][0]||{});PRODUCTS=r[1];REVIEWS=r[2];var ids=[CFG.hero_image];PRODUCTS.forEach(function(p){ids=ids.concat(p.images||[])});REVIEWS.forEach(function(x){ids.push(x.image)});
  loaded=true;render();return fetchImages(ids)}).then(function(){if(mode==="shop")render()}).catch(function(){loaded=true;failed=true;render()})}
loadShop();
if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").catch(function(){});
})();
