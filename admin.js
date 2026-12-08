(()=> {
"use strict";
const $=id=>document.getElementById(id), cfg=JP_CONFIG;
const client=supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const DRAFT_KEY="jp24_admin_unsaved_draft_v1";
const PREVIEW_ENDPOINT=cfg.SUPABASE_URL.replace(/\\/$/,"")+"/functions/v1/news-preview";
const previewLink=id=>PREVIEW_ENDPOINT+"?id="+encodeURIComponent(id);
async function copyText(value){if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value);return true;}const box=document.createElement("textarea");box.value=value;box.style.position="fixed";box.style.opacity="0";document.body.appendChild(box);box.select();const ok=document.execCommand("copy");box.remove();if(!ok)throw Error("कॉपी उपलब्ध नहीं");}
let quill, categoryRows=[], allPosts=[], currentGalleryImages=[];
const status=s=>$("status").textContent=s;
const authStatus=s=>$("loginStatus").textContent=s;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const slugify=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70)||"news";
const extSafe=n=>n.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g,"")||"bin";
function showStudio(user){
 if(user?.email?.toLowerCase()!==cfg.ADMIN_EMAIL.toLowerCase()){client.auth.signOut();authStatus("यह ईमेल Admin के लिए अधिकृत नहीं है।");return;}
 $("loginPanel").classList.add("hidden");$("studio").classList.remove("hidden");
 if(!quill){quill=new Quill("#editor",{theme:"snow",modules:{toolbar:[[{header:[1,2,3,false]}],["bold","italic","underline"],[{list:"ordered"},{list:"bullet"}],["blockquote","link"],["clean"]]}});quill.on("text-change",saveLocalDraft);}
 loadCategories();processScheduled();loadPosts();loadAds();loadTicker();restoreLocalDraft();
}
async function checkSession(){const {data}=await client.auth.getSession();if(data.session)showStudio(data.session.user);}
$("loginBtn").onclick=async()=>{authStatus("लॉगिन हो रहा है…");const {data,error}=await client.auth.signInWithPassword({email:$("loginEmail").value.trim(),password:$("loginPassword").value});if(error){authStatus(error.message);return;}showStudio(data.user);};
$("logoutBtn").onclick=async()=>{await client.auth.signOut();location.reload();};
client.auth.onAuthStateChange((_e,session)=>{if(session)showStudio(session.user);});
async function loadCategories(){
 const {data,error}=await client.from("news_categories").select("id,name").order("name");
 if(error){status("Categories नहीं मिलीं। setup.sql जाँचें। "+error.message);return;}
 categoryRows=data||[];
 $("category").innerHTML=categoryRows.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");
 $("postCategoryFilter").innerHTML='<option value="">सभी श्रेणियाँ</option>'+categoryRows.map(c=>`<option value="${esc(c.name)}">${esc(c.name)}</option>`).join("");
 renderCategoryManager();
}
function renderCategoryManager(){
 const list=$("categoryList");if(!list)return;
 list.innerHTML=categoryRows.length?categoryRows.map(c=>`<div class="newsitem"><div class="newsiteminfo"><strong>${esc(c.name)}</strong></div><div class="actions"><button class="btn light" type="button" data-category-edit="${c.id}">नाम बदलें</button><button class="btn danger" type="button" data-category-delete="${c.id}">हटाएँ</button></div></div>`).join(""):'<p class="muted">अभी कोई श्रेणी नहीं है।</p>';
}
const categoryStatus=s=>{$("categoryStatus").textContent=s;};
$("categoryCancelBtn").onclick=()=>{$("categoryName").value="";categoryStatus("");};
$("categoryAddBtn").onclick=async()=>{
 const name=$("categoryName").value.trim();if(!name){categoryStatus("पहले श्रेणी का नाम लिखें।");return;}
 const exists=categoryRows.some(c=>c.name.toLocaleLowerCase()===name.toLocaleLowerCase());
 if(exists){categoryStatus("यह श्रेणी पहले से मौजूद है।");return;}
 const {error}=await client.from("news_categories").insert({name});
 if(error){categoryStatus("श्रेणी सेव नहीं हुई: "+error.message);return;}
 $("categoryName").value="";categoryStatus("नई श्रेणी जोड़ दी गई।");await loadCategories();
};
$("categoryList").addEventListener("click",async e=>{
 const del=e.target.closest("[data-category-delete]");
 if(del){
  const row=categoryRows.find(c=>String(c.id)===del.dataset.categoryDelete);if(!row)return;
  const {count,error:countError}=await client.from("news_posts").select("id",{count:"exact",head:true}).eq("category_id",row.id);
  if(countError){categoryStatus("इस श्रेणी की खबरों की जाँच नहीं हो सकी: "+countError.message);return;}
  const n=count||0;
  if(!confirm(`“${row.name}” श्रेणी हटाएँ? इससे जुड़ी ${n} खबरें डिलीट नहीं होंगी; उनकी श्रेणी खाली हो जाएगी।`))return;
  const {error}=await client.from("news_categories").delete().eq("id",row.id);
  if(error){categoryStatus("श्रेणी नहीं हटाई गई: "+error.message);return;}
  categoryStatus("श्रेणी हटा दी गई। खबरें सुरक्षित हैं; उनका category चयन खाली किया गया है।");await loadCategories();await loadPosts();return;
 }
 const btn=e.target.closest("[data-category-edit]");if(!btn)return;
 const row=categoryRows.find(c=>String(c.id)===btn.dataset.categoryEdit);if(!row)return;
 const next=prompt("श्रेणी का नया नाम लिखें:",row.name);if(next===null)return;
 const name=next.trim();if(!name||name===row.name)return;
 if(categoryRows.some(c=>c.id!==row.id&&c.name.toLocaleLowerCase()===name.toLocaleLowerCase())){categoryStatus("इस नाम की श्रेणी पहले से है।");return;}
 const {error}=await client.from("news_categories").update({name}).eq("id",row.id);
 if(error){categoryStatus("नाम नहीं बदला: "+error.message);return;}
 categoryStatus("श्रेणी का नाम बदल दिया गया। पुरानी खबरें सुरक्षित हैं।");await loadCategories();await loadPosts();
});
async function upload(file,type){
 if(!file)return "";
 const max=type==="image"?10*1024*1024:50*1024*1024;
 if(file.size>max)throw Error(type==="image"?"फोटो 10MB से छोटी रखें।":"वीडियो 50MB से छोटा रखें।");
 const allowed=type==="image"?["image/jpeg","image/png","image/webp"]:["video/mp4","video/webm","video/quicktime"];
 if(!allowed.includes(file.type))throw Error("यह फाइल फॉर्मेट स्वीकार नहीं है।");
 const path=`${type}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extSafe(file.name)}`;
 const {error}=await client.storage.from(cfg.STORAGE_BUCKET).upload(path,file,{cacheControl:"3600",upsert:false,contentType:file.type});
 if(error)throw error;
 return client.storage.from(cfg.STORAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}
function localDraftData(){
 return {scheduledAt:$("scheduledAt").value,title:$("title").value,subtitle:$("subtitle").value,seoTitle:$("seoTitle").value,seoDescription:$("seoDescription").value,category:$("category").value,location:$("location").value,reporter:$("reporter").value,imageUrl:$("imageUrl").value,videoUrl:$("videoUrl").value,breaking:$("breaking").checked,publish:$("publish").checked,content:quill?.root.innerHTML||"",savedAt:new Date().toISOString()};
}
let draftTimer;
function saveLocalDraft(){
 if(!$("postId").value && quill && ($("title").value.trim()||quill.getText().trim())){
  clearTimeout(draftTimer);
  draftTimer=setTimeout(()=>{try{localStorage.setItem(DRAFT_KEY,JSON.stringify(localDraftData()));$("draftHint").textContent="इस डिवाइस पर ड्राफ्ट सुरक्षित है";}catch(e){}},350);
 }
}
function restoreLocalDraft(){
 try{
  const raw=localStorage.getItem(DRAFT_KEY);if(!raw)return;
  const d=JSON.parse(raw);if(!d.title&&!d.content)return;
  const restore=confirm("आपकी पिछली अधूरी खबर इस डिवाइस पर मिली है। क्या उसे वापस खोलें?");
  if(!restore)return;
  $("title").value=d.title||"";$("scheduledAt").value=d.scheduledAt||"";$("subtitle").value=d.subtitle||"";$("seoTitle").value=d.seoTitle||"";$("seoDescription").value=d.seoDescription||"";$("category").value=d.category||$("category").value;
  $("location").value=d.location||"";$("reporter").value=d.reporter||"";$("imageUrl").value=d.imageUrl||"";$("videoUrl").value=d.videoUrl||"";
  $("breaking").checked=!!d.breaking;$("publish").checked=!!d.publish;quill.root.innerHTML=d.content||"";
  $("draftHint").textContent="पिछला स्थानीय ड्राफ्ट वापस आया";status("पिछला ड्राफ्ट वापस खोल दिया गया। सेव करने से पहले जाँच लें।");
 }catch(e){}
}
function clearForm(){
 $("newsForm").reset();$("postId").value="";if(quill)quill.setText("");
 $("imageUrl").value="";$("videoUrl").value="";currentGalleryImages=[];$("galleryFiles").value="";$("galleryHint").textContent="पुरानी गैलरी सुरक्षित रहेगी; नई फोटो इसमें जुड़ेंगी।";
 try{localStorage.removeItem(DRAFT_KEY);}catch(e){}
 $("draftHint").textContent="";status("नई खबर के लिए तैयार।");
}
$("newBtn").onclick=()=>{if(($("title").value.trim()||quill?.getText().trim())&&!confirm("वर्तमान खबर साफ़ करके नई खबर लिखें?"))return;clearForm();};
$("refreshBtn").onclick=loadPosts;
$("previewBtn").onclick=()=>{
 const t=$("title").value.trim();if(!t){status("पहले हेडलाइन लिखें।");return;}
 const w=window.open("","_blank");if(!w){status("Preview खोलने के लिए pop-up अनुमति दें।");return;}
 w.document.write(`<meta charset="utf-8"><title>${esc(t)}</title><style>body{font-family:Arial,sans-serif;max-width:850px;margin:30px auto;padding:16px;line-height:1.8}h1{line-height:1.35}</style><h1>${esc(t)}</h1>${quill.root.innerHTML}`);
};
$("newsForm").addEventListener("input",saveLocalDraft);
$("newsForm").onsubmit=async e=>{
 e.preventDefault();const user=(await client.auth.getUser()).data.user;
 if(!user||user.email.toLowerCase()!==cfg.ADMIN_EMAIL.toLowerCase()){status("Admin session नहीं है। फिर Login करें।");return;}
 const title=$("title").value.trim(),content=quill.root.innerHTML;
 if(!title||quill.getText().trim().length===0){status("हेडलाइन और पूरी खबर लिखें।");return;}
 const btn=$("saveBtn");btn.disabled=true;status("फोटो/वीडियो अपलोड और खबर सेव हो रही है…");
 try{
  let image=$("imageUrl").value.trim(),video=$("videoUrl").value.trim();
  if($("imageFile").files[0])image=await upload($("imageFile").files[0],"image");
  if($("videoFile").files[0])video=await upload($("videoFile").files[0],"video");
  const galleryImages=currentGalleryImages.slice();for(const file of [...$("galleryFiles").files])galleryImages.push(await upload(file,"image"));
  const id=$("postId").value;
  const scheduleValue=$("scheduledAt").value;const scheduleIso=scheduleValue?new Date(scheduleValue).toISOString():null;const payload={title,subtitle:$("subtitle").value.trim(),seo_title:$("seoTitle").value.trim()||null,seo_description:$("seoDescription").value.trim()||null,gallery_images:galleryImages,scheduled_at:scheduleIso,slug:slugify(title)+"-"+Date.now().toString().slice(-6),content,category_id:Number($("category").value)||null,image_url:image||null,video_url:video||null,is_breaking:$("breaking").checked,is_published:$("publish").checked&&!scheduleIso,reporter:$("reporter").value.trim()||null,location:$("location").value.trim()||null,updated_at:new Date().toISOString()};
  let result,savedId=id;
  if(id){delete payload.slug;result=await client.from("news_posts").update(payload).eq("id",id);}
  else {result=await client.from("news_posts").insert(payload).select("id").single();savedId=result.data?.id;}
  if(result.error)throw result.error;
  if(!scheduleIso && $("publish").checked && savedId){
   const shareUrl=previewLink(savedId);
   try{await copyText(shareUrl);status("खबर प्रकाशित हो गई। फोटो-प्रिव्यू वाला लिंक कॉपी हो गया: "+shareUrl);}
   catch(copyError){status("खबर प्रकाशित हो गई। शेयर लिंक: "+shareUrl);}
  }else status(scheduleIso?"खबर शेड्यूल हो गई। तय समय पर Admin खुलने पर प्रकाशित होगी।":($("publish").checked?"खबर प्रकाशित हो गई।":"खबर Draft में सेव हो गई।"));
  clearForm();await loadPosts();
 }catch(err){console.error(err);status("सेव नहीं हुआ: "+(err.message||"त्रुटि"));}
 finally{btn.disabled=false;}
};

async function processScheduled(){try{const {data,error}=await client.rpc("publish_due_news");if(error)console.warn("Scheduled publishing:",error.message);else if(data)status(data+" शेड्यूल खबरें प्रकाशित हुईं।");}catch(e){console.warn(e);}}
function updateDashboard(){const active=allPosts.filter(p=>!p.deleted_at);$("dashTotal").textContent=allPosts.length;$("dashPublished").textContent=active.filter(p=>p.is_published).length;$("dashDrafts").textContent=active.filter(p=>!p.is_published&&!p.scheduled_at).length;$("dashViews").textContent=active.reduce((n,p)=>n+Number(p.view_count||0),0).toLocaleString("hi-IN");$("dashTrash").textContent=allPosts.filter(p=>p.deleted_at).length;}

function renderPosts(){
 const list=$("postsList"),query=$("postSearch").value.trim().toLowerCase(),cat=$("postCategoryFilter").value,state=$("postStatusFilter").value;
 const shown=allPosts.filter(p=>{
  const text=[p.title,p.location,p.reporter,p.news_categories?.name].join(" ").toLowerCase();
  return (!query||text.includes(query))&&(!cat||p.news_categories?.name===cat)&&
   (state==="all"|| (state==="trash"&&!!p.deleted_at) || (!p.deleted_at&&state==="published"&&p.is_published) || (!p.deleted_at&&state==="draft"&&!p.is_published&&!p.scheduled_at) || (!p.deleted_at&&state==="breaking"&&p.is_breaking) || (!p.deleted_at&&state==="scheduled"&&!!p.scheduled_at));
 });
 $("postCount").textContent=`कुल ${allPosts.length} खबरें · फ़िल्टर में ${shown.length}`;
 if(!shown.length){list.innerHTML='<p class="muted">इस खोज/फ़िल्टर में कोई खबर नहीं मिली।</p>';return;}
 list.innerHTML=shown.map(p=>`<div class="newsitem"><div class="newsiteminfo"><h3>${esc(p.title)}</h3><small>${esc(p.news_categories?.name||"बिना श्रेणी")} · ${p.deleted_at?"Trash":(p.scheduled_at?"Scheduled":(p.is_published?"Published":"Draft"))}${p.is_breaking?" · Breaking":""} · Views ${p.view_count||0} · ${new Date(p.created_at).toLocaleDateString("hi-IN")}</small></div><div class="actions">${p.deleted_at?`<button class="btn secondary" data-restore="${esc(p.id)}">Restore</button>`:`<button class="btn light" data-edit="${esc(p.id)}">Edit</button>${p.is_published?`<button class="btn light" data-share="${esc(p.id)}">लिंक कॉपी</button>`:""}<button class="btn light" data-duplicate="${esc(p.id)}">Duplicate</button><button class="btn secondary" data-toggle="${esc(p.id)}" data-pub="${p.is_published}">${p.is_published?"Unpublish":"Publish"}</button><button class="btn danger" data-del="${esc(p.id)}">Trash</button>`}</div></div>`).join("");
}
async function loadPosts(){
 const list=$("postsList");list.innerHTML="लोड हो रहा है…";
 const {data,error}=await client.from("news_posts").select("id,title,is_published,is_breaking,created_at,location,reporter,deleted_at,scheduled_at,view_count,news_categories(name)").order("created_at",{ascending:false}).limit(200);
 if(error){list.innerHTML=`<div class="notice">Admin खबरें नहीं पढ़ सका: ${esc(error.message)}<br>setup.sql और Admin email जाँचें।</div>`;return;}
 allPosts=data||[];renderPosts();updateDashboard();
}
$("postSearch").addEventListener("input",renderPosts);$("postCategoryFilter").addEventListener("change",renderPosts);$("postStatusFilter").addEventListener("change",renderPosts);
$("postsList").addEventListener("click",async e=>{
 const edit=e.target.closest("[data-edit]"),share=e.target.closest("[data-share]"),duplicate=e.target.closest("[data-duplicate]"),toggle=e.target.closest("[data-toggle]"),del=e.target.closest("[data-del]"),restore=e.target.closest("[data-restore]");
 if(edit){await editPost(edit.dataset.edit);return;}
 if(share){try{await copyText(previewLink(share.dataset.share));status("फोटो-प्रिव्यू वाला लिंक कॉपी हो गया।");}catch(err){status("लिंक कॉपी नहीं हुआ: "+err.message);}return;}
 if(duplicate){await editPost(duplicate.dataset.duplicate);$("postId").value="";$("title").value=$("title").value+" — कॉपी";$("publish").checked=false;$("scheduledAt").value="";status("कॉपी तैयार है। शीर्षक/विवरण जाँचकर नई खबर के रूप में सेव करें।");window.scrollTo({top:0,behavior:"smooth"});return;}
 if(restore){if(!confirm("इस खबर को Trash से वापस लाएँ?"))return;const {error}=await client.from("news_posts").update({deleted_at:null,updated_at:new Date().toISOString()}).eq("id",restore.dataset.restore);if(error)alert(error.message);await loadPosts();return;}
 if(toggle){toggle.disabled=true;const {error}=await client.from("news_posts").update({is_published:toggle.dataset.pub!=="true",updated_at:new Date().toISOString()}).eq("id",toggle.dataset.toggle);if(error)alert(error.message);await loadPosts();return;}
 if(del){if(!confirm("खबर को Trash में भेजें? इसे बाद में Restore किया जा सकेगा।"))return;const {error}=await client.from("news_posts").update({deleted_at:new Date().toISOString(),is_published:false,scheduled_at:null,updated_at:new Date().toISOString()}).eq("id",del.dataset.del);if(error)alert(error.message);await loadPosts();}
});
async function editPost(id){
 const {data,error}=await client.from("news_posts").select("*").eq("id",id).single();
 if(error){status(error.message);return;}
 try{localStorage.removeItem(DRAFT_KEY);}catch(e){}
 $("postId").value=data.id;$("title").value=data.title;$("scheduledAt").value=data.scheduled_at?new Date(data.scheduled_at).toISOString().slice(0,16):"";$("subtitle").value=data.subtitle||"";$("seoTitle").value=data.seo_title||"";$("seoDescription").value=data.seo_description||"";$("category").value=data.category_id||"";
 $("location").value=data.location||"";$("reporter").value=data.reporter||"";$("imageUrl").value=data.image_url||"";$("videoUrl").value=data.video_url||"";currentGalleryImages=Array.isArray(data.gallery_images)?data.gallery_images:[];$("galleryFiles").value="";$("galleryHint").textContent=currentGalleryImages.length?currentGalleryImages.length+" पुरानी गैलरी फोटो सुरक्षित हैं; नई फोटो जोड़ सकते हैं।":"अभी कोई अतिरिक्त फोटो नहीं है।";
 $("breaking").checked=data.is_breaking;$("publish").checked=data.is_published;quill.root.innerHTML=data.content||"";
 $("draftHint").textContent="";status("खबर एडिट मोड में खुल गई। बदलाव करके सेव करें।");window.scrollTo({top:0,behavior:"smooth"});
}

// Advertisement management (requires the additive ads/ticker SQL migration).
let adsCache=[];
const adStatus=s=>{$("adsStatus").textContent=s;};
function clearAdForm(){ $("adForm").reset();$("adId").value="";$("adImageUrl").value="";$("adOrder").value="0";$("adActive").checked=true;adStatus("नया विज्ञापन जोड़ने के लिए तैयार।");}
$("adClearBtn").onclick=clearAdForm;$("adsRefreshBtn").onclick=loadAds;
$("adForm").onsubmit=async e=>{
 e.preventDefault();const btn=$("adSaveBtn");btn.disabled=true;adStatus("विज्ञापन सेव हो रहा है…");
 try{
  let image=$("adImageUrl").value.trim();const file=$("adImageFile").files[0];if(file)image=await upload(file,"image");
  if(!image)throw Error("विज्ञापन की फोटो अपलोड करें या इमेज URL दें।");
  const payload={name:$("adName").value.trim(),placement:$("adPlacement").value,image_url:image,target_url:$("adTargetUrl").value.trim()||null,alt_text:$("adAlt").value.trim()||$("adName").value.trim(),is_active:$("adActive").checked,starts_at:$("adStart").value?new Date($("adStart").value).toISOString():null,ends_at:$("adEnd").value?new Date($("adEnd").value).toISOString():null,sort_order:Number($("adOrder").value)||0};
  const id=$("adId").value;const q=id?client.from("site_ads").update(payload).eq("id",id):client.from("site_ads").insert(payload);const {error}=await q;if(error)throw error;
  adStatus("विज्ञापन सेव हो गया। वेबसाइट पर देखने के लिए Refresh करें।");clearAdForm();await loadAds();
 }catch(err){adStatus("विज्ञापन सेव नहीं हुआ: "+(err.message||"त्रुटि")+" — यदि टेबल नहीं बनी तो professional_upgrade.sql चलाएँ।");}
 finally{btn.disabled=false;}
};
async function loadAds(){
 const list=$("adsList");if(!list)return;list.innerHTML="लोड हो रहा है…";
 const {data,error}=await client.from("site_ads").select("*").order("sort_order",{ascending:true}).order("created_at",{ascending:false}).limit(100);
 if(error){list.innerHTML=`<div class="notice">विज्ञापन टेबल उपलब्ध नहीं है। Supabase SQL Editor में ads_ticker_setup.sql चलाएँ।<br>${esc(error.message)}</div>`;return;}
 adsCache=data||[];if(!adsCache.length){list.innerHTML='<p class="muted">अभी कोई विज्ञापन नहीं जोड़ा गया।</p>';return;}
 const labels={top:"ऊपर बैनर",feed:"खबरों के बीच",article:"खबर पेज"};
 list.innerHTML=adsCache.map(a=>`<div class="newsitem"><div class="newsiteminfo"><h3>${esc(a.name)}</h3><small>${labels[a.placement]||a.placement} · ${a.is_active?"सक्रिय":"बंद"} · क्रम ${a.sort_order||0} · Views ${Number(a.impressions||0).toLocaleString("hi-IN")} · Clicks ${Number(a.clicks||0).toLocaleString("hi-IN")}</small><div><img src="${esc(a.image_url)}" alt="" style="max-width:160px;max-height:70px;object-fit:contain;margin-top:8px"></div></div><div class="actions"><button class="btn light" data-ad-edit="${esc(a.id)}">Edit</button><button class="btn secondary" data-ad-toggle="${esc(a.id)}" data-active="${a.is_active}">${a.is_active?"बंद करें":"चालू करें"}</button><button class="btn danger" data-ad-delete="${esc(a.id)}">Delete</button></div></div>`).join("");
 list.querySelectorAll("[data-ad-edit]").forEach(b=>b.onclick=()=>{const a=adsCache.find(x=>String(x.id)===b.dataset.adEdit);if(!a)return;$("adId").value=a.id;$("adName").value=a.name;$("adPlacement").value=a.placement;$("adImageUrl").value=a.image_url||"";$("adTargetUrl").value=a.target_url||"";$("adAlt").value=a.alt_text||"";$("adStart").value=a.starts_at?new Date(a.starts_at).toISOString().slice(0,16):"";$("adEnd").value=a.ends_at?new Date(a.ends_at).toISOString().slice(0,16):"";$("adOrder").value=a.sort_order||0;$("adActive").checked=!!a.is_active;adStatus("विज्ञापन एडिट मोड में है।");window.scrollTo({top:$("adsPanel").offsetTop,behavior:"smooth"});});
 list.querySelectorAll("[data-ad-toggle]").forEach(b=>b.onclick=async()=>{const {error}=await client.from("site_ads").update({is_active:b.dataset.active!=="true"}).eq("id",b.dataset.adToggle);if(error)adStatus(error.message);await loadAds();});
 list.querySelectorAll("[data-ad-delete]").forEach(b=>b.onclick=async()=>{if(!confirm("यह विज्ञापन हटाएँ?"))return;const {error}=await client.from("site_ads").delete().eq("id",b.dataset.adDelete);if(error)adStatus(error.message);await loadAds();});
}
async function loadTicker(){const {data,error}=await client.from("site_settings").select("value").eq("key","ticker_text").maybeSingle();if(!error&&data)$("tickerSetting").value=data.value||"";}
async function saveTicker(value){const {error}=await client.from("site_settings").upsert({key:"ticker_text",value},{onConflict:"key"});$("tickerStatus").textContent=error?"सेव नहीं हुआ: "+error.message:"वेबसाइट हेडलाइन सेव हो गई।";}
$("tickerSaveBtn").onclick=()=>saveTicker($("tickerSetting").value.trim());
$("tickerClearBtn").onclick=async()=>{$("tickerSetting").value="";await saveTicker("");};

checkSession();
})();