const fileInput = document.querySelector("#file-input");
const errorBox = document.querySelector("#error");
const results = document.querySelector("#results");
const home = document.querySelector("#home");
const shareButton = document.querySelector("#share-button");
const shareStatus = document.querySelector("#share-status");
let currentShareText = "";

fileInput.addEventListener("change", async (event) => {
  errorBox.textContent = "";
  const file = event.target.files?.[0];
  if (!file) return;

  try {
    const raw = await file.text();
    const data = JSON.parse(raw);
    const messages = normalizeMessages(data);
    if (!messages.length) throw new Error("Não encontrei mensagens nesse JSON. Confira se selecionou message_1.json da conversa.");
    renderRecap(messages, data);
  } catch (error) {
    errorBox.textContent = error.message || "Não foi possível ler esse arquivo.";
  }
});

shareButton.addEventListener("click", async () => {
  if (!currentShareText) return;
  if (typeof html2canvas !== "function") {
    shareStatus.textContent = "Não consegui carregar o gerador de imagem. Atualize a página e tente novamente.";
    return;
  }

  shareButton.disabled = true;
  shareButton.textContent = "Preparando imagem...";
  shareStatus.textContent = "Montando todos os cards da retrospectiva…";

  try {
    const canvas = await html2canvas(results, {
      backgroundColor: "#101014",
      scale: 2,
      useCORS: true,
      logging: false,
      ignoreElements: element => element.matches?.(".result-actions, #share-status")
    });

    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Não foi possível criar a imagem.");
    const imageFile = new File([blob], "group-wrapped-retrospectiva.png", { type: "image/png" });

    if (navigator.share && navigator.canShare?.({ files: [imageFile] })) {
      await navigator.share({
        title: "Minha retrospectiva — Group Wrapped",
        text: "Olha a retrospectiva completa do nosso grupo! ✨",
        files: [imageFile]
      });
      shareStatus.textContent = "Retrospectiva completa compartilhada!";
    } else {
      const imageUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = imageUrl;
      link.download = imageFile.name;
      link.click();
      URL.revokeObjectURL(imageUrl);
      shareStatus.textContent = "Imagem completa salva! Agora é só anexar no Instagram ou enviar no grupo.";
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      shareStatus.textContent = "Não consegui gerar a imagem. Atualize a página e tente novamente.";
    }
  } finally {
    shareButton.disabled = false;
    shareButton.textContent = "↗ Compartilhar tudo (imagem)";
  }
});

document.querySelector("#reset-button").addEventListener("click", () => {
  results.classList.add("hidden");
  home.classList.remove("hidden");
  fileInput.value = "";
  errorBox.textContent = "";
  window.scrollTo({ top: 0, behavior: "smooth" });
});

function normalizeMessages(data) {
  // Exportação do Instagram costuma usar a chave "messages".
  const source = Array.isArray(data) ? data : data.messages;
  if (!Array.isArray(source)) return [];

  return source.map((m) => ({
    sender: decodeText(m.sender_name) || "Pessoa não identificada",
    text: extractText(m.content),
    timestamp: Number(m.timestamp_ms || m.timestamp || 0)
  })).filter(m => m.timestamp > 0);
}

function decodeText(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(part => typeof part === "string" ? part : part?.text || "").join("");
  return "";
}

function extractText(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map(part => typeof part === "string" ? part : part?.text || "").join("");
  return "";
}

