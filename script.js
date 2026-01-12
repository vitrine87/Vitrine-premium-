/* =====================================================
   1. SUPABASE CONFIG
===================================================== */
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

const supabase = createClient(
  "https://adfczvbuwotrrxohjubx.supabase.co",
  "sb_publishable_kAlDm365HVsCcC4_7Fc_lg_X1IPdfxK"
);

window.supabase = supabase;

/* =====================================================
   2. ESTADO GLOBAL
===================================================== */
let PRODUTOS = [];
let CATEGORIES = []; 
let WISHLIST = JSON.parse(localStorage.getItem("v_black_wish")) || [];
let USER = null;
let currentCategory = "todos";

/* =====================================================
   3. HELPERS & TOAST
===================================================== */
function sanitize(text) {
  const d = document.createElement("div");
  d.textContent = text || "";
  return d.innerHTML;
}

function debounce(func, timeout = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => { func.apply(this, args); }, timeout);
  };
}

window.showToast = (msg, icon = "info-circle") => {
  let c = document.getElementById("toast-container") || Object.assign(document.createElement("div"), { id: "toast-container", className: "toast-container" });
  if (!document.getElementById("toast-container")) document.body.appendChild(c);
  
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = `<i class="fas fa-${icon}"></i><span>${msg}</span>`;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3000);
};

function updateWishlistCounter() {
  const counter = document.getElementById("wishlist-count");
  if (counter) {
    const total = WISHLIST.length;
    counter.innerText = total;
    counter.style.display = total > 0 ? "flex" : "none";
  }
}

/* =====================================================
   4. EFEITOS VISUAIS & TIMERS (VERSÃO FLUIDEZ TOTAL)
==================================================== */
function initParticles() {
  if (!window.particlesJS) return;
  
  // Captura a cor de destaque atual para manter a identidade visual
  const accentColor = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#D4AF37";
  
  particlesJS("particles-js", {
    particles: {
      number: { 
        value: 100, // Aumentado para preencher melhor telas grandes
        density: { 
          enable: true, 
          value_area: 1000 // Distribuição mais espaçada e fluida
        } 
      },
      color: { value: accentColor },
      shape: { type: "circle" },
      opacity: { 
        value: 0.6, 
        random: true, 
        anim: { enable: true, speed: 1, opacity_min: 0.1, sync: false } 
      },
      size: { value: 2, random: true },
      line_linked: { 
        enable: true, 
        distance: 150, 
        color: accentColor, 
        opacity: 0.2, // Linhas sutis para estética premium
        width: 1 
      },
      move: { 
        enable: true,
        speed: 1.5, // Velocidade reduzida para maior elegância e fluidez
        direction: "none", 
        random: true,
        straight: false,
        out_mode: "out",
        attract: { 
          enable: true, 
          rotateX: 1200, // Suaviza a atração entre partículas
          rotateY: 1200 
        }
      }
    },
    interactivity: { 
      detect_on: "window", // Detecção global na janela para resposta imediata ao mouse
      events: { 
        onhover: { 
          enable: true, 
          mode: "grab" // Efeito de rede ao passar o cursor
        },
        onclick: { enable: true, mode: "push" } 
      },
      modes: {
        grab: { 
          distance: 200, 
          line_linked: { opacity: 0.4 } 
        }
      }
    },
    retina_detect: true // Otimização para telas de alta resolução
  });
}

function initTimers() {
  const timers = document.querySelectorAll(".flash-deal-timer");
  if (window.timerInterval) clearInterval(window.timerInterval);
  
  window.timerInterval = setInterval(() => {
    timers.forEach(t => {
      const expire = parseInt(t.dataset.expire);
      const diff = expire - new Date().getTime();
      if (diff > 0) {
        const h = Math.floor(diff / 3600000).toString().padStart(2, '0');
        const m = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
        const s = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
        t.querySelector(".timer-clock").innerText = `${h}:${m}:${s}`;
      } else {
        t.style.display = "none";
      }
    });
  }, 1000);
}

/* =====================================================
   5. RENDERIZAÇÃO
===================================================== */

