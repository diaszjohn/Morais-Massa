/* ==========================================================================
   INTERFACE E EVENTOS — MORAIS & MASSA TORTERIA
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);
  const all = (sel) => document.querySelectorAll(sel);

  const drawer = $("cart-drawer");
  const overlay = $("cart-overlay");
  const form = $("checkout-form");
  const cidadeSelect = $("entrega-cidade");
  const outraCidadeInput = $("entrega-outra-cidade");
  const trocoInput = $("troco-valor");
  const dataOutro = $("data-outro");
  const camposCliente = ["cliente-nome", "entrega-rua", "entrega-numero", "entrega-bairro", "entrega-referencia"];

  let aberta = null;
  let passo = 1;
  let dataEncomenda = "";
  let diaEscolhido = "";
  let toastTimeout = null;
  let focoAnterior = null;

  Carrinho.carregar();
  restaurarCliente();
  atualizarStatusLoja();
  setInterval(atualizarStatusLoja, 30000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) atualizarStatusLoja();
  });

  function atualizarStatusLoja() {
    const status = Regras.verificarStatusLoja();
    if (status.aberta === aberta) return; // só redesenha quando abre ou fecha
    aberta = status.aberta;
    $("store-status-text").textContent = status.texto;
    $("store-status-badge").classList.toggle("closed", !aberta);
    $("closed-banner").classList.toggle("hidden", aberta);
    $("closed-cart").classList.toggle("hidden", aberta);
    renderizarCardapio();
    atualizarSacola();
  }

  function mostrarToast(mensagem) {
    const toast = $("toast");
    // dentro da sacola o aviso precisa continuar visível
    toast.textContent = mensagem;
    toast.classList.add("show");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function controleQtd(id, nome, qtd) {
    return `
      <div class="qty-control-inline">
        <button type="button" class="qty-btn" data-action="dec" data-id="${id}" aria-label="Tirar um: ${nome}">−</button>
        <span class="qty-value tabular">${qtd}</span>
        <button type="button" class="qty-btn" data-action="inc" data-id="${id}" aria-label="Pôr mais um: ${nome}" ${aberta ? "" : "disabled"}>+</button>
      </div>`;
  }

  function acaoHtml(p) {
    const qtd = Carrinho.obterQuantidadeItem(p.id);
    if (qtd > 0) return controleQtd(p.id, p.nome, qtd);
    if (!aberta) return "";
    return `<button type="button" class="add-btn" data-action="add" data-id="${p.id}" aria-label="Adicionar ${p.nome}">+</button>`;
  }

  function renderizarCardapio() {
    all("[data-grid]").forEach((grid) => {
      grid.innerHTML = PRODUTOS.filter((p) => p.secao === grid.dataset.grid)
        .map((p) => `
          <article class="product-card">
            <div class="product-image-wrap">
              <img src="${p.imagem}" alt="${p.nome}" class="product-image" width="600" height="800" />
            </div>
            <div class="product-body">
              <h3 class="product-title">${p.nomeCurto}</h3>
              <p class="product-desc">${p.descricao}</p>
              <div class="product-footer">
                <strong class="product-price tabular">${Regras.formatarMoeda(p.preco)}</strong>
                ${acaoHtml(p)}
              </div>
            </div>
          </article>`)
        .join("");
    });
  }

  function subtotalEncomenda() {
    return Carrinho.itens
      .filter((i) => i.categoria === "encomenda")
      .reduce((acc, i) => acc + i.preco * i.qtd, 0);
  }

  function resumoAtual() {
    return Regras.calcularResumo(Carrinho.obterSubtotal(), cidadeSelect.value, subtotalEncomenda());
  }

  function atualizarDatas() {
    const hoje = Regras.agoraNaLoja().data;
    const amanha = Regras.somarDias(hoje, 1);
    all(".date-btn").forEach((btn) => {
      const dia = btn.dataset.day;
      if (dia !== "outro") {
        const iso = Regras.somarDias(hoje, Number(dia));
        const texto = Regras.formatarData(iso);
        btn.textContent = dia === "1" ? `Amanhã ${texto}` : texto;
        btn.dataset.iso = iso;
      }
      btn.setAttribute("aria-pressed", String(dia === diaEscolhido));
    });
    dataOutro.min = amanha;
    dataOutro.classList.toggle("hidden", diaEscolhido !== "outro");
    if (dataEncomenda && dataEncomenda < amanha) dataEncomenda = "";
  }

  function atualizarSacola() {
    const total = Carrinho.obterTotalItens();
    const temEncomenda = Carrinho.contemEncomenda();

    $("header-cart-count").textContent = total;
    $("floating-cart-count").textContent = total === 1 ? "1 item" : `${total} itens`;
    $("floating-cart-total").textContent = Regras.formatarMoeda(Carrinho.obterSubtotal());
    $("floating-cart-bar").classList.toggle("hidden", total === 0);
    document.body.classList.toggle("has-cart", total > 0);
    $("cart-empty-state").classList.toggle("hidden", total > 0);
    $("cart-filled-state").classList.toggle("hidden", total === 0);
    if (total === 0) passo = 1;

    $("cart-items-list").innerHTML = Carrinho.itens
      .map((item) => `
        <div class="cart-item">
          <div class="cart-item-info">
            <div class="cart-item-name">${item.nome}</div>
            <div class="cart-item-price tabular">${Regras.formatarMoeda(item.preco * item.qtd)}</div>
          </div>
          ${controleQtd(item.id, item.nome, item.qtd)}
        </div>`)
      .join("");

    $("date-box").classList.toggle("hidden", !temEncomenda);
    if (temEncomenda) atualizarDatas();

    $("step-items").classList.toggle("hidden", passo !== 1);
    $("step-delivery").classList.toggle("hidden", passo !== 2);
    $("send-area").classList.toggle("hidden", passo !== 2);
    $("next-btn").classList.toggle("hidden", passo !== 1);
    $("next-btn").disabled = !aberta;
    $("send-btn").disabled = !aberta;

    $("payment-title").textContent = temEncomenda ? "Como paga o restante?" : "Forma de pagamento";
    $("sinal-note").classList.toggle("hidden", !temEncomenda);
    all(".summary-sinal").forEach((el) => el.classList.toggle("hidden", !temEncomenda));

    const resumo = resumoAtual();
    $("summary-subtotal").textContent = resumo.subtotalTexto;
    $("summary-frete").textContent = resumo.freteTexto;
    $("summary-total").textContent = resumo.totalTexto;
    $("summary-sinal").textContent = resumo.sinalTexto;
    $("summary-restante").textContent = resumo.restanteTexto;
  }

  function irParaPasso(n) {
    passo = n;
    atualizarSacola();
    drawer.querySelector(".drawer-body").scrollTop = 0;
  }

  function abrirSacola() {
    focoAnterior = document.activeElement;
    if (diaEscolhido && !dataValida()) diaEscolhido = "";
    atualizarStatusLoja();
    irParaPasso(1);
    overlay.classList.remove("hidden");
    drawer.removeAttribute("inert");
    drawer.classList.add("open");
    document.body.style.overflow = "hidden";
    $("close-cart-btn").focus({ preventScroll: true });
  }

  function fecharSacola() {
    overlay.classList.add("hidden");
    drawer.classList.remove("open");
    drawer.setAttribute("inert", "");
    document.body.style.overflow = "";
    if (focoAnterior && focoAnterior.isConnected) focoAnterior.focus({ preventScroll: true });
  }

  $("header-cart-btn").addEventListener("click", abrirSacola);
  $("open-cart-bar-btn").addEventListener("click", abrirSacola);
  $("close-cart-btn").addEventListener("click", fecharSacola);
  $("empty-continue-btn").addEventListener("click", fecharSacola);
  overlay.addEventListener("click", fecharSacola);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer.classList.contains("open")) fecharSacola();
  });

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action !== "dec") {
      atualizarStatusLoja();
      if (!aberta) {
        mostrarToast("Estamos fechados. Os pedidos voltam às 8h.");
        return;
      }
    }
    if (action === "add") {
      Carrinho.adicionar(id);
      mostrarToast("Adicionado à sacola");
    } else {
      Carrinho.alterarQuantidade(id, action === "inc" ? 1 : -1);
    }
    renderizarCardapio();
    atualizarSacola();
  });

  $("clear-cart-btn").addEventListener("click", () => {
    Carrinho.limpar();
    renderizarCardapio();
    atualizarSacola();
    mostrarToast("Sacola esvaziada");
  });

  // Abas: uma seção por vez
  all(".filter-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      all(".filter-tab").forEach((t) => {
        t.classList.toggle("active", t === tab);
        t.setAttribute("aria-pressed", String(t === tab));
      });
      all("[data-section]").forEach((sec) => {
        sec.classList.toggle("hidden", sec.dataset.section !== tab.dataset.filter);
      });
      const menu = $("cardapio");
      const topo = menu.getBoundingClientRect().top + window.scrollY - document.querySelector(".topbar").offsetHeight;
      if (window.scrollY > topo) window.scrollTo({ top: topo });
    });
  });

  all(".date-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      diaEscolhido = btn.dataset.day;
      dataEncomenda = diaEscolhido === "outro" ? dataOutro.value : btn.dataset.iso;
      atualizarDatas();
    });
  });
  dataOutro.addEventListener("change", () => { dataEncomenda = dataOutro.value; });

  function dataValida() {
    if (!Carrinho.contemEncomenda()) return true;
    return Boolean(dataEncomenda) && dataEncomenda > Regras.agoraNaLoja().data;
  }

  $("next-btn").addEventListener("click", () => {
    atualizarStatusLoja();
    if (!aberta) return;
    if (!dataValida()) {
      mostrarToast("Escolha o dia da torta (a partir de amanhã)");
      return;
    }
    irParaPasso(2);
  });
  $("back-btn").addEventListener("click", () => irParaPasso(1));

  cidadeSelect.addEventListener("change", () => {
    const outra = cidadeSelect.value === "Outra";
    $("outra-cidade-group").classList.toggle("hidden", !outra);
    atualizarSacola();
  });

  all('input[name="formaPagamento"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      $("troco-section").classList.toggle("hidden", radio.value !== "Dinheiro");
    });
  });
  all('input[name="precisaTroco"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      const precisa = radio.value === "sim";
      $("troco-valor-group").classList.toggle("hidden", !precisa);
      if (precisa) trocoInput.focus();
    });
  });

  function restaurarCliente() {
    try {
      const salvo = JSON.parse(localStorage.getItem(LOJA_CONFIG.clienteKey) || "{}");
      camposCliente.forEach((id) => {
        if (typeof salvo[id] === "string") $(id).value = salvo[id];
      });
    } catch {
      // sem armazenamento, o cliente só digita de novo
    }
  }

  function salvarCliente() {
    try {
      const dados = {};
      camposCliente.forEach((id) => { dados[id] = $(id).value; });
      localStorage.setItem(LOJA_CONFIG.clienteKey, JSON.stringify(dados));
    } catch {
      // idem
    }
  }

  function avisar(mensagem, campo) {
    mostrarToast(mensagem);
    if (campo) $(campo).focus();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (passo !== 2) {
      $("next-btn").click();
      return;
    }
    atualizarStatusLoja();
    if (!aberta) return avisar("Estamos fechados. Os pedidos voltam às 8h.");
    if (Carrinho.itens.length === 0) return avisar("Sua sacola está vazia");
    if (!dataValida()) {
      irParaPasso(1);
      return avisar("Escolha o dia da torta (a partir de amanhã)");
    }

    const valor = (id) => $(id).value.trim();
    const cidade = cidadeSelect.value;

    if (!valor("cliente-nome")) return avisar("Informe seu nome", "cliente-nome");
    if (cidade === "Outra" && !valor("entrega-outra-cidade")) return avisar("Informe a cidade", "entrega-outra-cidade");
    if (!valor("entrega-rua")) return avisar("Informe a rua", "entrega-rua");
    if (!valor("entrega-numero")) return avisar("Informe o número", "entrega-numero");
    if (!valor("entrega-bairro")) return avisar("Informe o bairro", "entrega-bairro");

    const formaPagamento = document.querySelector('input[name="formaPagamento"]:checked').value;
    const precisaTroco = document.querySelector('input[name="precisaTroco"]:checked').value;
    let valorTroco = "";

    if (formaPagamento === "Dinheiro" && precisaTroco === "sim") {
      const resumo = resumoAtual();
      const numero = Regras.lerValor(trocoInput.value);
      if (numero <= 0) return avisar("Informe o valor para o troco", "troco-valor");
      if (numero <= resumo.restanteNumerico) {
        return avisar(`O troco deve ser maior que ${resumo.restanteTexto}`, "troco-valor");
      }
      valorTroco = Regras.formatarMoeda(numero);
    }

    if (!$("lgpd-consent").checked) return avisar("Marque a caixa para enviar o pedido", "lgpd-consent");

    salvarCliente();
    const url = Regras.gerarLinkWhatsApp({
      itens: Carrinho.itens,
      subtotal: Carrinho.obterSubtotal(),
      cidade,
      outraCidade: outraCidadeInput.value,
      bairro: valor("entrega-bairro"),
      numero: valor("entrega-numero"),
      rua: valor("entrega-rua"),
      referencia: valor("entrega-referencia"),
      observacoes: valor("pedido-observacoes"),
      nomeCliente: valor("cliente-nome"),
      formaPagamento,
      precisaTroco,
      valorTroco,
      dataEncomenda
    });
    window.open(url, "_blank", "noopener,noreferrer");
  });

  // Animação da colher cortando a fatia amarrada ao scroll
  const spoonEl = document.getElementById("spoonCut");
  if (spoonEl) {
    let spoonTicking = false;
    const updateSpoon = () => {
      const rect = spoonEl.getBoundingClientRect();
      const vh = window.innerHeight;
      const raw = (vh - rect.top) / (vh * 0.72);
      spoonEl.style.setProperty("--sp", Math.min(1, Math.max(0, raw)).toFixed(4));
      spoonTicking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!spoonTicking) {
          requestAnimationFrame(updateSpoon);
          spoonTicking = true;
        }
      },
      { passive: true }
    );
    updateSpoon();
  }

  // Modais legais (Privacidade e Regras de Encomenda)
  document.getElementById("open-privacy-btn")?.addEventListener("click", () => {
    document.getElementById("privacy-modal")?.showModal();
  });
  document.getElementById("open-terms-btn")?.addEventListener("click", () => {
    document.getElementById("terms-modal")?.showModal();
  });
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => btn.closest("dialog")?.close());
  });
});
// Tela de carregamento e parallax da hero
window.addEventListener("DOMContentLoaded", () => {
  const loader = document.getElementById("pudim-loader");
  const esconder = () => loader && loader.classList.add("is-done");
  if (document.readyState === "complete") esconder();
  else window.addEventListener("load", () => setTimeout(esconder, 150));
  setTimeout(esconder, 2000); // nunca deixa a tela travada

  const floats = document.querySelectorAll(".hero-float");
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      if (y > 900) return;
      floats.forEach((el, i) => { el.style.marginTop = `${-(y * (i + 1) * 0.08)}px`; });
    }, { passive: true });
  }
});
