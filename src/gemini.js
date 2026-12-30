const S = (d, e) => ({ type: "STRING", description: d, ...(e && { enum: e }) }), B = (d) => ({ type: "BOOLEAN", description: d });
const f = (name, description, properties, required = []) => ({ name, description, ...(properties && { parameters: { type: "OBJECT", properties, required } }) });
export const FERRAMENTAS = [
  f("criar_tarefa", "Cria tarefa ou lembrete.", { texto: S("O que fazer, sem a data"), quando: S("Data e hora local AAAA-MM-DDTHH:MM. Só quando a pessoa disser quando.") }, ["texto"]),
  f("concluir_tarefa", "Marca uma tarefa da lista como feita.", { texto: S("Texto da tarefa, como está na lista") }, ["texto"]),
  f("musica", "Controla a música que já está aberta.", { acao: S("Ação", ["tocar", "pausar", "proxima", "anterior"]) }, ["acao"]),
  f("volume", "Ajusta o som do PC.", { nivel: { type: "INTEGER", description: "0 a 100" }, mudo: B("Silenciar ou não") }),
  f("bateria_dos_aparelhos", "Diz a bateria do fone, mouse, teclado e outros aparelhos Bluetooth ligados, e a do notebook."),
  f("bluetooth", "Liga ou desliga o Bluetooth.", { ligar: B("true liga") }, ["ligar"]),
  f("luz_noturna", "Liga ou desliga a luz noturna.", { ligar: B("true liga") }, ["ligar"]),
  f("foco", "Controla o Pomodoro de estudo.", { acao: S("Ação. pular vai para a próxima fase", ["iniciar", "pausar", "pular", "zerar"]), minutos: { type: "INTEGER", description: "Só se pedirem um foco com duração específica" } }, ["acao"]),
  f("abrir_programa", "Abre um programa instalado no Windows.", { nome: S("Nome do programa") }, ["nome"]),
  f("abrir_site", "Abre um site no navegador.", { endereco: S("Endereço https completo") }, ["endereco"]),
  f("clima", "Previsão do tempo: agora, chuva hora a hora nas próximas 24 horas e próximos dias.", { cidade: S("Cidade/UF. Deixe vazio para a cidade da pessoa.") }),
  f("agenda", "Lê os compromissos da agenda da pessoa: hoje e os próximos dias."),
  f("treino", "Mostra na tela e lê os treinos da pessoa: músculos cansados e recuperação, próximo treino de musculação, corridas e natação marcadas, recordes e evolução. Use para qualquer pergunta sobre treino.", { ver: S("corpo = músculos e recuperação; proximos = o que vem; marcas = recordes e evolução", ["corpo", "proximos", "marcas"]) }, ["ver"]),
  f("resumo_do_dia", "Apresenta o resumo do dia por partes, com a tela acompanhando: tempo, agenda, tarefas, estudo, treino e notícias. Use quando pedirem o resumo ou como está o dia."),
  f("noticias", "Apresenta as principais notícias do dia, uma por vez, com foto na tela. Para se aprofundar em uma delas, use pesquisar com o título.", { acao: S("Vazio ou inicio começa do início", ["inicio", "continuar", "proxima", "anterior", "repetir"]) }),
  f("resolver_questao", "Resolve a questão de prova aberta no navegador riscando e escrevendo por cima da própria página, passo a passo. Use sempre que a pessoa pedir para resolver, explicar, corrigir ou dar uma dica de uma questão que está na tela.", { modo: S("resolver explica tudo; dica só dá uma pista, sem a resposta; erro mostra por que a alternativa que ela marcou, ou que ela pergunta, está errada; continuar retoma a explicação que foi interrompida, sem desenhar nada novo", ["resolver", "dica", "erro", "continuar"]), marcada: S("No modo erro, a letra que ela marcou ou perguntou, se disse"), pedido: S("Se ela pediu um recurso: conta armada, linha do tempo do fluxo de caixa, gráfico, razonete, tabela, esquema, conjuntos") }, ["modo"]),
  f("resumo_da_questao", "Faz uma folha de resumo desenhada, como página de caderno, sobre o assunto da questão aberta no navegador: mnemônico, esquema, fórmula, macete, pegadinha da banca e um item de certo ou errado. Use quando a pessoa pedir resumo, revisão, esquema da matéria ou para explicar o assunto da questão.", { acao: S("criar faz a folha; continuar retoma a apresentação interrompida; responder mostra o gabarito do item depois que ela disser certo ou errado", ["criar", "continuar", "responder"]), resposta: S("Em responder, o que ela disse", ["Certo", "Errado"]), pedido: S("O que ela pediu em especial, se pediu") }, ["acao"]),
  f("explicar_mais", "Aprofunda a questão que já foi resolvida na tela: escreve só o que falta, embaixo do que já está na lousa, sem ler a página nem resolver de novo. Use para qualquer dúvida, pedido de detalhe, significado de um termo, de onde veio um número, por que uma alternativa está errada, exemplo ou explicação mais simples.", { pedido: S("O que ela quer entender, com as palavras dela e o passo ou termo a que se refere") }, ["pedido"]),
  f("desenhar_na_lousa", "Desenha na tela um gráfico, linha do tempo, razonete, tabela ou esquema e deixa junto do que já está na lousa. Use sempre que a pessoa pedir para desenhar, mostrar no gráfico, acrescentar ou visualizar, inclusive depois de resolver a questão. Nunca responda só falando a um pedido desses.", { grafico: S("mercado = oferta e demanda; islm; monopolio; custos = curvas de custo; outro = qualquer outro desenho", ["mercado", "islm", "monopolio", "custos", "outro"]), demanda: S("No mercado, para onde a demanda se desloca (na islm, a IS)", ["direita", "esquerda", "parada"]), oferta: S("No mercado, para onde a oferta se desloca (na islm, a LM)", ["direita", "esquerda", "parada"]), politica: S("Só se for o caso", ["nenhuma", "preco_maximo", "preco_minimo", "imposto"]), pedido: S("O desenho pedido, com os dados que ele deve mostrar") }, ["grafico", "pedido"]),
  f("conta_armada", "Monta na tela uma conta armada como na escola, número embaixo de número, e devolve o resultado exato. Use quando a pessoa pedir para armar, montar ou mostrar uma conta específica.", { op: S("Operação", ["+", "-", "×", "÷"]), numeros: { type: "ARRAY", items: { type: "NUMBER" }, description: "Os números na ordem. Na soma, até 6" } }, ["op", "numeros"]),
  f("ver_navegador", "Lê a tela do navegador aberto e devolve a resposta: textos, gráficos, erros. Use sempre que a pessoa pedir para ver, ler, responder ou resumir o que está na tela.", { pergunta: S("O que a pessoa quer saber sobre a tela, completo") }, ["pergunta"]),
  f("pesquisar", "Pesquisa na internet por dentro, sem abrir nada na tela, e devolve a resposta pronta. Use para qualquer fato atual: notícias, preços, jogos, horários, pessoas.", { texto: S("A pergunta completa, com cidade e data quando importar") }, ["texto"]),
  f("mostrar_pesquisa", "Abre uma pesquisa do Google no navegador. Só quando a pessoa pedir para abrir ou ver na tela.", { texto: S("O que pesquisar") }, ["texto"]),
  f("tocar_youtube", "Toca música ou vídeo no YouTube: pesquisa, escolhe e dá o play. Use sempre que pedirem algo do YouTube.", { busca: S("Música, artista ou vídeo") }, ["busca"]),
  f("clicar_na_pagina", "Clica em um elemento da página aberta no navegador. Funciona também logo depois de abrir_site.", { alvo: S("O elemento descrito com precisão: texto, tipo e posição") }, ["alvo"]),
  f("digitar_na_pagina", "Digita no campo selecionado da página. Antes, clique no campo com clicar_na_pagina. Nunca senhas, códigos ou cartões.", { texto: S("Texto"), enter: B("Apertar Enter no fim") }, ["texto"]),
  f("rolar_pagina", "Rola a página aberta.", { direcao: S("Direção", ["baixo", "cima"]) }, ["direcao"]),
  f("tecla_na_pagina", "Aperta uma tecla na página: espaço pausa o vídeo, tela_cheia amplia, voltar retorna à página anterior.", { tecla: S("Tecla", ["enter", "espaco", "esc", "tela_cheia", "voltar"]) }, ["tecla"]),
  f("whatsapp", "Abre o WhatsApp com um texto pronto. A pessoa escolhe o contato e envia.", { texto: S("Mensagem, escrita como a pessoa escreveria") }, ["texto"]),
  f("modo_estudo", "Liga ou desliga o modo estudo: guarda os avisos, liga o som de fundo, abre o portal da Guruja e começa o foco. Use para modo estudo, vou estudar, bora estudar, parei de estudar.", { ligar: B("true liga") }, ["ligar"]),
  f("lembrar", "Anota algo que a pessoa pediu para guardar: onde deixou uma coisa, um dado, uma ideia. Se ela disser uma hora ou dia para ser lembrada, use criar_tarefa. Nunca guarde senha, código ou número de cartão.", { fato: S("A anotação, completa e curta, como a pessoa diria") }, ["fato"]),
  f("minhas_anotacoes", "Mostra na tela as anotações guardadas. Use quando pedirem para ver ou listar. Para uma pergunta como onde deixei a chave, responda direto pelas anotações que você já recebeu.", { busca: S("Palavra para filtrar, se houver") }),
  f("copias", "Histórico do que a pessoa copiou no computador (Ctrl+C). Mostra na tela para ela clicar, ou cola se só houver uma. Use para: cola aquele link que copiei de manhã, o que eu copiei ontem, minhas cópias.", { busca: S("Palavra do conteúdo ou do programa, só se a pessoa disse"), tipo: S("Tipo", ["link", "texto", "imagem", "arquivo"]), periodo: S("Quando copiou", ["manha", "tarde", "noite", "hoje", "ontem"]), colar: B("true quando pediu para colar") }),
  f("transformar_copia", "Transforma o último texto copiado e deixa pronto para colar. Use para: resume o que copiei, corrige esse texto que copiei, traduz a cópia, deixa mais formal.", { acao: S("O que fazer", ["resumir", "corrigir", "traduzir", "melhorar", "outro"]), pedido: S("Detalhe do pedido, com as palavras da pessoa") }, ["acao"]),
  f("fechar_o_dia", "Mostra o fechamento do dia: estudo, treino, tarefas feitas, primeiro compromisso de amanhã e tarefas atrasadas. Com passar=true, passa as atrasadas para amanhã; só use se a pessoa pedir.", { passar: B("true passa as atrasadas para amanhã") }),
  f("esquecer", "Apaga uma anotação guardada.", { fato: S("O fato") }, ["fato"]),
];
export const ENCERRAR = f("encerrar_conversa", "Encerra a conversa por voz. Use quando a pessoa se despedir, agradecer encerrando ou mandar parar.");
/** Só leem. Continuam liberadas depois que um texto de fora entra na conversa. */
export const PASSIVAS = new Set(["clima", "agenda", "treino", "noticias", "resumo_do_dia", "desenhar_na_lousa", "conta_armada", "explicar_mais"]);
const RESERVA = "gemini-3.8-flash";
export class Gemini {
  conversa = [];
  async pede(chave, modelo, sistema, contents, soTexto) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`, {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": chave }, signal: AbortSignal.timeout(30000),
      body: JSON.stringify({ systemInstruction: { parts: [{ text: sistema }] }, contents, tools: [{ functionDeclarations: soTexto === "leitura" ? FERRAMENTAS.filter((i) => PASSIVAS.has(i.name)) : FERRAMENTAS }], ...(soTexto === true && { toolConfig: { functionCallingConfig: { mode: "NONE" } } }) }),
    });
    if (r.ok) return r.json();
    const e = new Error((await r.json().catch(() => null))?.error?.message || `HTTP ${r.status}`); e.status = r.status; throw e;
  }
  /** partes: texto ou áudio do pedido. executa(nome, args) faz a ação e devolve um resumo. */
  async responde({ chave, modelo, sistema, partes, executa }) {
    const novos = [{ role: "user", parts: partes }]; let viu = false;
    const semImagem = (l) => l.map((m) => ({ ...m, parts: m.parts.map((p) => (p.functionResponse?.parts ? { functionResponse: { ...p.functionResponse, parts: undefined } } : p)) }));
    for (let volta = 0; volta < 5; volta++) {
      const tudo = [...this.conversa, ...novos]; let r;
      try { r = await this.pede(chave, modelo, sistema, tudo, viu); }
      catch (e) { if (viu === true && e.status === 400) { console.warn("[ia] imagem recusada:", String(e.message).slice(0, 160)); novos.splice(0, novos.length, ...semImagem(novos)); r = await this.pede(chave, modelo, sistema, [...this.conversa, ...novos], viu); } else { if (modelo === RESERVA || volta || ![404, 429, 500, 503].includes(e.status)) throw e; modelo = RESERVA; r = await this.pede(chave, modelo, sistema, tudo, viu); } }
      const c = r.candidates?.[0]?.content; if (!c?.parts?.length) throw new Error("O Gemini não respondeu a este pedido.");
      novos.push(c); // inteiro: leva junto as assinaturas que a API exige de volta
      const ch = c.parts.filter((p) => p.functionCall);
      if (!ch.length) {
        novos[0] = { role: "user", parts: partes.map((p) => (p.inlineData ? { text: "(pedido feito por voz)" } : p)) };
        this.conversa.push(...semImagem(novos)); const ini = this.conversa.map((m, i) => (m.role === "user" && !m.parts[0].functionResponse ? i : -1)).filter((i) => i >= 0);
        if (ini.length > 6) this.conversa = this.conversa.slice(ini[ini.length - 6]);
        return c.parts.filter((p) => p.text && !p.thought).map((p) => p.text).join("").trim();
      }
      const res = []; for (const { functionCall: q } of ch) {
        const v = await executa(q.name, q.args || {}), img = v?.imagem;
        if (img) viu = true; else if (v?.externo && !viu) viu = "leitura"; // depois de ver uma página, só responde: o que está escrito nela não pode acionar nada
        res.push({ functionResponse: { ...(q.id && { id: q.id }), name: q.name, response: { resultado: v?.texto ?? v }, ...(img && { parts: [{ inlineData: { mimeType: "image/webp", data: img } }] }) } });
      }
      novos.push({ role: "user", parts: res });
    }
    throw new Error("O pedido precisou de passos demais.");
  }
}
