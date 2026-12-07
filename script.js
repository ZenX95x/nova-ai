(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const form = $("chatForm"), input = $("messageInput"), messages = $("messages");
  const welcome = $("welcome"), historyBox = $("history"), conversation = $("conversation");
  const STORAGE_KEY = "nova_ready_chats_v1";
  let chats = loadChats(), activeId = null, busy = false, toastTimer;

  function loadChats(){ try { const x=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]"); return Array.isArray(x)?x:[]; } catch { return []; } }
  function saveChats(){ try { localStorage.setItem(STORAGE_KEY,JSON.stringify(chats.slice(0,25))); } catch { notify("Stockage indisponible sur ce navigateur."); } }
  function currentChat(){ return chats.find(c=>c.id===activeId); }
  function createChat(){ const c={id:String(Date.now()),title:"Nouvelle conversation",items:[],updated:Date.now()}; chats.unshift(c); activeId=c.id; saveChats(); renderHistory(); renderMessages(); $("pageLabel").textContent=c.title; input.focus(); }
  function notify(text){ const el=$("toast"); el.textContent=text; el.classList.add("show"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove("show"),2300); }
  function renderHistory(){ historyBox.innerHTML=""; chats.slice(0,12).forEach(c=>{const b=document.createElement("button");b.className="history-item";b.textContent=c.title;b.title=c.title;b.onclick=()=>openChat(c.id);historyBox.appendChild(b);}); }
  function openChat(id){ activeId=id; renderMessages(); $("pageLabel").textContent=currentChat()?.title||"Conversation"; $("sidebar").classList.remove("open"); }
  function renderMessages(){ const c=currentChat(); messages.innerHTML=""; const has=!!(c&&c.items.length); welcome.hidden=has; if(!c)return; c.items.forEach(m=>addMessage(m.role,m.text,false)); conversation.scrollTop=conversation.scrollHeight; }
  function addMessage(role,text,scroll=true){ const row=document.createElement("div");row.className="message "+role; if(role==="assistant"){const a=document.createElement("div");a.className="message-avatar";a.textContent="✦";row.appendChild(a);} const body=document.createElement("div");body.className="message-content";body.textContent=text;row.appendChild(body);messages.appendChild(row);if(scroll)conversation.scrollTop=conversation.scrollHeight;return row; }
  function store(role,text){const c=currentChat();if(!c)return;c.items.push({role,text});c.updated=Date.now();if(c.items.length===1){c.title=text.slice(0,34)+(text.length>34?"…":"");$("pageLabel").textContent=c.title;}chats.sort((a,b)=>b.updated-a.updated);saveChats();renderHistory();}
  function cleanMath(s){return /^[\d\s()+\-*/.,%]+$/.test(s)&&/\d/.test(s);}
  function calculate(text){let raw=text.toLowerCase().replace(/(calcule|calculer|combien font|combien fait|résous|résoudre)/g,"").replace(/,/g,".").replace(/[×x]/g,"*").replace(/÷/g,"/").replace(/(\d)\s*%/g,"($1/100)").trim();if(!cleanMath(raw))return null;try{if(!/^[\d\s()+\-*/.]+$/.test(raw))return null;const result=Function('"use strict";return ('+raw+')')();if(!Number.isFinite(result))return "Le calcul n'est pas valide.";return Number.isInteger(result)?String(result):String(Number(result.toFixed(8)));}catch{return null;}}
  function localAnswer(text){
    const t=text.toLowerCase().trim();
    if(/^(salut|bonjour|coucou|yo|hello)\b/.test(t))return "Salut ! Je suis NOVA. Je peux t'aider à organiser tes idées, faire des calculs, expliquer des notions et réfléchir à tes projets. Que veux-tu faire ?";
    if(/heure|date|quel jour|on est quel jour/.test(t))return "Nous sommes le "+new Intl.DateTimeFormat("fr-FR",{dateStyle:"full"}).format(new Date())+". Il est "+new Intl.DateTimeFormat("fr-FR",{hour:"2-digit",minute:"2-digit"}).format(new Date())+".";
    if(/^(calcule|calculer|combien font|combien fait)/.test(t)||cleanMath(t)){const r=calculate(t);if(r!==null)return "Résultat : "+r;}
    if(/présente.toi|qui es.tu|tu es qui/.test(t))return "Je suis NOVA, ton assistant personnel. Cette version légère fonctionne directement dans ton navigateur, sans télécharger de gros modèle IA sur ton appareil.";
    if(/aide|comment|explique|pourquoi|quoi|qui|quand/.test(t))return "Je peux t'aider à structurer ta question et à avancer étape par étape. Cette version est en mode local : elle gère les salutations, la date, les calculs et quelques commandes, mais elle n'est pas encore reliée à un vrai moteur d'IA. Pour une réponse intelligente à une question libre, il faudra connecter un service IA côté serveur.";
    if(/organiser|journée|planning/.test(t))return "Voici un petit plan simple :\n1. Note les 3 choses les plus importantes.\n2. Commence par celle qui demande le plus de concentration.\n3. Fais une courte pause.\n4. Termine par une tâche facile et vérifie ce qu'il reste.";
    return "Message reçu. Cette version de NOVA est volontairement légère pour ne pas faire planter ton Chromebook. Le mode local ne génère pas encore de réponses libres comme ChatGPT. La connexion à un moteur IA distant pourra être ajoutée ensuite, sans charger de modèle sur ton appareil.";
  }
  async function send(text){if(busy)return;const value=text.trim();if(!value)return;if(!currentChat())createChat();busy=true;$("sendButton").disabled=true;welcome.hidden=true;addMessage("user",value);store("user",value);input.value="";input.style.height="auto";
    const row=addMessage("assistant","");row.querySelector(".message-content").innerHTML='<span class="typing"><span></span><span></span><span></span></span>';
    await new Promise(resolve=>setTimeout(resolve,350));
    const answer=localAnswer(value);row.querySelector(".message-content").textContent=answer;store("assistant",answer);busy=false;$("sendButton").disabled=false;input.focus();conversation.scrollTop=conversation.scrollHeight;
  }
  form.addEventListener("submit",e=>{e.preventDefault();send(input.value);});
  input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();form.requestSubmit();}});
  input.addEventListener("input",()=>{input.style.height="auto";input.style.height=Math.min(input.scrollHeight,140)+"px";});
  $("newChat").onclick=createChat;
  $("homeButton").onclick=()=>{if(!currentChat())createChat();else openChat(activeId);};
  $("clearButton").onclick=()=>{if(!currentChat()||!currentChat().items.length){notify("La conversation est déjà vide.");return;}currentChat().items=[];saveChats();renderMessages();notify("Conversation effacée.");};
  $("calcButton").onclick=()=>{input.value="Calcule ";input.focus();};
  $("timeButton").onclick=()=>send("Quelle heure est-il et quelle est la date ?");
  $("menuButton").onclick=()=>$("sidebar").classList.toggle("open");
  document.querySelectorAll("[data-prompt]").forEach(b=>b.addEventListener("click",()=>send(b.dataset.prompt)));
  renderHistory();
  if(chats.length)openChat(chats[0].id);else createChat();
})();