function renderRecap(messages) {
  const people = new Map();
  const emojiCounts = new Map();
  const hourCounts = Array(24).fill(0);
  const dayCounts = new Map();
  let totalWords = 0;

  for (const msg of messages) {
    people.set(msg.sender, (people.get(msg.sender) || 0) + 1);
    const date = new Date(msg.timestamp < 1e12 ? msg.timestamp * 1000 : msg.timestamp);
    hourCounts[date.getHours()]++;
    const day = date.toLocaleDateString("pt-BR");
    dayCounts.set(day, (dayCounts.get(day) || 0) + 1);
    totalWords += (msg.text.match(/\b[\p{L}\p{N}']+\b/gu) || []).length;

    for (const emoji of (msg.text.match(/\p{Extended_Pictographic}/gu) || [])) {
      emojiCounts.set(emoji, (emojiCounts.get(emoji) || 0) + 1);
    }
  }

  const topPerson = [...people.entries()].sort((a,b) => b[1]-a[1])[0];
  const topEmoji = [...emojiCounts.entries()].sort((a,b) => b[1]-a[1])[0];
  const busiestDay = [...dayCounts.entries()].sort((a,b) => b[1]-a[1])[0];
  const peakHour = hourCounts.indexOf(Math.max(...hourCounts));
  const sortedPeople = [...people.entries()].sort((a,b) => b[1]-a[1]);
  const dateValues = messages.map(m => new Date(m.timestamp < 1e12 ? m.timestamp * 1000 : m.timestamp)).sort((a,b)=>a-b);
  const period = dateValues.length ? `${dateValues[0].toLocaleDateString("pt-BR")} — ${dateValues.at(-1).toLocaleDateString("pt-BR")}` : "Período não identificado";

  const topThree = sortedPeople.slice(0, 3).map((person, index) => `${index + 1}. ${person[0]} (${person[1]} mensagens)`).join("\n");
  currentShareText = [
    "✨ Minha retrospectiva do grupo — Group Wrapped",
    `${messages.length.toLocaleString("pt-BR")} mensagens • ${people.size} participantes • ${totalWords.toLocaleString("pt-BR")} palavras`,
    `🏆 Quem mais falou: ${topPerson?.[0] || "—"}`,
    `😂 Emoji mais usado: ${topEmoji?.[0] || "—"}`,
    `📅 Dia mais movimentado: ${busiestDay?.[0] || "—"}`,
    "🥇 Top participantes:",
    topThree || "Sem ranking disponível."
  ].join("\n");
  shareStatus.textContent = "";
  document.querySelector("#group-title").textContent = "O resumo de vocês";
  document.querySelector("#stats-grid").innerHTML = [
    stat("MENSAGENS ENVIADAS", messages.length.toLocaleString("pt-BR"), "A conversa não parou"),
    stat("PARTICIPANTES", people.size, "Vozes nessa história"),
    stat("PALAVRAS", totalWords.toLocaleString("pt-BR"), "E muitos assuntos")
  ].join("");

  const cards = [
    card("A PESSOA MAIS PRESENTE", topPerson?.[0] || "—", `${topPerson?.[1] || 0} mensagens`, "🏆", "card-purple"),
    card("O EMOJI DO GRUPO", topEmoji?.[0] || "🤔", topEmoji ? `${topEmoji[1]} vezes usado` : "Nenhum emoji encontrado", "✨", "card-pink"),
    card("DIA MAIS MOVIMENTADO", busiestDay?.[0] || "—", `${busiestDay?.[1] || 0} mensagens`, "📆", "card-orange"),
    card("HORÁRIO DE PICO", `${String(peakHour).padStart(2,"0")}:00`, "Quando o grupo fica online", "🌙", "card-green")
  ];
  document.querySelector("#cards-grid").innerHTML = cards.join("") +
    `<article class="recap-card card-purple"><div class="card-kicker">O TOP 3 DO GRUPO</div><div class="card-main"><strong>${sortedPeople.slice(0,3).map((p,i)=>`${i+1}. ${escapeHtml(p[0])}`).join("<br>") || "—"}</strong><span>Quem mais apareceu na conversa</span></div><div class="card-emoji">🥇 🥈 🥉</div></article>` +
    `<article class="recap-card card-green"><div class="card-kicker">A LINHA DO TEMPO</div><div class="card-main"><strong>${period}</strong><span>O período analisado</span></div><div class="card-emoji">💚</div></article>`;

  home.classList.add("hidden");
  results.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function stat(label, value, sub) {
  return `<article class="stat"><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-sub">${sub}</div></article>`;
}
function card(kicker, title, subtitle, emoji, color) {
  return `<article class="recap-card ${color}"><div class="card-kicker">${kicker}</div><div class="card-main"><strong>${escapeHtml(String(title))}</strong><span>${escapeHtml(subtitle)}</span></div><div class="card-emoji">${emoji}</div></article>`;
}
function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
}
