const $=id=>document.getElementById(id);
const messages=$("messages"), welcome=$("welcome");
let history=[];
const saved=JSON.parse(localStorage.getItem("lexis-settings")||"{}");
$("serverUrl").value=saved.serverUrl||"";
$("personality").value=saved.personality||$("personality").value;
$("memory").value=saved.memory||"";
function addMessage(role,text){welcome.hidden=true;const el=document.createElement("article");el.className="msg "+role;const who=document.createElement("div");who.className="who";who.textContent=role==="user"?"TÚ":"LEXIS";const body=document.createElement("div");body.textContent=text;el.append(who,body);messages.append(el);el.scrollIntoView({behavior:"smooth",block:"end"});return el}
$("settingsBtn").onclick=()=>$("settings").showModal();
$("settingsForm").addEventListener("submit",e=>{
 if(e.submitter?.id==="saveSettings"){
  localStorage.setItem("lexis-settings",JSON.stringify({
   serverUrl:$("serverUrl").value.trim(),
   personality:$("personality").value,
   memory:$("memory").value
  }));
 }
});
$("chatForm").addEventListener("submit",async e=>{
 e.preventDefault();
 const text=$("prompt").value.trim();if(!text)return;
 const url=$("serverUrl").value.trim();
 if(!url.startsWith("https://")){addMessage("assistant","Antes de conversar, abre ⚙ Configuración y coloca la dirección HTTPS de tu servidor. La clave de OpenAI nunca debe ponerse aquí.");return}
 $("prompt").value="";addMessage("user",text);history.push({role:"user",content:text});
 const pending=addMessage("assistant","Lexis está pensando…");
 $("sendBtn").disabled=true;
 try{
  const cfg=JSON.parse(localStorage.getItem("lexis-settings")||"{}");
  const response=await fetch(url.replace(/\/$/,"")+"/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({personality:cfg.personality||"",memory:cfg.memory||"",messages:history.slice(-16)})});
  const data=await response.json();
  if(!response.ok)throw new Error(data.detail||"Error del servidor");
  pending.lastChild.textContent=data.reply||"No recibí una respuesta.";
  history.push({role:"assistant",content:data.reply||""});
 }catch(err){pending.lastChild.textContent="No pude conectar: "+err.message;pending.classList.add("error")}
 finally{$("sendBtn").disabled=false}
});
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));