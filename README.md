# Grimório — Vue 3 + Vite

Ao reabrir uma página com sessão salva, a interface aguarda a validação do token antes de decidir a rota. Falhas de rede, timeout e erros temporários do servidor mantêm a tela de reconexão e acionam novas tentativas automaticamente. Um `401` com código `UNAUTHENTICATED` confirmado pela API encerra a sessão; falhas de conexão não removem o token. O usuário pode escolher explicitamente entrar com outra conta. Consultas de leitura em uma sessão ativa repetem falhas temporárias até três vezes; gravações não são reenviadas automaticamente.

Frontend independente para personagens, magias preparadas, consulta do catálogo e criação de homebrews. O backend Node tem um repositório separado.

## Desenvolvimento

Use Node 24, conforme `.node-version`.

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

O navegador abre `http://127.0.0.1:5173`. `API_PROXY_TARGET` aponta para o backend local, por padrão `http://127.0.0.1:3001`. `VITE_API_BASE=/api` usa esse proxy. Execute o backend separadamente seguindo sua documentação.

## Git

Crie um repositório vazio só para esta pasta:

```powershell
git add .
git commit -m "Prepara frontend Vue para Vercel"
git remote add origin https://github.com/SEU-USUARIO/SEU-REPO-FRONTEND.git
git push -u origin main
```

O repositório local já foi inicializado. `.env`, `dist`, caches e dependências são ignorados. Inclua `package-lock.json`.

## Vercel

Importe o repositório do frontend. Use o preset **Vite**, Root Directory vazio, build `npm run build` e Output Directory `dist`.

Em **Environment Variables**, configure:

```text
BACKEND_URL=https://SEU-BACKEND.onrender.com
```

Configure essa variável nos ambientes desejados (Production e, se necessário, Preview/Development). Depois de mudar a variável, faça um novo deploy: o Vite incorpora o valor no build. A URL é pública; nunca coloque senha do banco ou chave secreta em uma variável `VITE_*`.

No Render, configure `CORS_ORIGINS` com a origem exata da Vercel, por exemplo `https://SEU-FRONTEND.vercel.app`, sem `/api` nem barra final. Domínios próprios e previews precisam ser adicionados explicitamente. `API_PROXY_TARGET` só serve para desenvolvimento local; não é necessário na Vercel.

