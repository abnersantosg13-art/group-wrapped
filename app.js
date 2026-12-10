const fileInput = document.querySelector("#file-input");
const errorBox = document.querySelector("#error");
const results = document.querySelector("#results");
const home = document.querySelector("#home");
const storyStage = document.querySelector("#story-stage");
const progress = document.querySelector("#story-progress");
const counter = document.querySelector("#story-counter");
const shareButton = document.querySelector("#share-button");
const shareStatus = document.querySelector("#share-status");
let stories = [];
let currentStory = 0;
let touchStartX = 0;

fileInput.addEventListener("change", async (event) => {
  errorBox.textContent = "";
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const messages = normalizeMessages(data);
    if (!messages.length) throw new Error("Não encontrei mensagens nesse JSON. Confira se selecionou message_1.json da conversa.");
    renderRecap(messages);
  } catch (error) {
    errorBox.textContent = error.message || "Não foi possível ler esse arquivo.";
  }
});

function normalizeMessages(data) {
  const source = Array.isArray(data) ? data : data.messages;
  if (!Array.isArray(source)) return [];
  return source.map(m => ({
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
function extractText(content) { return decodeText(content); }

function renderRecap(messages) {
  const people = new Map(), emojiCounts = new Map(), hourCounts = Array(24).fill(0), dayCounts = new Map();
  let totalWords = 0;
  for (const msg of messages) {
    people.set(msg.sender, (people.get(msg.sender) || 0) + 1);
    const date = new Date(msg.timestamp < 1e12 ? msg.timestamp * 1000 : msg.timestamp);
    hourCounts[date.getHours()]++;
    const day = date.toLocaleDateString("pt-BR");
    dayCounts.set(day, (dayCounts.get(day) || 0) + 1);
    totalWords += (msg.text.match(/\b[\p{L}\p{N}']+\b/gu) || []).length;
    for (const emoji of (msg.text.match(/\p{Extended_Pictographic}/gu) || [])) emojiCounts.set(emoji, (emojiCounts.get(emoji) || 0) + 1);
  }
  const sortedPeople = [...people.entries()].sort((a,b) => b[1]-a[1]);
  const topPerson = sortedPeople[0];
  const topEmoji = [...emojiCounts.entries()].sort((a,b) => b[1]-a[1])[0];
  const busiestDay = [...dayCounts.entries()].sort((a,b) => b[1]-a[1])[0];
  const peakHour = hourCounts.indexOf(Math.max(...hourCounts));
  const dates = messages.map(m => new Date(m.timestamp < 1e12 ? m.timestamp * 1000 : m.timestamp)).sort((a,b)=>a-b);
  const period = dates.length ? dates[0].toLocaleDateString("pt-BR") + " — " + dates.at(-1).toLocaleDateString("pt-BR") : "Período não identificado";
  const number = n => Number(n).toLocaleString("pt-BR");
  const topThree = sortedPeople.slice(0,3);
  const totalMessages = number(messages.length);
  const participants = number(people.size);
  const words = number(totalWords);

  stories = [
    {className:"story-cover", kicker:"A RETROSPECTIVA DO GRUPO", title:"Vocês não sabem ficar em silêncio.", subtitle:"E ainda bem. Chegou a hora de rever essa história.", sticker:"✳", footer:"GROUP WRAPPED"},
    {className:"story-purple", kicker:"É MUITA CONVERSA!", title:totalMessages, subtitle:"mensagens trocadas nessa conversa.", sticker:"💬", footer:"Uma notificação atrás da outra."},
    {className:"story-orange", kicker:"UMA TURMA INTEIRA", title:participants, subtitle:"participantes fizeram parte dessa história.", sticker:"🫶", footer:"Cada um com seu jeito."},
    {className:"story-pink", kicker:"NÃO FALTOU ASSUNTO", title:words, subtitle:"palavras passaram por esse grupo.", sticker:"🗯️", footer:"E quantas ainda ficaram por dizer?"},
    {className:"story-green", kicker:"A PESSOA MAIS PRESENTE", title:topPerson?.[0] || "—", subtitle:number(topPerson?.[1] || 0) + " mensagens enviadas.", sticker:"🏆", footer:"O teclado trabalhou bastante."},
    {className:"story-blue", kicker:"O EMOJI OFICIAL", title:topEmoji?.[0] || "🤔", subtitle:topEmoji ? number(topEmoji[1]) + " aparições." : "Nenhum emoji apareceu.", sticker:"✨", footer:"Uma imagem vale mil mensagens."},
    {className:"story-orange", kicker:"O DIA MAIS AGITADO", title:busiestDay?.[0] || "—", subtitle:number(busiestDay?.[1] || 0) + " mensagens em um só dia.", sticker:"📆", footer:"Horário de pico: " + String(peakHour).padStart(2,"0") + ":00"},
    {className:"story-purple", kicker:"O PÓDIO DO GRUPO", title:topThree.map((p,i)=>(i+1)+ "º  " + p[0]).join("\n") || "—", subtitle:topThree.map(p=>number(p[1])+" mensagens").join("  •  "), sticker:"🥇", footer:"Período: " + period},
    {className:"story-finale", kicker:"ESSA FOI A HISTÓRIA DE VOCÊS", title:"Até a próxima temporada.", subtitle:totalMessages + " mensagens. " + participants + " pessoas. Uma história só.", sticker:"💜", footer:"GROUP WRAPPED"}
  ];
  currentStory = 0;
  progress.innerHTML = stories.map((_,i)=>'<span class="progress-segment"><i></i></span>').join("");
  home.classList.add("hidden");
  results.classList.remove("hidden");
  shareStatus.textContent = "";
  showStory();
}

function showStory() {
  const story = stories[currentStory];
  storyStage.innerHTML = '<article class="story-card '+story.className+'"><div class="story-orbit orbit-one"></div><div class="story-orbit orbit-two"></div><div class="story-content"><div class="story-kicker">'+escapeHtml(story.kicker)+'</div><div class="story-big">'+escapeHtml(story.title).replace(/\n/g,"<br>")+'</div><p class="story-subtitle">'+escapeHtml(story.subtitle)+'</p></div><div class="story-sticker">'+story.sticker+'</div><div class="story-footer">'+escapeHtml(story.footer)+'</div></article>';
  [...progress.children].forEach((segment,i)=>segment.classList.toggle("done",i<=currentStory));
  counter.textContent = (currentStory+1)+" / "+stories.length;
  document.querySelector("#prev-story").disabled = currentStory===0;
  document.querySelector("#next-story").textContent = currentStory===stories.length-1 ? "↻" : "›";
  storyStage.querySelector(".story-card").classList.remove("enter");
  requestAnimationFrame(()=>storyStage.querySelector(".story-card")?.classList.add("enter"));
}
function nextStory() { if(currentStory<stories.length-1){currentStory++;showStory();} else {currentStory=0;showStory();} }
function previousStory() { if(currentStory>0){currentStory--;showStory();} }
document.querySelector("#next-story").addEventListener("click",nextStory);
document.querySelector("#prev-story").addEventListener("click",previousStory);
document.addEventListener("keydown",event=>{
  if(results.classList.contains("hidden")) return;
  if(event.key==="ArrowRight") nextStory();
  if(event.key==="ArrowLeft") previousStory();
});
storyStage.addEventListener("touchstart",event=>{touchStartX=event.changedTouches[0].screenX;},{passive:true});
storyStage.addEventListener("touchend",event=>{
  const delta=event.changedTouches[0].screenX-touchStartX;
  if(Math.abs(delta)>45){ if(delta<0) nextStory(); else previousStory(); }
},{passive:true});

const shareChatButton = document.querySelector("#share-chat-button");
shareChatButton.addEventListener("click", async () => {
  if (!stories.length) return;
  shareChatButton.disabled = true;
  shareChatButton.textContent = "Preparando...";
  shareStatus.textContent = "Abrindo as opções para enviar...";
  try {
    const card = storyStage.querySelector(".story-card");
    const canvas = await html2canvas(card, { scale: 2, backgroundColor: null, logging: false });
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Não foi possível criar o card.");
    const file = new File([blob], "group-wrapped-card.png", { type: "image/png" });
    const shareData = {
      title: "Group Wrapped",
      text: "Olha esse momento da retrospectiva do nosso grupo! ✨"
    };
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ ...shareData, files: [file] });
      shareStatus.textContent = "Escolha uma conversa no aplicativo que abrir.";
    } else if (navigator.share) {
      await navigator.share(shareData);
      shareStatus.textContent = "Escolha uma conversa para enviar o texto. Para enviar a imagem, use o botão de baixar todos os cards.";
    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareData.text);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      shareStatus.textContent = "Texto copiado e card baixado. Abra uma conversa e anexe a imagem.";
    } else {
      throw new Error("Este navegador não oferece compartilhamento direto.");
    }
  } catch (error) {
    if (error.name !== "AbortError") shareStatus.textContent = "Não consegui abrir o compartilhamento. Tente pelo celular ou baixe os cards.";
  } finally {
    shareChatButton.disabled = false;
    shareChatButton.textContent = "✉ Enviar para uma conversa";
  }
});

shareButton.addEventListener("click",async()=>{
  if(!stories.length || typeof html2canvas!=="function"){shareStatus.textContent="Atualize a página e tente novamente.";return;}
  shareButton.disabled=true;
  shareButton.textContent="Preparando os stories...";
  shareStatus.textContent="Criando todas as telas da retrospectiva…";
  const originalIndex=currentStory;
  try{
    const files=[];
    for(let i=0;i<stories.length;i++){
      currentStory=i; showStory();
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const canvas=await html2canvas(storyStage.querySelector(".story-card"),{scale:2,backgroundColor:null,logging:false});
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
      if(!blob) throw new Error("Falha ao criar uma das telas.");
      files.push(new File([blob],"group-wrapped-"+String(i+1).padStart(2,"0")+".png",{type:"image/png"}));
    }
    if(navigator.share && navigator.canShare?.({files})){
      await navigator.share({title:"Group Wrapped",text:"A retrospectiva completa do nosso grupo! ✨",files});
      shareStatus.textContent="Todas as telas estão prontas para compartilhar!";
    }else{
      for(const file of files){
        const url=URL.createObjectURL(file), link=document.createElement("a");
        link.href=url;link.download=file.name;link.click();URL.revokeObjectURL(url);
        await new Promise(resolve=>setTimeout(resolve,180));
      }
      shareStatus.textContent="As telas foram baixadas uma por uma. Agora você pode postar como Stories!";
    }
  }catch(error){
    if(error.name!=="AbortError") shareStatus.textContent="Não consegui preparar as telas. Tente novamente.";
  }finally{
    currentStory=originalIndex;showStory();
    shareButton.disabled=false;
    shareButton.textContent="↗ Compartilhar retrospectiva";
  }
});

document.querySelector("#reset-button").addEventListener("click",()=>{
  results.classList.add("hidden");home.classList.remove("hidden");fileInput.value="";errorBox.textContent="";
  window.scrollTo({top:0,behavior:"smooth"});
});
function escapeHtml(value){
  return String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
