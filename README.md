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

Pesquise Mateus 4:4 e explore a relação com Deuteronômio 8:3.

Use **Copiar link da passagem** para compartilhar a referência exibida, inclusive
intervalos. Se o navegador bloquear a cópia, copie o endereço da página manualmente.
O botão copia um link apenas com a referência, sem parâmetros extras, favoritos, histórico ou filtro de tema. Se a passagem do endereço
for inválida, a página abre a referência inicial (Mateus 4:4).

## Limitações

O seletor **Tema** mostra quantas conexões da passagem atual há em cada tema, mesmo com um filtro escolhido. Um tema com zero resultados continua selecionável para que o filtro possa ser mantido ao navegar para outra passagem.

A seleção inicial contém 29 ligações. Ausência de resultado não significa que a passagem não tenha relações. Se um tema mostrar só parte das conexões cadastradas, a página mostra a contagem visível e o total. Você pode limpar o filtro sem trocar de passagem; exportar com o filtro ativo mantém apenas as conexões visíveis.

## Arquitetura e fontes

A interface usa React e TypeScript, com Vite para desenvolvimento e build. A lógica do domínio fica em módulos de `src/`, separados da interface, e os testes em `tests/`. Os dados pessoais dos recursos que exigem persistência usam armazenamento local do navegador. Quando a gravação detecta que outra aba já alterou os mesmos dados, esta aba mantém as suas alterações apenas até fechar ou recarregar e avisa que não foram salvas. Navegadores com Web Locks também impedem gravações simultâneas entre as abas do aplicativo; em outros navegadores, prefira usar uma aba de cada vez.

As fontes e licenças estão em [docs/FONTES.md](docs/FONTES.md). A licença do código está em [LICENSE](LICENSE). O fluxo em `.github/workflows/ci.yml` executa testes e build em pushes e pull requests.

## Código e roteiro de estudo

Como evitar que uma referência para um capítulo ou versículo inexistente seja adicionada ao grafo? O [guia de engenharia reversa](docs/ENGENHARIA_REVERSA.md) reúne o mapa dos módulos e uma pergunta técnica baseada no projeto.

Mantido por [João Junior](https://github.com/juniordev830).
