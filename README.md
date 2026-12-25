# Referências cruzadas bíblicas

**Navegação** · [Como executar](#como-executar) · [Exemplo de uso](#exemplo-de-uso) · [Limitações](#limitações) · [Código e estudo](docs/ENGENHARIA_REVERSA.md)

Busca por livro, capítulo e versículo, grafo navegável, temas, favoritos, histórico e exportação.

## Como executar

Requisitos: Node.js 24 e npm. O projeto não precisa de servidor Python.

```bash
npm ci
npm run dev
```

Abra o endereço local informado pelo Vite. Para conferir o projeto:

```bash
npm test
npm run build
```

## Exemplo de uso

Em uma janela privativa, abra o app e experimente o fluxo sem misturar
o exemplo com os seus favoritos:

1. Na passagem inicial **Mateus 4:4**, confira **Todos os temas (1)**.
   A conexão leva a **Deuteronômio 8:3**, no tema **Lei e deserto**.
2. Troque para **Promessa e fé (0)**. A passagem continua em Mateus 4:4;
   a mensagem indica que o tema não tem conexões ali, não que a passagem
   esteja sem relações. Use **Limpar filtro de tema** para voltar à lista.
3. Clique em **Exportar conexões**. O arquivo `referencias-biblicas.md`
   lista a passagem atual e a relação exibida. Ele não é um backup dos
   seus favoritos ou do histórico. Use o botão de Deuteronômio 8:3 no
   grafo para navegar até a passagem relacionada. Para compartilhar uma lista
   enxuta, use **Exportar só referências**: o arquivo contém a passagem em
   estudo e cada referência visível uma única vez, sem temas, notas ou links.
   Com o filtro ativo, a lista respeita o tema escolhido.

Use **Copiar link da passagem** para compartilhar a referência exibida, inclusive
intervalos. Se o navegador bloquear a cópia, copie o endereço da página manualmente.
O botão copia um link apenas com a referência, sem parâmetros extras, favoritos, histórico ou filtro de tema. Se a passagem do endereço
for inválida, a página abre a referência inicial (Mateus 4:4).

## Cópias e privacidade

Favoritos e histórico ficam neste navegador, sem conta ou servidor. Baixe uma
cópia JSON versionada de cada lista separadamente; para restaurar, selecione o arquivo
correspondente (até 8 MB) e confirme a substituição. O limite também impede novos favoritos que ultrapassem 8 MB na cópia. Listas antigas maiores permanecem exportáveis, sem truncamento; divida o campo JSON `entries` em cópias menores com os mesmos `version` e `kind` e restaure cada uma em perfil separado. Cópias duplicadas, inválidas
ou com campos extras são rejeitadas; histórico aceita até 12 registros. O
aplicativo não envia os arquivos. Guarde as cópias em local privado: contêm suas
referências estudadas. Uma aba desatualizada não sobrescreve outra.
Quando o navegador não fornece Web Locks, as alterações são somente de sessão.
Se o armazenamento preexistente estiver corrompido, a sessão não o sobrescreve;
guarde o original e restaure a cópia em um perfil de navegador limpo.

## Distribuição local e validação

Versão 1.0.0: aplicação React estática para estudo de 29 relações selecionadas,
não um corpus textual nem um serviço online. Rode `npm ci`, `npm test` e
`npm run build`; use `npm run preview -- --host 127.0.0.1` para abrir o build em
um contexto local seguro. Para testar os fluxos no navegador:
`npx playwright install chromium` e `npm run test:browser`.
Os testes usam dados fictícios, bloqueiam requisições externas e exercitam
exportação, conflitos entre abas, restauração e larguras 320–1440 px.
O script imprime a mediana de cinco recargas até o título visível; a medida
depende do computador e não representa latência em produção.

Gere o pacote de fonte com Python 3, `python scripts/package.py /tmp/referencias.zip`.
Use um caminho novo fora do repositório: arquivos existentes e links simbólicos são rejeitados. Execute `python -m unittest discover -s tests -p package_test.py` para verificar essas proteções. Extraia em uma pasta vazia, rode os mesmos comandos e confira os avisos em
`dist/notices`. Para retornar à versão anterior, preserve as cópias JSON, use
o commit anterior aprovado, reinstale pelo lockfile e reconstrua o build;
mantenha a mesma origem local se desejar acessar os dados existentes.
Não há sincronização, hospedagem ou publicação comercial automatizada.

## Limitações

O seletor **Tema** mostra quantas conexões da passagem atual há em cada tema, mesmo com um filtro escolhido. Um tema com zero resultados continua selecionável para que o filtro possa ser mantido ao navegar para outra passagem.

A seleção inicial contém 29 ligações. Ausência de resultado não significa que a passagem não tenha relações. Se um tema mostrar só parte das conexões cadastradas, a página mostra a contagem visível e o total. Você pode limpar o filtro sem trocar de passagem; exportar com o filtro ativo mantém apenas as conexões visíveis.

## Mapa de arquitetura

<!-- mapa-arquitetura: referencia-2026-12-17 -->

A interface consulta as conexões cadastradas, guarda favoritos e histórico no navegador e permite baixar o resultado. A exportação de conexões não é um backup do progresso; as cópias JSON são separadas por lista.

```mermaid
flowchart TD
  subgraph APP["Componentes do projeto"]
    A("Busca, grafo e filtros<br/>src/App.tsx")
    L("Conexões, passagem e exportação<br/>src/links.ts")
    C("Catálogo dos livros<br/>src/canon.ts")
    V("Quantidade de versículos<br/>src/verse-counts.ts")
    S("Favoritos e histórico no navegador<br/>src/storage.ts")
    D("Download do relatório<br/>src/download.ts")
    A -->|"valida, busca e formata conexões"| L
    L -->|"identifica os livros"| C
    L -->|"valida limites de capítulo e versículo"| V
    A -->|"carrega, valida cópia e restaura"| S
    S -->|"compara e grava sob Web Locks"| P("localStorage")
    A -->|"baixa o resultado preparado"| D
  end
  classDef card fill:#f1f3ff,stroke:#8b80ad,color:#222440;
  class A,L,C,V,S,D,P card;
  style APP fill:#e4e8fb,stroke:#9b8cba,color:#232642;
```

Código e dados: [`src/App.tsx`](src/App.tsx) · [`src/links.ts`](src/links.ts) · [`src/canon.ts`](src/canon.ts) · [`src/verse-counts.ts`](src/verse-counts.ts) · [`src/storage.ts`](src/storage.ts) · [`src/download.ts`](src/download.ts).

## Arquitetura e fontes

A interface usa React e TypeScript, com Vite para desenvolvimento e build. A lógica do domínio fica em módulos de `src/`, separados da interface, e os testes em `tests/`. Os dados pessoais dos recursos que exigem persistência usam armazenamento local do navegador. Quando a gravação detecta que outra aba já alterou os mesmos dados, esta aba mantém as suas alterações apenas até fechar ou recarregar e avisa que não foram salvas. Web Locks serializa gravações entre abas do aplicativo; sem essa API, as novas alterações ficam apenas na sessão.

As fontes e licenças estão em [docs/FONTES.md](docs/FONTES.md). A licença do código está em [LICENSE](LICENSE). O fluxo em `.github/workflows/ci.yml` executa testes e build em pushes e pull requests.

## Código e roteiro de estudo

Como evitar que uma referência para um capítulo ou versículo inexistente seja adicionada ao grafo? O [guia de engenharia reversa](docs/ENGENHARIA_REVERSA.md) reúne o mapa dos módulos e uma pergunta técnica baseada no projeto.

Mantido por [João Junior](https://github.com/juniordev830).