`vercel.json` configura o build e o fallback para `index.html`, permitindo abrir e atualizar `/entrar` e outras rotas diretamente. [Documentação oficial do Vite na Vercel](https://vercel.com/docs/frameworks/frontend/vite).

## Validação do deploy

1. Abra `/entrar` diretamente e atualize a página.
2. Crie uma conta, um personagem e prepare uma magia.
3. Saia e entre novamente; confirme que os dados persistem.
4. Teste em uma tela estreita e abra um card de magia.

`npm test` verifica busca e filtros; `npm run build` produz o bundle de publicação. O workflow do GitHub executa ambos automaticamente.

## Buscadores

O build gera `/robots.txt` e `/sitemap.xml`. Somente `/entrar` é permitido como página; `/assets/` é liberado para renderizar o login. As demais rotas recebem `X-Robots-Tag: noindex, nofollow` na Vercel. O sitemap contém apenas a URL do login. Previews da Vercel bloqueiam todo rastreamento e geram sitemap vazio.

O domínio é obtido de `SITE_URL` ou da variável de produção da Vercel `VERCEL_PROJECT_PRODUCTION_URL`. Para um domínio próprio, configure `SITE_URL=https://seu-dominio.com` e faça um novo deploy. Localmente é usado `http://127.0.0.1:5173`.

Robots.txt orienta robôs cooperativos, sem substituir autenticação. URLs já indexadas e bloqueadas podem continuar aparecendo sem conteúdo: nesse caso, use a ferramenta de remoção do buscador. Não são criados arquivos de verificação do Google/Bing sem os códigos fornecidos por esses serviços.

## Seleção de magias por classe

Em Classes e compêndios, clique na classe para abrir as magias ainda sem vínculo. Filtre por nome, escola ou círculo, marque magias (ou a página inteira) e use Adicionar como homebrew. A seleção é mantida entre páginas e filtros, com limite de 500 por operação. Os vínculos ficam na sua conta e preservam os textos das magias.

## Espaços de magia

A página Magias preparadas inclui um marcador por personagem. Em Configurar espaços por círculo, informe os totais da ficha para o 1º ao 9º círculo (0 para círculos sem espaços, máximo 20 por círculo). Os totais são manuais: não são calculados a partir da classe ou do número de magias preparadas, permitindo homebrew e ajustes da mesa.

Gastar 1 consome um espaço; Recuperar 1 desfaz um gasto; Recuperar todos zera os gastos, mantendo os totais. Os valores são salvos no backend, separados por personagem e conta. Truques não entram no controle. Para uma conjuração em círculo superior, marque um espaço do círculo efetivamente usado. O controle não altera a lista preparada.

Publique primeiro o backend com a migração dos espaços e depois este frontend.
### Onde configurar os espaços

Em Magias preparadas, Configurar espaços por círculo aparece apenas para personagens ainda não configurados. Após salvar, os ajustes ficam na edição da página Personagens, junto de nome, classe e nível. Uma configuração salva com todos os totais em zero também conta como concluída. Gastar e recuperar espaços continuam disponíveis na página de magias preparadas.

Na lista de magias preparadas e no seu modal, Usar magia consome um espaço do círculo daquela magia e atualiza os contadores na página. Truques são gratuitos. Sem espaços disponíveis, o botão fica desabilitado. É possível desfazer o gasto usando Recuperar 1 no marcador de espaços.

## Sessão persistente de sete dias

O navegador recebe um cookie HttpOnly, Secure em produção, SameSite=Lax, Path=/api, com Max-Age e Expires de sete dias após o login. O banco continua controlando a expiração absoluta: a restauração não renova os sete dias. Fechar a aba ou o navegador não apaga o cookie. O logout revoga a sessão no backend e expira o cookie.

Na Vercel, configure BACKEND_URL com a origem HTTPS do Render. O gateway também aceita o VITE_API_BASE HTTPS já configurado como alternativa, para facilitar a atualização. Em produção o navegador chama /api no próprio domínio da Vercel; api/gateway.js encaminha as requisições ao Render e preserva o cookie. Esse fluxo evita cookies de terceiros. O backend continua hospedado no Render; não há conexão ao banco no frontend/gateway. CORS_ORIGINS deve continuar contendo a origem exata da Vercel.

Em desenvolvimento, mantenha VITE_API_BASE=/api e API_PROXY_TARGET apontando ao backend local. O preview estático do Vite precisa desse proxy; as Functions são executadas pela Vercel.

Um marcador sem credenciais fica no localStorage para indicar que uma sessão pode ser restaurada. O token não fica salvo no JavaScript. Sessões antigas da aba são migradas para o cookie na primeira validação da sessão. Quem já fechou a aba antes desta atualização precisará entrar novamente uma vez.

Publique primeiro o backend e depois o frontend. Não é necessária uma migração no banco. Depois valide: entrar, fechar e reabrir o navegador, acessar o grimório e sair.
### Tema claro e escuro

O botão de sol/lua no cabeçalho alterna o tema, inclusive antes de entrar na conta. A primeira visita acompanha o tema do sistema; após uma escolha, `grimorio.theme` no navegador tem prioridade. A preferência sincroniza entre abas. `public/theme.js` aplica o tema antes de carregar o app para evitar um clarão do tema oposto. Os componentes usam as mesmas variáveis de superfície, texto, ação, seleção e erro nos dois temas.

### Ficha do personagem

A rota `/ficha` compartilha os personagens da conta com o Grimório e utiliza a mesma paleta verde do Grimório, com suporte aos temas claro e escuro. A navegação e os cartões de personagens oferecem acesso à ficha. A página reúne atributos, salvaguardas, 18 perícias, iniciativa, Percepção passiva, espécie/linhagem, anotações e consulta dos poderes de classe/subclasse. As alterações exigem Salvar ficha; sair pela navegação com alterações não salvas pede confirmação. A troca pelo seletor de personagem descarta o rascunho com aviso. A preferência global de tema permanece a mesma ao alternar entre a ficha e o Grimório.

Requer a API com migração PostgreSQL 10 / SQLite 11; publique o backend antes da interface. Espécies e poderes têm texto de regras para consulta; os recursos de combate e as magias raciais continuam sendo aplicados pelo jogador. Esta etapa não adiciona inventário, ataques ou CA.


A ficha agora abre em modo de apresentação em `/ficha`; a edição fica em `/ficha/editar`. A tela de jogo permite atualizar vida restante e temporária e alternar escudo/inspiração sem editar atributos. Vida total é configurada na edição. Os contadores de morte aparecem com vida zero/negativa, e os valores ficam salvos no servidor. As perícias são agrupadas sob cada atributo, somente com nome e bônus; talentos e características aparecem em seguida. Espécie e anotações ficam abaixo como referências recolhíveis. Deslocamento e Visão no Escuro mostram quadrados e metros (1 q = 1,5 m), e um conversor permite consultar outras distâncias sem arredondar valores para quadrados inteiros.

Os talentos também podem ser gerenciados em `/ficha/editar`: a seção oferece adicionar pelo catálogo, editar escolhas e remover talentos. Cada confirmação salva o talento imediatamente e atualiza a prévia dos bônus sem descartar o rascunho dos atributos. O botão Salvar ficha permanece depois de todo o conteúdo, incluindo talentos, e envia o formulário da ficha. A página `/talentos` utiliza o mesmo gerenciador.

A ficha e o Grimório exibem o mesmo bloco recolhível de Características de espécie, com traços da linhagem selecionada, disponibilidade por nível e acesso aos detalhes das magias citadas. Níveis futuros são opcionais. A rota de preparadas aguarda também a carga de espécie antes de revelar o conteúdo, preservando o carregamento estável. Esta consulta requer PostgreSQL 11 / SQLite 12.

Os PV na apresentação têm barra proporcional: verde acima de 50%, amarela de 25% a 50%, vermelha até 25%. Ao chegar a zero ou menos, o preenchimento é zerado e os contadores de morte aparecem. A vida temporária continua separada da barra da vida normal. A animação respeita a preferência por movimento reduzido. Os valores e o estado também aparecem em texto, além da cor.

A ficha, o Grimório e o gerenciador de talentos exibem descrições completas dos talentos e dos benefícios concedidos. As magias concedidas têm descrição recolhível própria, usos gratuitos, atributo/CD quando conhecidos e acesso aos detalhes da magia na apresentação. Os dados vêm em lote da API, sem uma requisição por talento ou magia.

Os controles de vida da ficha usam `<<` / `<` para reduzir 5/1 PV e `>` / `>>` para recuperar 1/5 PV, respeitando o total configurado. Os cliques de PV permanecem disponíveis durante o envio; os outros controles aguardam a fila de vida. Clicar na barra abre um modal flutuante de edição direta, com confirmação/cancelamento. A vida temporária fica ao lado do valor atual/total e salva ao confirmar o campo ou sair dele. Os contadores de morte pertencem ao próprio bloco de PV e aparecem antes de escudo, inspiração e indicadores no celular.


Os botões de PV atualizam a barra imediatamente e agrupam cliques por 450 ms após o último clique. Cada lote envia os valores finais de `currentHp` e `temporaryHp`, com a revisão confirmada. Há no máximo uma gravação de vida por vez; cliques durante o envio entram no próximo lote, sem a resposta antiga sobrescrever o valor visual. Sem vida temporária, cliques opostos podem se anular sem requisição. Navegar, trocar de personagem ou abrir o modal primeiro envia os ajustes pendentes. Ao fechar a aba com alterações pendentes, o navegador pede confirmação. Falhas não repetem o dano automaticamente: a interface consulta o estado real e pede conferência, bloqueando os ajustes se nem a leitura puder ser confirmada.

O modal de vida tem um campo Dano recebido, com prévia e botão Aplicar dano. Recebe um valor positivo, consome os PV temporários primeiro e desconta apenas o excedente dos PV restantes. A edição manual da vida continua disponível em um formulário separado. O backend confirma a operação inteira em uma única gravação com revisão, sem requerer migração adicional.


A vida temporária aparece como uma camada azul sobre a barra normal, da esquerda para a direita, proporcional ao total de PV (com preenchimento visual limitado a 100%, preservando o valor numérico). Os botões de reduzir vida consomem essa reserva primeiro; só o excedente reduz os PV atuais. Botões de recuperar vida curam apenas os PV normais. O agrupamento preserva a ordem de dano e cura: consumir temporários e depois curar não restaura o escudo nem é reduzido indevidamente a um delta zero. Os dois valores finais são gravados juntos com revisão, preservando a proteção contra conflitos.

A ficha mostra a CA ao lado do escudo. Na edição, informe a CA base sem escudo (incluindo Destreza e bônus permanentes) e o bônus mágico adicional do escudo, usando 0 para um escudo comum. Escudo ativo soma 2 + bônus mágico; desativado usa apenas a base. Requer as migrações SQLite 13 / PostgreSQL 12 da API.

Talentos e poderes com benefícios nomeados agora mostram cada habilidade em um tópico recolhível, preservando o texto. Ritual Rápido informa o uso compartilhado restante junto à habilidade. Estilo de Luta e Estilo de Luta Adicional permitem escolher estilos e consultar seus textos. Superioridade em Combate permite selecionar as manobras conhecidas conforme o nível. Essas escolhas ficam salvas no backend e aparecem na ficha e na consulta de poderes do Grimório; as opções de truques do Guardião e Paladino entram na lista de magias automaticamente. Aumento no Valor de Atributo aparece em cada nível previsto das classes do livro. Requer SQLite 14 / PostgreSQL 13; não altera progressão de compêndios.

A edição agora possui “Escolhas do personagem” para todas as 13 classes cadastradas, suas 52 subclasses, as dez espécies/linhagens e os talentos vinculados. Estilos e manobras continuam visíveis diretamente; outros itens são agrupados por origem. Inclui invocações, metamagias, ordens, maestrias, perícias, ferramentas, instrumentos, idiomas, resistências, companheiros, magias específicas e escolhas abertas com texto de referência. Opções dependentes, como truques e rituais do Pacto do Tomo, aparecem quando a opção principal é selecionada.

As escolhas de poderes, a subclasse e os atributos são confirmados juntos por “Salvar ficha”. Talentos continuam com o editor próprio dentro da ficha; o atalho de Versátil filtra talentos de Origem. A preparação de magias também está disponível na própria edição e continua salvando cada preparação/remoção imediatamente, como no catálogo. Escolhas registradas aparecem em uma seção da ficha e dentro da consulta recolhida do Grimório. As decisões de cada uso em combate são lembretes opcionais, não configurações permanentes nem consumo automático de recursos. Exige SQLite 15 / PostgreSQL 14.

Na apresentação da ficha e no Grimório, “Características gerais” reúne classe, subclasse, espécie, talentos e escolhas em uma única lista alfabética. Cada linha identifica origem e nível, e abre um diálogo com descrição, benefícios e opções configuradas. Nesse diálogo, o texto e as habilidades são exibidos diretamente, com acesso às magias vinculadas. Busca por nome/conteúdo, filtro de origem e consulta dos próximos níveis usam os dados já existentes da API. No Grimório, essa lista fica após as magias. A edição de escolhas e o catálogo de classes mantêm seus controles próprios. Esta reorganização exige apenas publicação do frontend, sem migrações de banco.

A recuperação de senha fica em `/recuperar-senha`, acessível pelo login. O link recebido abre `/redefinir-senha`; configure o remetente SMTP e `PASSWORD_RESET_URL` no backend conforme o README dele. Nenhuma credencial SMTP é usada no frontend.