function render(lista) {
  const grid = document.getElementById("productsGrid");
  if (!grid) return;
  grid.innerHTML = "";

  if (!lista || lista.length === 0) {
    grid.innerHTML = `<div style="color:white; grid-column:1/-1; text-align:center; padding:40px;">Nenhum produto encontrado.</div>`;
    return;
  }

  lista.forEach(p => {
    try {
      const isFav = WISHLIST.includes(p.id);
      const catObj = CATEGORIES.find(c => c.nome === p.categoria);
      const corOriginal = catObj ? catObj.cor_hex : '#D4AF37';
      const corParaExibir = (currentCategory === "todos") ? "#D4AF37" : corOriginal;

      const msgZap = encodeURIComponent(`Olha esse produto na Vitrine Black: ${p.nome}\nPreço: R$ ${p.precoPor}\nLink: ${p.link}`);

      const card = document.createElement("div");
      card.className = "card-wrap";
      card.style.setProperty('--card-color', corParaExibir); 
      
      card.innerHTML = `
        <div class="card-3d" style="border-color: ${corParaExibir}44">
          
          ${USER?.role === 'admin' ? `
            <div class="admin-actions">
                <button class="edit-btn" onclick="window.openEditModal('${p.id}')"><i class="fas fa-edit"></i></button>
                <button class="del-btn" onclick="window.deleteProduct('${p.id}')"><i class="fas fa-trash"></i></button>
            </div>
          ` : ''}

          <div class="card-actions">
            <a href="https://api.whatsapp.com/send?text=${msgZap}" target="_blank" class="share-btn">
              <i class="fab fa-whatsapp"></i>
            </a>
            <button class="wish-btn ${isFav ? 'active' : ''}" onclick="window.handleWish('${p.id}')">
              <i class="fas fa-heart"></i>
            </button>
          </div>
          
          ${p.descricao?.includes("#OFERTA") ? `
            <div class="flash-deal-timer" data-expire="${new Date().getTime() + 86400000}">
              <i class="fas fa-bolt"></i> <span class="timer-clock">00:00:00</span>
            </div>` : ""}

          <div class="card-img" style="background-image:url('${p.imagem_url}')"></div>
          
          <div class="card-info">
            <span class="badge-cat" style="background: ${corParaExibir}">${sanitize(p.categoria)}</span>
            <h3>${sanitize(p.nome)}</h3>
            <div class="card-price">
              ${p.precoDe ? `<span class="price-old">R$ ${p.precoDe}</span>` : ""}
              <span class="price-current" style="color: ${corParaExibir}">R$ ${p.precoPor}</span>
            </div>
            <a href="${p.link}" target="_blank" class="btn-buy" style="background: ${corParaExibir}; border-color: ${corParaExibir}">COMPRAR AGORA</a>
          </div>
        </div>`;
      grid.appendChild(card);
    } catch (e) { console.error("Erro no card:", e); }
  });
  initTimers();
}
/* =====================================================
   6. LÓGICA DE DADOS & TEMAS
===================================================== */
async function loadProdutos() {
  const grid = document.getElementById("productsGrid");
  if (grid) grid.innerHTML = Array(6).fill(0).map(() => `<div class="skeleton-card"></div>`).join('');

  const { data, error } = await supabase.from("produtos").select("*").order("created_at", { ascending: false });
  if (error) return console.error("Erro ao carregar:", error);

  PRODUTOS = data.map(p => ({
    id: p.id,
    nome: p.nome,
    precoDe: p.preco_de,
    precoPor: p.preco_por,
    imagem_url: p.imagem_url || p.imagem, 
    link: p.link || p.link_compra,
    categoria: p.categoria_nome || p.categoria,
    descricao: p.descricao
  }));

  render(PRODUTOS);
}

window.setTheme = (cat, color, btn) => {
  currentCategory = cat;
  document.querySelectorAll(".cat-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");

  document.documentElement.style.setProperty("--accent", color);
  const glow = document.getElementById("dynamic-glow");
  if (glow) glow.style.background = `radial-gradient(circle at 50% -20%, ${color} 0%, transparent 65%)`;

  initParticles();

  if (cat === 'favoritos') {
    render(PRODUTOS.filter(p => WISHLIST.includes(p.id)));
  } else {
    render(cat === "todos" ? PRODUTOS : PRODUTOS.filter(p => p.categoria === cat));
  }
};

/* =====================================================
   7. AÇÕES ADMIN & WISHLIST
===================================================== */
window.adminLogin = async () => {
  const email = document.getElementById("user-name").value;
  const password = document.getElementById("user-pass").value;
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return showToast(error.message, "exclamation-triangle");
  showToast("Bem-vindo, Admin", "crown");
  setTimeout(() => location.reload(), 800);
};

window.deleteProduct = async (id) => {
  if (!confirm("Remover este item definitivamente?")) return;
  const { error } = await supabase.from("produtos").delete().eq("id", id);
  if (error) return showToast("Erro ao deletar", "exclamation-triangle");
  showToast("Removido", "check");
  loadProdutos();
};

