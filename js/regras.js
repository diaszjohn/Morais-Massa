/* ==========================================================================
   REGRAS DE NEGÓCIO E FORMATAÇÃO — MORAIS & MASSA TORTERIA
   ========================================================================== */

const Regras = (() => {
  function formatarMoeda(valor) {
    return valor.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });
  }

  function sanitizarTexto(str, maxLen = 120) {
    if (typeof str !== "string") return "";
    return str
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, maxLen);
  }

  // Data e hora sempre no fuso da loja, mesmo se o aparelho estiver em outro
  function agoraNaLoja() {
    const partes = new Intl.DateTimeFormat("en-CA", {
      timeZone: LOJA_CONFIG.fusoHorario,
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23"
    }).formatToParts(new Date());
    const p = {};
    partes.forEach((x) => { p[x.type] = x.value; });
    return { hora: Number(p.hour), data: `${p.year}-${p.month}-${p.day}` };
  }

  function somarDias(dataIso, dias) {
    const d = new Date(`${dataIso}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + dias);
    return d.toISOString().slice(0, 10);
  }

  function formatarData(dataIso) {
    const d = new Date(`${dataIso}T12:00:00Z`);
    const dia = d.toLocaleDateString("pt-BR", { weekday: "short", timeZone: "UTC" }).replace(".", "");
    return `${dia}, ${dataIso.slice(8, 10)}/${dataIso.slice(5, 7)}`;
  }

  // Aceita "300", "R$ 300", "300,50" e "1.000"
  function lerValor(texto) {
    let t = String(texto).replace(/[^\d.,]/g, "");
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    return Number(t) || 0;
  }

  function verificarStatusLoja() {
    const { hora } = agoraNaLoja();
    const aberta = hora >= LOJA_CONFIG.horaAbertura && hora < LOJA_CONFIG.horaFechamento;
    return {
      aberta,
      texto: aberta
        ? `Aberto até ${LOJA_CONFIG.horaFechamento}h`
        : `Fechado · abre às ${LOJA_CONFIG.horaAbertura}h`
    };
  }

  function calcularResumo(subtotal, cidade, subtotalEncomenda = 0) {
    const isParnaiba = cidade === LOJA_CONFIG.cidadePadrao;
    const frete = isParnaiba ? LOJA_CONFIG.taxaParnaiba : 0;
    const total = subtotal + frete;
    const sinal = subtotalEncomenda * LOJA_CONFIG.sinalEncomenda;
    const restante = total - sinal;
    const comFrete = (v) => (isParnaiba ? formatarMoeda(v) : `${formatarMoeda(v)} + frete`);

    return {
      subtotalTexto: formatarMoeda(subtotal),
      freteTexto: isParnaiba ? formatarMoeda(frete) : "A consultar",
      totalTexto: comFrete(total),
      sinalNumerico: sinal,
      sinalTexto: formatarMoeda(sinal),
      restanteNumerico: restante,
      restanteTexto: comFrete(restante)
    };
  }

  function gerarLinkWhatsApp(dados) {
    const {
      itens,
      subtotal,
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
      observacoes,
      dataEncomenda
    } = dados;

    const cidadeFinal = cidade === "Outra" ? sanitizarTexto(outraCidade, 50) : cidade;
    const subtotalEncomenda = itens
      .filter((i) => i.categoria === "encomenda")
      .reduce((acc, i) => acc + i.preco * i.qtd, 0);
    const resumo = calcularResumo(subtotal, cidade, subtotalEncomenda);

    const itensLinhas = itens
      .map((item) => {
        const tipo = item.categoria === "encomenda" ? " [ENCOMENDA]" : "";
        return `• ${item.qtd}x ${item.nome}${tipo} — ${formatarMoeda(item.preco * item.qtd)}`;
      })
      .join("\n");

    let trocoLinha = "";
    if (formaPagamento === "Dinheiro") {
      if (precisaTroco === "sim") {
        trocoLinha = `\n• Troco para: ${sanitizarTexto(valorTroco, 30)}`;
      } else {
        trocoLinha = "\n• Troco: Não precisa";
      }
    }

    const temEncomenda = subtotalEncomenda > 0;

    const mensagem = [
      "🍰 *NOVO PEDIDO — MORAIS & MASSA TORTERIA*",
      "",
      "*Itens do Pedido:*",
      itensLinhas,
      "",
      "*Resumo:*",
      `• Subtotal: ${resumo.subtotalTexto}`,
      `• Entrega (${cidadeFinal}): ${resumo.freteTexto}`,
      `• *Total: ${resumo.totalTexto}*`,
      temEncomenda ? `• Torta para: *${formatarData(dataEncomenda)}*` : null,
      temEncomenda ? `• Sinal no Pix (50% da torta): *${resumo.sinalTexto}*` : null,
      temEncomenda ? `• Na entrega: ${resumo.restanteTexto}` : null,
      "",
      "*Dados para Delivery:*",
      `• Cliente: ${sanitizarTexto(nomeCliente, 80)}`,
      `• Endereço: ${sanitizarTexto(rua, 100)}, Nº ${sanitizarTexto(numero, 20)} — ${sanitizarTexto(bairro, 60)}`,
      `• Cidade: ${cidadeFinal}`,
      referencia ? `• Referência/Obs: ${sanitizarTexto(referencia, 120)}` : null,
      observacoes ? `• Observações do pedido: ${sanitizarTexto(observacoes, 150)}` : null,
      "",
      "*Pagamento:*",
      `• ${temEncomenda ? "Restante na entrega" : "Forma"}: ${formaPagamento}${trocoLinha}`
    ]
      .filter((l) => l !== null)
      .join("\n");

    return `https://wa.me/${LOJA_CONFIG.whatsappNumber}?text=${encodeURIComponent(mensagem)}`;
  }

  return {
    formatarMoeda,
    sanitizarTexto,
    verificarStatusLoja,
    calcularResumo,
    gerarLinkWhatsApp,
    agoraNaLoja,
    somarDias,
    formatarData,
    lerValor
  };
})();