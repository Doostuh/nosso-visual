# Nosso Visual

Painel, notch e assistente de voz para o Windows, feitos sobre o [Seelen UI](https://github.com/eythaann/Seelen-UI).

## Instalar

Baixe `Instalar-Nosso-Visual.exe` na [última versão](../../releases/latest) e abra. Ele instala o Seelen UI, se faltar, e um guia no topo da tela ajuda a ligar agenda, tarefas, treinos e a assistente. O instalador não tem assinatura paga, então o Windows pode avisar que o aplicativo é desconhecido: clique em **Mais informações** e depois em **Executar assim mesmo**.

## Atualizações

A cada 30 minutos, uma tarefa do Windows consulta a última versão publicada aqui. Ela confere o pacote, espera o computador ficar parado, troca os arquivos e volta à versão anterior se o programa não abrir. Para pausar, desligue **Receber atualizações sozinho** nas configurações do Notch. Nenhuma informação do computador é enviada a este repositório.

## Privacidade

Chaves e endereços ficam só nas configurações do Seelen, no próprio computador. Microfone, mensagens, leitura da página e cliques no navegador começam desligados.

## Desenvolver

`npm ci && sh empacota.sh` (precisa de `nsis` e `zip`). Para publicar, mude a versão e as novidades em `novidades.json` e envie para a `main`.

## Licença

AGPL-3.0. O reconhecimento do nome usa o vosk-browser e o modelo vosk-model-small-pt, Apache 2.0.