window.handleWish = (productId) => {
  const index = WISHLIST.indexOf(productId);
  const counter = document.getElementById("wishlist-count");
  
  if (index > -1) {
    WISHLIST.splice(index, 1);
    showToast("Removido dos favoritos", "heart-broken");
  } else {
    WISHLIST.push(productId);
    showToast("Adicionado aos favoritos!", "heart");
    if (counter) {
      counter.classList.remove("heart-pulse");
      void counter.offsetWidth; 
      counter.classList.add("heart-pulse");
      setTimeout(() => counter.classList.remove("heart-pulse"), 800);
    }
  }

  localStorage.setItem("v_black_wish", JSON.stringify(WISHLIST));
  updateWishlistCounter();
  
  if (currentCategory === 'favoritos') {
    render(PRODUTOS.filter(p => WISHLIST.includes(p.id)));
  } else {
    const filtrados = currentCategory === "todos" ? PRODUTOS : PRODUTOS.filter(p => p.categoria === currentCategory);
    render(filtrados);
  }
};

/* =====================================================
   8. SUBMIT FORMULÁRIO
===================================================== */
document.getElementById("productForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  showToast("Publicando...", "sync fa-spin");

  try {
    const file = document.getElementById("p-file").files[0];
    let finalImageUrl = document.getElementById("p-url").value;

    if (file) {
      const fileName = `${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from('produtos').upload(fileName, file);
      if (upErr) throw upErr;
      const { data: pUrl } = supabase.storage.from('produtos').getPublicUrl(fileName);
      finalImageUrl = pUrl.publicUrl;
    }

    let categoriaFinal = document.getElementById("p-cat-select").value;
    const novaCat = document.getElementById("new-cat-input").value.trim();
    if (novaCat) {
      const { error: catErr } = await supabase.from("categorias").insert([{ 
        nome: novaCat, 
        cor_hex: document.getElementById("new-cat-color").value 
      }]);
      if (!catErr) categoriaFinal = novaCat;
    }

    const { error: dbErr } = await supabase.from("produtos").insert([{
      nome: document.getElementById("p-nome").value,
      preco_de: document.getElementById("p-preco-de").value,
      preco_por: document.getElementById("p-preco-por").value,
      descricao: document.getElementById("p-desc").value,
      link: document.getElementById("p-link").value,
      imagem_url: finalImageUrl,
      categoria_nome: categoriaFinal
    }]);

    if (dbErr) throw dbErr;
    showToast("Produto publicado!", "check-circle");
    setTimeout(() => location.reload(), 1000);
  } catch (err) {
    showToast(err.message, "exclamation-triangle");
  }
});

/* =====================================================
   9. INITIALIZATION
===================================================== */
async function init() {
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    USER = { email: user.email, role: user.user_metadata?.role };
    if (USER.role === "admin") {
      const adminBtn = document.getElementById("openAdmin");
      if (adminBtn) adminBtn.style.display = "flex";
    }
  }

  const { data: cats } = await supabase.from("categorias").select("*");
  if (cats) {
    CATEGORIES = cats;
    const bar = document.getElementById("categoryBar");
    if (bar) {
        bar.innerHTML = `<button class="cat-btn active" id="btn-todos" onclick="window.setTheme('todos','#D4AF37',this)">TODOS</button>` + 
        cats.map(c => `
          <button class="cat-btn" style="--cat-color: ${c.cor_hex}" onclick="window.setTheme('${c.nome}','${c.cor_hex}',this)">
            ${c.nome.toUpperCase()}
          </button>
        `).join("");
    }
    const select = document.getElementById("p-cat-select");
    if (select) select.innerHTML = cats.map(c => `<option value="${c.nome}">${c.nome}</option>`).join("");
  }

  updateWishlistCounter();
  await loadProdutos();
  initParticles();
}


// --- VARIÁVEIS DE CONTROLO ---
let page = 0;
const perPage = 8; // Carrega de 8 em 8
let isLoading = false;
let hasMore = true;

// --- 1. PESQUISA POR VOZ ---
const voiceBtn = document.getElementById("voiceBtn");
if ('webkitSpeechRecognition' in window) {
    const recognition = new webkitSpeechRecognition();
    recognition.lang = "pt-BR";
    recognition.continuous = false;

    voiceBtn.onclick = () => {
        recognition.start();
        voiceBtn.classList.add("voice-active");
    };

    recognition.onresult = (event) => {
        const text = event.results[0][0].transcript;
        document.getElementById("searchInput").value = text;
        voiceBtn.classList.remove("voice-active");
        // Chama a sua função de filtro existente
        if (typeof filtrarProdutos === "function") filtrarProdutos(text);
    };

    recognition.onerror = () => voiceBtn.classList.remove("voice-active");
    recognition.onend = () => voiceBtn.classList.remove("voice-active");
}

// --- 2. EFEITO FADE NA TRANSIÇÃO (Ajuste na sua setTheme) ---
const originalSetTheme = window.setTheme;
window.setTheme = async (cat, color, btn) => {
    const grid = document.getElementById("productsGrid");
    grid.style.opacity = "0"; // Inicia o fade out

    setTimeout(async () => {
        // Reinicia a paginação ao mudar de categoria
        page = 0;
        hasMore = true;
        
        // Executa a lógica original (filtro e mudança de currentCategory)
        if (originalSetTheme) originalSetTheme(cat, color, btn);

        grid.style.opacity = "1"; // Fade in
    }, 400);
};

// --- 3. SCROLL INFINITO (Intersection Observer) ---
const loadMoreProducts = async () => {
    if (isLoading || !hasMore) return;
    isLoading = true;

    const start = page * perPage;
    const end = start + perPage - 1;

    // Busca no Supabase com range
    const { data, error } = await supabase
        .from('produtos')
        .select('*')
        .range(start, end)
        .order('created_at', { ascending: false });

    if (error) {
        console.error("Erro no Scroll Infinito:", error);
    } else {
        if (data.length < perPage) hasMore = false; // Se veio menos que o limite, acabou
        
        // Se for a primeira página, substitui. Se não, acumula.
        if (page === 0) {
            window.PRODUTOS_LISTA = data;
        } else {
            window.PRODUTOS_LISTA.push(...data);
        }

        render(window.PRODUTOS_LISTA);
        page++;
    }
    
    isLoading = false;
    document.getElementById("sentinel").style.display = hasMore ? "flex" : "none";
};

// Configura o Observador
const observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
        loadMoreProducts();
    }
}, { rootMargin: '200px' }); // Carrega 200px antes do utilizador chegar ao fim

observer.observe(document.getElementById("sentinel"));

/* =====================================================
   FUNÇÕES DE EDIÇÃO (ADMIN)
===================================================== */

// 1. Abre o modal e preenche os campos com os dados atuais
window.openEditModal = (id) => {
    const p = PRODUTOS_LISTA.find(item => item.id === id);
    if (!p) return;

    document.getElementById("edit-p-id").value = p.id;
    document.getElementById("edit-p-nome").value = p.nome;
    document.getElementById("edit-p-preco-de").value = p.preco_de || "";
    document.getElementById("edit-p-preco-por").value = p.preco_por;
    document.getElementById("edit-p-link").value = p.link || p.link_compra;
    document.getElementById("edit-p-url").value = p.imagem_url || p.imagem;
    document.getElementById("edit-p-desc").value = p.descricao || "";

    // Preenche o select de categorias do modal de edição
    const select = document.getElementById("edit-p-cat-select");
    select.innerHTML = CATEGORIES.map(c => 
        `<option value="${c.nome}" ${c.nome === p.categoria_nome ? 'selected' : ''}>${c.nome}</option>`
    ).join("");

    document.getElementById("modalEdit").classList.add("active");
};

// 2. Envia a atualização para o Supabase
document.getElementById("editProductForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    showToast("Atualizando...", "sync fa-spin");

    const id = document.getElementById("edit-p-id").value;
    const updateData = {
        nome: document.getElementById("edit-p-nome").value,
        preco_de: document.getElementById("edit-p-preco-de").value,
        preco_por: document.getElementById("edit-p-preco-por").value,
        link: document.getElementById("edit-p-link").value,
        imagem_url: document.getElementById("edit-p-url").value,
        categoria_nome: document.getElementById("edit-p-cat-select").value,
        descricao: document.getElementById("edit-p-desc").value
    };

    const { error } = await supabase.from("produtos").update(updateData).eq("id", id);

    if (error) {
        showToast(error.message, "exclamation-triangle");
    } else {
        showToast("Produto atualizado!", "check-circle");
        document.getElementById("modalEdit").classList.remove("active");
        loadMoreProducts(true); // Recarrega a vitrine
    }
});

const themeBtn = document.getElementById('theme-toggle');
themeBtn.addEventListener('click', () => {
    document.body.classList.toggle('light-mode');
    const isLight = document.body.classList.contains('light-mode');
    themeBtn.innerHTML = isLight ? '<i class="fas fa-moon"></i>' : '<i class="fas fa-sun"></i>';
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
});
init();