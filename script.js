
const form = document.getElementById("chatForm");
const input = document.getElementById("message");
const chat = document.getElementById("chat");
const historyBox = document.getElementById("history");

let conversations = [];
let activeChatIndex = 0;

// MÉMOIRE
function saveMemory() {
  localStorage.setItem("nova_conversations", JSON.stringify(conversations));
}

function loadMemory() {
  try {
    conversations = JSON.parse(localStorage.getItem("nova_conversations")) || [];
  } catch {
    conversations = [];
  }

  if (!conversations.length) {
    createNewChat();
  } else {
    activeChatIndex = conversations.length - 1;
    renderChat();
    updateHistory();
  }
}

// MESSAGES
function addMessage(text, type) {
  const div = document.createElement("div");
  div.className = "message " + type;
  div.textContent = text;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
}

function renderChat() {
  chat.replaceChildren();

  const conversation = conversations[activeChatIndex];
  if (!conversation) return;

  conversation.messages.forEach(message => {
    addMessage(message.text, message.type);
  });
}

// HISTORIQUE
function updateHistory() {
  historyBox.replaceChildren();

  conversations.forEach((conversation, index) => {
    const button = document.createElement("button");
    button.textContent = conversation.title || "Nouvelle discussion";
    button.onclick = () => {
      activeChatIndex = index;
      renderChat();
      updateHistory();
    };
    historyBox.appendChild(button);
  });
}

function createNewChat() {
  conversations.push({
    title: "Nouvelle discussion",
    messages: []
  });

  activeChatIndex = conversations.length - 1;
  saveMemory();
  renderChat();
  updateHistory();
}

// CALCULATRICE
function calculate(expression) {
  const clean = expression
    .replace(/,/g, ".")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/\s/g, "");

  if (!/^[0-9+\-*/().%]+$/.test(clean)) {
    return "Je ne peux pas effectuer ce calcul.";
  }

  try {
    const result = Function('"use strict"; return (' + clean + ')')();

    if (!Number.isFinite(result)) return "Calcul impossible.";

    return "Le résultat est : " + result;
  } catch {
    return "Je n'arrive pas à comprendre cette opération.";
  }
}

// TRADUCTION SIMPLE
async function translateText(text) {
  try {
    const url = "https://api.mymemory.translated.net/get?q="
      + encodeURIComponent(text)
      + "&langpair=fr|en";

    const response = await fetch(url);
    const data = await response.json();

    if (data.responseStatus === 200) {
      return "Traduction en anglais : " + data.responseData.translatedText;
    }

    return "La traduction n'est pas disponible pour le moment.";
  } catch {
    return "Impossible de contacter le service de traduction.";
  }
}

// OUTILS
function runTool(tool) {
  if (tool === "calculator") {
    input.value = "";
    addMessage("Outil : Calculatrice. Écris par exemple 25 × 4 dans le chat.", "bot");
    return;
  }

  if (tool === "clock") {
    const now = new Date();
    addMessage("Date : " + now.toLocaleDateString("fr-FR") +
      "\nHeure : " + now.toLocaleTimeString("fr-FR"), "bot");
    return;
  }

  if (tool === "translate") {
    addMessage("Outil : Traduction français vers anglais. Écris « traduis : bonjour ».", "bot");
  }
}

// BOUTONS DE SUGGESTION
function suggestMessage(message) {
  input.value = message;
  form.requestSubmit();
}

// INTELLIGENCE DE NOVA
async function novaAnswer(message) {
  const msg = message.toLowerCase().trim();

  if (msg.includes("bonjour") || msg.includes("salut")) {
    return "Bonjour ! Je suis NOVA AI. Comment puis-je t'aider ?";
  }

  if (msg.includes("ton nom") || msg.includes("qui es-tu")) {
    return "Je suis NOVA AI, ton assistant personnel expérimental.";
  }

  if (msg.includes("merci")) {
    return "Avec plaisir !";
  }

  if (msg.includes("heure") || msg.includes("date")) {
    const now = new Date();
    return "Nous sommes le " + now.toLocaleDateString("fr-FR") +
      " et il est " + now.toLocaleTimeString("fr-FR") + ".";
  }

  if (msg.startsWith("calcule ")) {
    return calculate(message.slice(8));
  }

  if (/^[0-9+\-*/().%×÷,\s]+$/.test(message)) {
    return calculate(message);
  }

  if (msg.startsWith("traduis :")) {
    return await translateText(message.slice(9).trim());
  }

  return "J'ai bien reçu ton message ! Je possède maintenant plusieurs outils, mais je ne suis pas encore connecté à un véritable modèle d'intelligence artificielle.";
}

// ENVOI
form.addEventListener("submit", async event => {
  event.preventDefault();

  const message = input.value.trim();
  if (!message) return;

  const conversation = conversations[activeChatIndex];

  if (!conversation) return;

  if (chat.querySelector(".welcome")) {
    chat.replaceChildren();
  }

  input.value = "";
  input.disabled = true;

  addMessage(message, "user");

  conversation.messages.push({
    text: message,
    type: "user"
  });

  if (conversation.messages.filter(m => m.type === "user").length === 1) {
    conversation.title = message.slice(0, 25);
  }

  const loading = document.createElement("div");
  loading.className = "message bot";
  loading.textContent = "NOVA réfléchit...";
  chat.appendChild(loading);

  let answer;

  try {
    answer = await novaAnswer(message);
  } catch {
    answer = "Une erreur est survenue.";
  }

  loading.remove();
  addMessage(answer, "bot");

  conversation.messages.push({
    text: answer,
    type: "bot"
  });

  input.disabled = false;
  input.focus();

  saveMemory();
  updateHistory();
});

// DÉMARRAGE
loadMemory();
