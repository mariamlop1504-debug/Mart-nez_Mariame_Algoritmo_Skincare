// =====================
// 1) PRODUCTOS
// =====================

const productos = [
  "Limpiador Gel Neutro",
  "Serum Vitamina C 15%",
  "Retinol 0.3%",
  "Protector Solar SPF50+",
  "Niacinamida 10%",
  "Ácido Hialurónico",
  "Crema Hidratante Ceramidas",
  "Tónico Exfoliante AHA",
  "Contorno de Ojos Cafeína",
  "Mascarilla Calmante Aloe"
];

// =====================
// 2) SEGMENTOS Y CONTEXTOS
// =====================

const segmentos = {
  "G": "Piel Grasa",
  "S": "Piel Seca",
  "M": "Piel Mixta",
  "A": "Piel Sensible",
  "E": "Anti-edad"
};

const contextos = {
  "H": "¿Cuál recomiendas para HIDRATACIÓN?",
  "AC": "¿Cuál recomiendas para ACNÉ?",
  "L": "¿Cuál recomiendas para LUMINOSIDAD?",
  "P": "¿Cuál recomiendas para PROTECCIÓN diaria?",
  "R": "¿Cuál recomiendas para REDUCIR ARRUGAS?"
};

// =====================
// 3) CONFIGURACIÓN ELO
// =====================

const RATING_INICIAL = 1000;
const K = 32;
const STORAGE_KEY = "skinrank_state_v1";

// =====================
// 4) ESTADO
// =====================

function defaultState(){
  const buckets = {};

  for (const seg of Object.keys(segmentos)){
    for (const ctx of Object.keys(contextos)){
      const key = `${seg}__${ctx}`;
      buckets[key] = {};
      productos.forEach(p => buckets[key][p] = RATING_INICIAL);
    }
  }

  return { buckets, votes: [] };
}

function loadState(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return defaultState();
  return JSON.parse(raw);
}

function saveState(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

let state = loadState();

// =====================
// 5) ELO
// =====================

function expectedScore(ra, rb){
  return 1 / (1 + Math.pow(10, (rb - ra) / 400));
}

function updateElo(bucket, a, b, winner){
  const ra = bucket[a];
  const rb = bucket[b];

  const ea = expectedScore(ra, rb);
  const eb = expectedScore(rb, ra);

  const sa = winner === "A" ? 1 : 0;
  const sb = winner === "B" ? 1 : 0;

  bucket[a] = ra + K * (sa - ea);
  bucket[b] = rb + K * (sb - eb);
}

// =====================
// 6) UTILIDADES
// =====================

function randomPair(){
  const a = productos[Math.floor(Math.random() * productos.length)];
  let b = a;
  while (b === a){
    b = productos[Math.floor(Math.random() * productos.length)];
  }
  return [a, b];
}

function bucketKey(seg, ctx){
  return `${seg}__${ctx}`;
}

function topN(bucket, n=10){
  const arr = Object.entries(bucket)
    .map(([producto, rating]) => ({producto, rating}))
    .sort((a,b) => b.rating - a.rating);

  return arr.slice(0, n);
}

// =====================
// 7) UI
// =====================

const segmentSelect = document.getElementById("segmentSelect");
const contextSelect = document.getElementById("contextSelect");
const labelA = document.getElementById("labelA");
const labelB = document.getElementById("labelB");
const questionEl = document.getElementById("question");
const topBox = document.getElementById("topBox");

let currentA = null;
let currentB = null;

function fillSelect(select, obj){
  select.innerHTML = "";
  for (const [k,v] of Object.entries(obj)){
    const opt = document.createElement("option");
    opt.value = k;
    opt.textContent = v;
    select.appendChild(opt);
  }
}

fillSelect(segmentSelect, segmentos);
fillSelect(contextSelect, contextos);

function refreshQuestion(){
  questionEl.textContent = contextos[contextSelect.value];
}

function newDuel(){
  [currentA, currentB] = randomPair();
  labelA.textContent = currentA;
  labelB.textContent = currentB;
  refreshQuestion();
}

function renderTop(){
  const bucket = state.buckets[bucketKey(segmentSelect.value, contextSelect.value)];
  const rows = topN(bucket);

  topBox.innerHTML = rows.map((r,i)=>`
    <div class="toprow">
      <div><b>${i+1}.</b> ${r.producto}</div>
      <div>${r.rating.toFixed(1)}</div>
    </div>
  `).join("");
}

function vote(winner){
  const key = bucketKey(segmentSelect.value, contextSelect.value);
  const bucket = state.buckets[key];

  updateElo(bucket, currentA, currentB, winner);

  state.votes.push({
    segmento: segmentos[segmentSelect.value],
    contexto: contextos[contextSelect.value],
    A: currentA,
    B: currentB,
    ganador: winner === "A" ? currentA : currentB
  });

  saveState();
  renderTop();
  newDuel();
}

document.getElementById("btnA").onclick = () => vote("A");
document.getElementById("btnB").onclick = () => vote("B");
document.getElementById("btnNewPair").onclick = newDuel;
document.getElementById("btnShowTop").onclick = renderTop;

document.getElementById("btnReset").onclick = () => {
  if(confirm("¿Reiniciar todo el ranking?")){
    state = defaultState();
    saveState();
    renderTop();
    newDuel();
  }
};

document.getElementById("btnExport").onclick = () => {
  const rows = state.votes.map(v =>
    `${v.segmento},${v.contexto},${v.A},${v.B},${v.ganador}`
  );

  const blob = new Blob([rows.join("\n")], {type: "text/csv"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "skinrank_votos.csv";
  a.click();
};

newDuel();
renderTop();
refreshQuestion();
