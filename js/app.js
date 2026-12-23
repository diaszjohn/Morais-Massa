/* ==========================================================================
   CONTROLADOR DE INTERFACE (DOM) E EVENTOS — MORAIS & MASSA TORTERIA
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const statusBadge = document.getElementById("store-status-badge");
  const statusText = document.getElementById("store-status-text");

  const gridProntaEntrega = document.getElementById("grid-pronta-entrega");
  const gridEncomenda = document.getElementById("grid-encomenda");
  const sectionProntaEntrega = document.getElementById("section-pronta-entrega");
  const sectionEncomenda = document.getElementById("section-encomenda");
  const filterTabs = document.querySelectorAll(".filter-tab");

  const headerCartBtn = document.getElementById("header-cart-btn");
  const headerCartCount = document.getElementById("header-cart-count");
  const floatingCartBar = document.getElementById("floating-cart-bar");
  const floatingCartCount = document.getElementById("floating-cart-count");
  const floatingCartTotal = document.getElementById("floating-cart-total");
  const openCartBarBtn = document.getElementById("open-cart-bar-btn");

  const cartOverlay = document.getElementById("cart-overlay");
  const cartDrawer = document.getElementById("cart-drawer");
  const closeCartBtn = document.getElementById("close-cart-btn");
  const emptyContinueBtn = document.getElementById("empty-continue-btn");
  const clearCartBtn = document.getElementById("clear-cart-btn");

  const cartEmptyState = document.getElementById("cart-empty-state");
  const cartFilledState = document.getElementById("cart-filled-state");
  const cartItemsList = document.getElementById("cart-items-list");
  const encomendaWarningBox = document.getElementById("encomenda-warning-box");

  const checkoutForm = document.getElementById("checkout-form");
  const entregaCidadeSelect = document.getElementById("entrega-cidade");
  const outraCidadeGroup = document.getElementById("outra-cidade-group");
  const outraCidadeInput = document.getElementById("entrega-outra-cidade");

  const paymentRadios = document.querySelectorAll('input[name="formaPagamento"]');
  const trocoSection = document.getElementById("troco-section");
  const trocoRadios = document.querySelectorAll('input[name="precisaTroco"]');
  const trocoValorGroup = document.getElementById("troco-valor-group");
  const trocoValorInput = document.getElementById("troco-valor");

  const summarySubtotal = document.getElementById("summary-subtotal");
  const summaryFrete = document.getElementById("summary-frete");
  const summaryTotal = document.getElementById("summary-total");

  const toastEl = document.getElementById("toast");
  let toastTimeout = null;

  Carrinho.carregar();
  atualizarStatusLoja();
  renderizarCardapio();
  atualizarInterfaceSacola();

  function atualizarStatusLoja() {
    const status = Regras.verificarStatusLoja();
    if (statusText) statusText.textContent = status.texto.replace("•", "·");
    if (statusBadge) {
      statusBadge.classList.toggle("closed", !status.aberta);
    }
  }

  function mostrarToast(mensagem) {
    if (!toastEl) return;
    toastEl.textContent = mensagem;
    toastEl.classList.add("show");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2200);
  }

  function pulsarContadorSacola() {
    if (!headerCartCount) return;
    headerCartCount.classList.remove("bump");
    void headerCartCount.offsetWidth;
    headerCartCount.classList.add("bump");
    setTimeout(() => headerCartCount.classList.remove("bump"), 180);
  }

  function criarAcaoHtml(produtoId, qtdNoCarrinho) {
    if (qtdNoCarrinho > 0) {
      return `
        <div class="qty-control-inline" aria-label="Controle de quantidade">
          <button type="button" class="qty-btn" data-action="dec" data-id="${produtoId}" aria-label="Diminuir">−</button>
          <span class="qty-value tabular">${qtdNoCarrinho}</span>
          <button type="button" class="qty-btn" data-action="inc" data-id="${produtoId}" aria-label="Aumentar">+</button>
        </div>
      `;
    }
    return `
      <button type="button" class="btn-gold" data-action="add" data-id="${produtoId}">
        + Adicionar
      </button>
    `;
  }

  function criarCardProduto(produto) {
    const qtdNoCarrinho = Carrinho.obterQuantidadeItem(produto.id);

    return `
      <div class="product-image-wrap">
        <img
          src="${produto.imagem}"
          alt="${produto.nome}"
          class="product-image"
          onerror="tentarProximoCaminhoImagem(this)"
          loading="lazy"
        />
      </div>
      <div class="product-body">
        <span class="product-meta-line">${produto.badge}</span>
        <h3 class="product-title">${produto.nome}</h3>
        <p class="product-desc">${produto.descricao}</p>
        <div class="product-footer">
          <div class="product-price-wrap">
            <span class="product-unit">${produto.unidade}</span>
            <strong class="product-price tabular">${Regras.formatarMoeda(produto.preco)}</strong>
          </div>
          <div class="product-action-container">
            ${criarAcaoHtml(produto.id, qtdNoCarrinho)}
          </div>
        </div>
      </div>
    `;
  }

  function renderizarCardapio() {
    if (!gridProntaEntrega || !gridEncomenda) return;

    const prontaEntrega = PRODUTOS.filter((p) => p.categoria === "pronta-entrega");
    const encomenda = PRODUTOS.filter((p) => p.categoria === "encomenda");

    if (gridProntaEntrega.children.length === 0 && gridEncomenda.children.length === 0) {
      gridProntaEntrega.innerHTML = prontaEntrega
        .map((p) => `<article class="product-card" data-product-id="${p.id}">${criarCardProduto(p)}</article>`)
        .join("");
      gridEncomenda.innerHTML = encomenda
        .map((p) => `<article class="product-card" data-product-id="${p.id}">${criarCardProduto(p)}</article>`)
        .join("");
    } else {
      PRODUTOS.forEach((produto) => {
        const card = document.querySelector(`[data-product-id="${produto.id}"]`);
        if (!card) return;
        const actionContainer = card.querySelector(".product-action-container");
        if (!actionContainer) return;

        const qtdNoCarrinho = Carrinho.obterQuantidadeItem(produto.id);
        actionContainer.innerHTML = criarAcaoHtml(produto.id, qtdNoCarrinho);
      });
    }
  }

  function atualizarInterfaceSacola() {
    const totalItens = Carrinho.obterTotalItens();
    const subtotal = Carrinho.obterSubtotal();

    if (headerCartCount) headerCartCount.textContent = totalItens;
    if (floatingCartCount) {
      floatingCartCount.textContent =
        totalItens === 1 ? "1 item na sacola" : `${totalItens} itens na sacola`;
    }
    if (floatingCartTotal) floatingCartTotal.textContent = Regras.formatarMoeda(subtotal);

    if (totalItens > 0) {
      if (floatingCartBar) floatingCartBar.classList.remove("hidden");
      if (cartEmptyState) cartEmptyState.classList.add("hidden");
      if (cartFilledState) cartFilledState.classList.remove("hidden");
    } else {
      if (floatingCartBar) floatingCartBar.classList.add("hidden");
      if (cartEmptyState) cartEmptyState.classList.remove("hidden");
      if (cartFilledState) cartFilledState.classList.add("hidden");
    }

    if (cartItemsList) {
      cartItemsList.innerHTML = Carrinho.itens
        .map(
          (item) => `
          <div class="cart-item">
            <div class="cart-item-info">
              <div class="cart-item-name">${item.nome}</div>
              <div class="cart-item-tag">${
                item.categoria === "encomenda"
                  ? "Sob encomenda (1 dia)"
                  : "Pronta-entrega"
              }</div>
              <div class="cart-item-price tabular">${Regras.formatarMoeda(
                item.preco * item.qtd
              )}</div>
            </div>
            <div class="qty-control-inline">
              <button type="button" class="qty-btn" data-action="dec" data-id="${item.id}" aria-label="Diminuir">−</button>
              <span class="qty-value tabular">${item.qtd}</span>
              <button type="button" class="qty-btn" data-action="inc" data-id="${item.id}" aria-label="Aumentar">+</button>
            </div>
          </div>
        `
        )
        .join("");
    }

    if (encomendaWarningBox) {
      encomendaWarningBox.classList.toggle("hidden", !Carrinho.contemEncomenda());
    }

    atualizarResumoValores();
  }

  function atualizarResumoValores() {
    const subtotal = Carrinho.obterSubtotal();
    const cidade = entregaCidadeSelect ? entregaCidadeSelect.value : "Parnaíba";
    const resumo = Regras.calcularResumo(subtotal, cidade);

    if (summarySubtotal) summarySubtotal.textContent = resumo.subtotalTexto;
    if (summaryFrete) summaryFrete.textContent = resumo.freteTexto;
    if (summaryTotal) summaryTotal.textContent = resumo.totalTexto;
  }

  function abrirSacola() {
    if (!cartOverlay || !cartDrawer) return;
    cartOverlay.classList.remove("hidden");
    cartDrawer.classList.add("open");
    cartDrawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function fecharSacola() {
    if (!cartOverlay || !cartDrawer) return;
    cartOverlay.classList.add("hidden");
    cartDrawer.classList.remove("open");
    cartDrawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  if (headerCartBtn) headerCartBtn.addEventListener("click", abrirSacola);
  if (openCartBarBtn) openCartBarBtn.addEventListener("click", abrirSacola);
  if (closeCartBtn) closeCartBtn.addEventListener("click", fecharSacola);
  if (emptyContinueBtn) emptyContinueBtn.addEventListener("click", fecharSacola);
  if (cartOverlay) cartOverlay.addEventListener("click", fecharSacola);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && cartDrawer && cartDrawer.classList.contains("open")) {
      fecharSacola();
    }
  });

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;

    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (action === "add") {
      Carrinho.adicionar(id);
      renderizarCardapio();
      atualizarInterfaceSacola();
      pulsarContadorSacola();
      mostrarToast("Adicionado à sacola");
    } else if (action === "inc") {
      Carrinho.alterarQuantidade(id, 1);
      renderizarCardapio();
      atualizarInterfaceSacola();
      pulsarContadorSacola();
    } else if (action === "dec") {
      Carrinho.alterarQuantidade(id, -1);
      renderizarCardapio();
      atualizarInterfaceSacola();
    }
  });

  if (clearCartBtn) {
    clearCartBtn.addEventListener("click", () => {
      Carrinho.limpar();
      renderizarCardapio();
      atualizarInterfaceSacola();
      mostrarToast("Sacola esvaziada");
    });
  }

  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      filterTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");

      const filtro = tab.dataset.filter;
      if (filtro === "todos") {
        if (sectionProntaEntrega) sectionProntaEntrega.classList.remove("hidden");
        if (sectionEncomenda) sectionEncomenda.classList.remove("hidden");
      } else if (filtro === "pronta-entrega") {
        if (sectionProntaEntrega) sectionProntaEntrega.classList.remove("hidden");
        if (sectionEncomenda) sectionEncomenda.classList.add("hidden");
      } else if (filtro === "encomenda") {
        if (sectionProntaEntrega) sectionProntaEntrega.classList.add("hidden");
        if (sectionEncomenda) sectionEncomenda.classList.remove("hidden");
      }
    });
  });

  if (entregaCidadeSelect) {
    entregaCidadeSelect.addEventListener("change", () => {
      const isOutra = entregaCidadeSelect.value === "Outra";
      if (outraCidadeGroup) outraCidadeGroup.classList.toggle("hidden", !isOutra);
      if (outraCidadeInput) outraCidadeInput.required = isOutra;
      atualizarResumoValores();
    });
  }

  paymentRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      const isDinheiro = radio.value === "Dinheiro" && radio.checked;
      if (trocoSection) trocoSection.classList.toggle("hidden", !isDinheiro);
      if (!isDinheiro && trocoValorInput) trocoValorInput.required = false;
    });
  });

  trocoRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      const precisa = radio.value === "sim" && radio.checked;
      if (trocoValorGroup) trocoValorGroup.classList.toggle("hidden", !precisa);
      if (trocoValorInput) {
        trocoValorInput.required = precisa;
        if (precisa) trocoValorInput.focus();
      }
    });
  });

  if (checkoutForm) {
    checkoutForm.addEventListener("submit", (e) => {
      e.preventDefault();

      if (Carrinho.itens.length === 0) {
        mostrarToast("Sua sacola está vazia");
        return;
      }

      const nomeCliente = document.getElementById("cliente-nome")?.value || "";
      const cidade = entregaCidadeSelect ? entregaCidadeSelect.value : "Parnaíba";
      const outraCidade = outraCidadeInput ? outraCidadeInput.value : "";
      const bairro = document.getElementById("entrega-bairro")?.value || "";
      const numero = document.getElementById("entrega-numero")?.value || "";
      const rua = document.getElementById("entrega-rua")?.value || "";
      const referencia = document.getElementById("entrega-referencia")?.value || "";
      const observacoes = document.getElementById("pedido-observacoes")?.value || "";
      const lgpdConsent = document.getElementById("lgpd-consent");

      if (!nomeCliente.trim()) {
        mostrarToast("Informe seu nome para continuar");
        document.getElementById("cliente-nome")?.focus();
        return;
      }

      if (cidade === "Outra" && !outraCidade.trim()) {
        mostrarToast("Informe a cidade de entrega");
        if (outraCidadeInput) outraCidadeInput.focus();
        return;
      }

      if (!bairro.trim() || !numero.trim() || !rua.trim()) {
        mostrarToast("Preencha o endereço completo");
        return;
      }

      if (lgpdConsent && !lgpdConsent.checked) {
        mostrarToast("Confirme o envio dos dados para o WhatsApp");
        lgpdConsent.focus();
        return;
      }

      const formaPagamentoEl = document.querySelector(
        'input[name="formaPagamento"]:checked'
      );
      const formaPagamento = formaPagamentoEl ? formaPagamentoEl.value : "Pix";

      const precisaTrocoEl = document.querySelector(
        'input[name="precisaTroco"]:checked'
      );
      const precisaTroco = precisaTrocoEl ? precisaTrocoEl.value : "nao";
      const valorTroco = trocoValorInput ? trocoValorInput.value : "";

      if (formaPagamento === "Dinheiro" && precisaTroco === "sim") {
        const valorNumerico = parseFloat(String(valorTroco).replace(",", "."));
        const subtotal = Carrinho.obterSubtotal();
        const resumo = Regras.calcularResumo(subtotal, cidade);

        if (isNaN(valorNumerico) || valorNumerico <= 0) {
          mostrarToast("Informe o valor para o troco");
          if (trocoValorInput) trocoValorInput.focus();
          return;
        }

        if (cidade === "Parnaíba" && valorNumerico <= resumo.totalNumerico) {
          mostrarToast(
            `O troco deve ser maior que ${resumo.totalTexto}`
          );
          if (trocoValorInput) trocoValorInput.focus();
          return;
        }
      }

      const urlWhatsApp = Regras.gerarLinkWhatsApp({
        itens: Carrinho.itens,
        subtotal: Carrinho.obterSubtotal(),
        cidade,
        outraCidade,
        bairro,
        numero,
        rua,
        referencia,
        nomeCliente,
        formaPagamento,
        precisaTroco,
        valorTroco,
        observacoes
      });

      window.open(urlWhatsApp, "_blank", "noopener,noreferrer");
    });
  }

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
// Parallax sutil nos PNGs da Hero ao rolar
const heroFloats = document.querySelectorAll('.hero-float');
if (heroFloats.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (y > 900) return; // só calcula enquanto a Hero está perto da tela
    heroFloats.forEach((el, i) => {
      const speed = (i + 1) * 0.08;
      el.style.marginTop = `${-(y * speed)}px`;
    });
  }, { passive: true });
}
// Tela de loading — some quando tudo carregar
const pudimLoader = document.getElementById("pudim-loader");

function mostrarLoading() {
  if (pudimLoader) pudimLoader.classList.remove("is-done");
}

function esconderLoading() {
  if (pudimLoader) pudimLoader.classList.add("is-done");
}

window.addEventListener("load", () => {
  setTimeout(esconderLoading, 450);
});
// ================= LOADER (COLHER NO PUDIM) + PARALLAX DA HERO =================
window.addEventListener("DOMContentLoaded", function () {
  var pudimLoader = document.getElementById("pudim-loader");

  window.mostrarLoading = function () {
    if (pudimLoader) pudimLoader.classList.remove("is-done");
  };

  window.esconderLoading = function () {
    if (pudimLoader) pudimLoader.classList.add("is-done");
  };

  if (document.readyState === "complete") {
    setTimeout(window.esconderLoading, 400);
  } else {
    window.addEventListener("load", function () {
      setTimeout(window.esconderLoading, 450);
    });
  }

  // Fallback de segurança: nunca deixa a tela travada no loading
  setTimeout(window.esconderLoading, 2500);

  // Parallax sutil nos PNGs da Hero ao rolar
  var heroFloats = document.querySelectorAll(".hero-float");
  if (
    heroFloats.length &&
    window.matchMedia &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    window.addEventListener(
      "scroll",
      function () {
        var y = window.scrollY;
        if (y > 900) return;
        heroFloats.forEach(function (el, i) {
          var speed = (i + 1) * 0.08;
          el.style.marginTop = -(y * speed) + "px";
        });
      },
      { passive: true }
    );
  }
});