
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
    conversations = JSON.parse(
      localStorage.getItem("nova_conversations")
    ) || [];
  } catch {
    conversations = [];
  }

  if (!Array.isArray(conversations) || conversations.length === 0) {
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

// NOUVELLE DISCUSSION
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

function newChat() {
  createNewChat();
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
    const result = Function(
      '"use strict"; return (' + clean + ')'
    )();

    if (!Number.isFinite(result)) {
      return "Calcul impossible.";
    }

    return "Le résultat est : " + result;
  } catch {
    return "Je n'arrive pas à comprendre cette opération.";
  }
}

// TRADUCTION
async function translateText(text) {
  try {
    const url =
      "https://api.mymemory.translated.net/get?q=" +
      encodeURIComponent(text) +
      "&langpair=fr|en";

    const response = await fetch(url);
    if (!response.ok) throw new Error("Traduction indisponible");

    const data = await response.json();

    if (data.responseStatus === 200) {
      return "Traduction en anglais : " +
        data.responseData.translatedText;
    }

    return "La traduction n'est pas disponible.";
  } catch {
    return "Impossible de contacter le service de traduction.";
  }
}

// MÉTÉO PARIS
async function getWeatherParis() {
  try {
    const url =
      "https://api.open-meteo.com/v1/forecast?latitude=48.8566&longitude=2.3522&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m&timezone=Europe%2FParis";

    const response = await fetch(url);
    if (!response.ok) throw new Error("Erreur météo");

    const data = await response.json();
    const weather = data.current;

    return `À Paris, il fait actuellement ${weather.temperature_2m} °C.
Ressenti : ${weather.apparent_temperature} °C.
Humidité : ${weather.relative_humidity_2m} %.
Vent : ${weather.wind_speed_10m} km/h.`;
  } catch {
    return "Je n'arrive pas à récupérer la météo pour le moment.";
  }
}

// OUTILS
function runTool(tool) {
  if (tool === "calculator") {
    addMessage(
      "Calculatrice : écris par exemple 25 × 4 dans le chat.",
      "bot"
    );
  }

  if (tool === "clock") {
    const now = new Date();

    addMessage(
      "Date : " + now.toLocaleDateString("fr-FR") +
      "\nHeure : " + now.toLocaleTimeString("fr-FR"),
      "bot"
    );
  }

  if (tool === "translate") {
    addMessage(
      "Traduction français vers anglais : écris « traduis : bonjour ».",
      "bot"
    );
  }
}

// SUGGESTIONS
function suggestMessage(message) {
  input.value = message;
  form.requestSubmit();
}

// INTELLIGENCE ARTIFICIELLE
let novaEngine = null;

let novaHistory = [
  {
    role: "system",
    content:
      "Tu es NOVA AI, un assistant utile. Tu réponds en français, clairement et naturellement."
  }
];

// CHARGEMENT DU MODÈLE
async function loadNOVA() {
  if (novaEngine) return novaEngine;

  if (!navigator.gpu) {
    throw new Error("WebGPU indisponible sur cet appareil.");
  }

  const webllm = await import(
    "https://esm.run/@mlc-ai/web-llm"
  );

  novaEngine = await webllm.CreateMLCEngine(
    "SmolLM2-360M-Instruct-q0f16-MLC",
    {
      initProgressCallback: progress => {
        console.log("Chargement NOVA :", progress.text);
      }
    }
  );

  return novaEngine;
}

// RÉPONSE DE NOVA
async function novaAnswer(message) {
  const msg = message.toLowerCase().trim();

  // MÉTÉO
  if (
    (msg.includes("météo") || msg.includes("temps")) &&
    msg.includes("paris")
  ) {
    return await getWeatherParis();
  }

  // DATE ET HEURE
  if (msg.includes("heure") || msg.includes("date")) {
    const now = new Date();

    return "Nous sommes le " +
      now.toLocaleDateString("fr-FR") +
      " et il est " +
      now.toLocaleTimeString("fr-FR") + ".";
  }

  // CALCULATRICE
  if (msg.startsWith("calcule ")) {
    return calculate(message.slice(8));
  }

  if (/^[0-9+\-*/().%×÷,\s]+$/.test(message)) {
    return calculate(message);
  }

  // TRADUCTION
  if (msg.startsWith("traduis :")) {
    return await translateText(message.slice(9).trim());
  }

  // IA LOCALE
  try {
    const engine = await loadNOVA();

    novaHistory.push({
      role: "user",
      content: message
    });

    const response = await engine.chat.completions.create({
      messages: novaHistory,
      temperature: 0.7,
      max_tokens: 400
    });

    const answer =
      response.choices[0].message.content ||
      "Je n'ai pas réussi à formuler une réponse.";

    novaHistory.push({
      role: "assistant",
      content: answer
    });

    if (novaHistory.length > 13) {
      novaHistory = [
        novaHistory[0],
        ...novaHistory.slice(-12)
      ];
    }

    return answer;

  } catch (error) {
    console.error("Erreur NOVA :", error);

    return "Impossible de démarrer mon IA locale : " +
      error.message;
  }
}

// ENVOI DES MESSAGES
if (form && input && chat && historyBox) {
  form.addEventListener("submit", async event => {
    event.preventDefault();

    const message = input.value.trim();
    if (!message) return;

    if (!conversations[activeChatIndex]) {
      createNewChat();
    }

    const conversation = conversations[activeChatIndex];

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

    if (
      conversation.messages.filter(m => m.type === "user").length === 1
    ) {
      conversation.title = message.slice(0, 25);
    }

    const loading = document.createElement("div");
    loading.className = "message bot";
    loading.textContent = "NOVA réfléchit...";
    chat.appendChild(loading);

    try {
      const answer = await novaAnswer(message);

      loading.remove();
      addMessage(answer, "bot");

      conversation.messages.push({
        text: answer,
        type: "bot"
      });

    } catch (error) {
      loading.remove();
      addMessage("Erreur : " + error.message, "bot");
    }

    input.disabled = false;
    input.focus();

    saveMemory();
    updateHistory();
  });
} else {
  console.error("NOVA : éléments HTML introuvables.");
}

// DÉMARRAGE
loadMemory();
