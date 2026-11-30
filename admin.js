(()=> {
"use strict";
const $=id=>document.getElementById(id), cfg=JP_CONFIG;
const client=supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const DRAFT_KEY="jp24_admin_unsaved_draft_v1";
let quill, categoryRows=[], allPosts=[];
const status=s=>$("status").textContent=s;
const authStatus=s=>$("loginStatus").textContent=s;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const slugify=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70)||"news";
const extSafe=n=>n.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g,"")||"bin";
function showStudio(user){
 if(user?.email?.toLowerCase()!==cfg.ADMIN_EMAIL.toLowerCase()){client.auth.signOut();authStatus("यह ईमेल Admin के लिए अधिकृत नहीं है।");return;}
 $("loginPanel").classList.add("hidden");$("studio").classList.remove("hidden");
 if(!quill){quill=new Quill("#editor",{theme:"snow",modules:{toolbar:[[{header:[1,2,3,false]}],["bold","italic","underline"],[{list:"ordered"},{list:"bullet"}],["blockquote","link"],["clean"]]}});quill.on("text-change",saveLocalDraft);}
 loadCategories();loadPosts();restoreLocalDraft();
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
}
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
 return {title:$("title").value,subtitle:$("subtitle").value,category:$("category").value,location:$("location").value,reporter:$("reporter").value,imageUrl:$("imageUrl").value,videoUrl:$("videoUrl").value,breaking:$("breaking").checked,publish:$("publish").checked,content:quill?.root.innerHTML||"",savedAt:new Date().toISOString()};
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
  $("title").value=d.title||"";$("subtitle").value=d.subtitle||"";$("category").value=d.category||$("category").value;
  $("location").value=d.location||"";$("reporter").value=d.reporter||"";$("imageUrl").value=d.imageUrl||"";$("videoUrl").value=d.videoUrl||"";
  $("breaking").checked=!!d.breaking;$("publish").checked=!!d.publish;quill.root.innerHTML=d.content||"";
  $("draftHint").textContent="पिछला स्थानीय ड्राफ्ट वापस आया";status("पिछला ड्राफ्ट वापस खोल दिया गया। सेव करने से पहले जाँच लें।");
 }catch(e){}
}
function clearForm(){
 $("newsForm").reset();$("postId").value="";if(quill)quill.setText("");
 $("imageUrl").value="";$("videoUrl").value="";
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
  const id=$("postId").value;
  const payload={title,subtitle:$("subtitle").value.trim(),slug:slugify(title)+"-"+Date.now().toString().slice(-6),content,category_id:Number($("category").value)||null,image_url:image||null,video_url:video||null,is_breaking:$("breaking").checked,is_published:$("publish").checked,reporter:$("reporter").value.trim()||null,location:$("location").value.trim()||null,updated_at:new Date().toISOString()};
  let result;if(id){delete payload.slug;result=await client.from("news_posts").update(payload).eq("id",id);}else result=await client.from("news_posts").insert(payload);
  if(result.error)throw result.error;
  status($("publish").checked?"खबर प्रकाशित हो गई। वेबसाइट Refresh करके देखें।":"खबर Draft में सेव हो गई।");
  clearForm();await loadPosts();
 }catch(err){console.error(err);status("सेव नहीं हुआ: "+(err.message||"त्रुटि"));}
 finally{btn.disabled=false;}
};
function renderPosts(){
 const list=$("postsList"),query=$("postSearch").value.trim().toLowerCase(),cat=$("postCategoryFilter").value,state=$("postStatusFilter").value;
 const shown=allPosts.filter(p=>{
  const text=[p.title,p.location,p.reporter,p.news_categories?.name].join(" ").toLowerCase();
  return (!query||text.includes(query))&&(!cat||p.news_categories?.name===cat)&&
   (state==="all"||(state==="published"&&p.is_published)||(state==="draft"&&!p.is_published)||(state==="breaking"&&p.is_breaking));
 });
 $("postCount").textContent=`कुल ${allPosts.length} खबरें · फ़िल्टर में ${shown.length}`;
 if(!shown.length){list.innerHTML='<p class="muted">इस खोज/फ़िल्टर में कोई खबर नहीं मिली।</p>';return;}
 list.innerHTML=shown.map(p=>`<div class="newsitem"><div class="newsiteminfo"><h3>${esc(p.title)}</h3><small>${esc(p.news_categories?.name||"बिना श्रेणी")} · ${p.is_published?"Published":"Draft"}${p.is_breaking?" · Breaking":""} · ${new Date(p.created_at).toLocaleDateString("hi-IN")}</small></div><div class="actions"><button class="btn light" data-edit="${esc(p.id)}">Edit</button><button class="btn secondary" data-toggle="${esc(p.id)}" data-pub="${p.is_published}">${p.is_published?"Unpublish":"Publish"}</button><button class="btn danger" data-del="${esc(p.id)}">Delete</button></div></div>`).join("");
}
async function loadPosts(){
 const list=$("postsList");list.innerHTML="लोड हो रहा है…";
 const {data,error}=await client.from("news_posts").select("id,title,is_published,is_breaking,created_at,location,reporter,news_categories(name)").order("created_at",{ascending:false}).limit(200);
 if(error){list.innerHTML=`<div class="notice">Admin खबरें नहीं पढ़ सका: ${esc(error.message)}<br>setup.sql और Admin email जाँचें।</div>`;return;}
 allPosts=data||[];renderPosts();
}
$("postSearch").addEventListener("input",renderPosts);$("postCategoryFilter").addEventListener("change",renderPosts);$("postStatusFilter").addEventListener("change",renderPosts);
$("postsList").addEventListener("click",async e=>{
 const edit=e.target.closest("[data-edit]"),toggle=e.target.closest("[data-toggle]"),del=e.target.closest("[data-del]");
 if(edit){await editPost(edit.dataset.edit);return;}
 if(toggle){toggle.disabled=true;const {error}=await client.from("news_posts").update({is_published:toggle.dataset.pub!=="true",updated_at:new Date().toISOString()}).eq("id",toggle.dataset.toggle);if(error)alert(error.message);await loadPosts();return;}
 if(del){if(!confirm("यह खबर स्थायी रूप से हटाएँ?"))return;const {error}=await client.from("news_posts").delete().eq("id",del.dataset.del);if(error)alert(error.message);await loadPosts();}
});
async function editPost(id){
 const {data,error}=await client.from("news_posts").select("*").eq("id",id).single();
 if(error){status(error.message);return;}
 try{localStorage.removeItem(DRAFT_KEY);}catch(e){}
 $("postId").value=data.id;$("title").value=data.title;$("subtitle").value=data.subtitle||"";$("category").value=data.category_id||"";
 $("location").value=data.location||"";$("reporter").value=data.reporter||"";$("imageUrl").value=data.image_url||"";$("videoUrl").value=data.video_url||"";
 $("breaking").checked=data.is_breaking;$("publish").checked=data.is_published;quill.root.innerHTML=data.content||"";
 $("draftHint").textContent="";status("खबर एडिट मोड में खुल गई। बदलाव करके सेव करें।");window.scrollTo({top:0,behavior:"smooth"});
}
checkSession();
})();
