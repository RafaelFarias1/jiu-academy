# Jiu-Jitsu Academy

[Abrir o protótipo na Vercel](https://jiu-academy-prototipo.vercel.app) · [Roadmap](ROADMAP.md)

Aplicativo web responsivo para uma academia. Requer Node.js 24 ou mais recente. Execute `npm ci` e `npm start`. Abra http://127.0.0.1:4173 no mesmo computador.

## Protótipo público

O comando `npm run build` monta a versão estática em `dist/` com dados fictícios de um SQLite novo em memória. A Vercel serve apenas essa pasta. Selecione Rafael, Bruno ou Lucas para explorar o app. Cada aba mantém suas alterações e fotos em memória até recarregar ou fechar. Use apenas dados de teste. Os perfis simulam permissões e não oferecem autenticação real.

O protótipo inclui uma seleção de 15 vídeos públicos do canal. Para sincronização automática e dados persistentes, execute a versão com servidor. Rode `node --test prototype.test.mjs youtube.test.js` após o build para verificar a demonstração e o leitor do canal.

## Demonstração local

Use os atalhos para Rafael e Bruno (professores) ou Lucas (aluno). A senha dos exemplos é `tatame123`. O arquivo persistente `demo.sqlite` contém registros fictícios, incluindo chamadas históricas sem fotos. As novas chamadas exigem foto. Use apenas dados e imagens de teste nesse modo. Os atalhos estão disponíveis para qualquer pessoa que acesse a demonstração.

- Em **Alunos → Novo aluno**, cadastre o nome, nascimento, faixa, grau, data do último grau e credenciais. A idade acompanha o aniversário.
- Em **Ciclos**, programe temas com períodos sem sobreposição. O painel mostra automaticamente o ciclo em vigor pelo horário de São Paulo. O botão **Canal** configura o endereço público do YouTube.
- Em **Nova aula**, escolha professor e ciclo. Aulas avulsas também são permitidas. Os alunos podem consultar as publicações e abrir os vídeos vinculados.
- Abra **Check-in**, escolha uma imagem e marque quem aparece na foto. Toque na imagem para ampliar. Reabra **Chamada** para corrigir a lista ou substituir a foto. Cada aula guarda uma foto, visível somente para professores. Uma nova confirmação substitui a lista daquela aula. Não há identificação automática.
- O gráfico conta presenças por aula nos sete dias exibidos. Navegue pelas setas para consultar outros períodos. Cada aluno vê só as próprias presenças.

## Base separada para a academia

Crie um arquivo local `.env` com as seis variáveis abaixo preenchidas. Use endereços distintos e senhas fortes diferentes. Inicie com `node --env-file=.env server.js` em vez de `npm start`. Confira que a tela não mostra atalhos de demonstração.

```
PROF_NAME=
PROF_EMAIL=
PROF_PASSWORD=
PROF2_NAME=
PROF2_EMAIL=
PROF2_PASSWORD=
```

Com PROF_EMAIL preenchido, as duas contas são criadas na primeira inicialização de `academy.sqlite`. Alterar o arquivo depois não troca as senhas. Não compartilhe o arquivo, as bases ou backups. Os dados e as fotos ficam no SQLite local. As sessões expiram em 24 horas ou quando o processo é reiniciado.

O servidor escuta apenas em 127.0.0.1. Para acesso externo ainda é necessário hospedar com volume persistente, HTTPS, proxy que preserve o Host e SECURE_COOKIE=1. Antes do uso real, defina o acesso e a retenção das fotos com a turma, organize backups protegidos e implemente troca e recuperação de senha. Não exponha a demonstração.

## Testes

Com o Google Chrome instalado, execute `npm test`. O teste usa a porta 4197 e um SQLite em memória. O brasão serve como imagem de teste para não usar fotos pessoais.

## Biblioteca e graduações

Em **Biblioteca → Nova técnica**, o professor pode escolher uma capa, associar a técnica a um ciclo e adicionar anotações ou um link do YouTube. As três técnicas iniciais da demonstração são exemplos com capas geradas por IA. Os vídeos das aulas aparecem na biblioteca quando o professor inclui os links nas publicações. Cada conta tem uma lista privada de técnicas salvas.

Em **Alunos**, filtre pela faixa e ordene por treinos desde o grau ou pela data da última aula. A contagem inclui o dia da graduação. Se a data estiver em branco, a lista exibe um traço. Não existe um limite automático para graduação. Na ficha, use **Registrar graduação** para criar uma entrada no histórico com data e professor. **Editar** permite corrigir dados cadastrais e não registra uma nova graduação.

## Chamada pela foto

Toque na foto, selecione o nome e confira a numeração em **Ver presentes**. Toque em um número para corrigir ou remover a presença. Para reposicionar, toque no novo lugar e selecione o mesmo aluno. Trocar a foto mantém os nomes, mas limpa os pontos. A opção **Usar foto fictícia** existe apenas na demonstração. Os pontos são marcações manuais. Não há análise biométrica.

## Rotina dos professores e alunos

A barra principal fica no topo no computador e na base no celular. Ela reúne Início, Aulas, Alunos (ou Diário para alunos), Biblioteca e Mais. Abra **Mais** para acessar as outras áreas. O gráfico de frequência fica em **Panorama** para professores e em **Evolução** para alunos.

1. **Panorama** mostra alunos com mais de 15 dias sem presença, aniversários do mês, média por chamada nos últimos 30 dias e matrículas acumuladas por mês. A média agrupa turmas pelo título e horário e inclui chamadas registradas com zero presenças. Na ausência de histórico, o cálculo de ausência usa a matrícula. O painel indica quando faltam datas. A referência de avaliação é configurável pela equipe. O aviso começa em 80% do valor, arredondado para cima, contando a partir do último grau inclusive. O professor decide quando graduar. A demonstração usa seis treinos como exemplo.
2. **Evolução** reúne a linha do tempo, o calendário, o recorde de semanas seguidas e o tempo total de treino. Cada presença vale a duração cadastrada da aula. O formulário sugere 60 minutos. Aulas sem duração continuam contando para a frequência. O total de horas exclui as durações desconhecidas.
3. **Desafios e ranking** ficam em Evolução. O professor define uma meta mensal. O ranking conta um ponto por presença e exibe os empates. O aluno vê sua posição e grupos por pontuação, sem os nomes dos colegas. As medalhas correspondem a 10, 50, 100 e 500 treinos.
4. **Diário** permite ao aluno registrar aprendizados, dificuldades, revisões, anotações e impressões após a chamada. Os dados do diário e o progresso individual são filtrados na API por conta. O professor não os recebe. O arquivo SQLite contém os dados em texto legível e precisa de acesso restrito.
5. **Biblioteca** permite escolher uma categoria por técnica e filtrar pelo estágio de aprendizado. Na ficha da técnica, o aluno pode anotar o que quer revisar e alterar seu estágio.
6. **Mural** reúne avisos, fotos e eventos. Uma publicação com foto fica visível às contas da academia e exige confirmação de autorização. Avisos de mudança de horário não alteram o calendário. Edite a aula separadamente.
7. **Personalização** permite alternar o tema pelo botão da lua ou do sol e trocar a foto pelo menu da conta. A foto dos professores aparece nas publicações. A foto de cada aluno é acessível a ele e aos professores. A carteirinha fica no início do aluno e na ficha. A comemoração aparece ao registrar a graduação e no início do aluno até que ele a dispense naquele dispositivo.

## Academias

Os professores podem abrir **Academias** em **Mais**. Em **Nova academia**, informe o nome e marque os alunos. **Editar** permite renomear a academia e alterar a lista de alunos sem apagar contas ou históricos. Um aluno pode fazer parte de várias academias. A ficha do aluno também permite editar esses vínculos.

Em cada academia, use **Nova aula** para preencher o local automaticamente. Na agenda, o campo **Academia** permite escolher ou alterar o local da aula. A chamada mostra primeiro os alunos vinculados ao local e mantém os demais disponíveis para treinos como visitantes. O check-in não altera as matrículas.

Os dois professores administram todas as academias da equipe. Os alunos veem os próprios vínculos e o local das aulas na agenda compartilhada. A página com as listas de alunos fica restrita aos professores. Cadastros anteriores ficam sem vínculo e aulas anteriores sem local até que um professor os edite.

## Medalhas e movimento

Em **Evolução**, professores usam **Ver medalhas**. Alunos podem tocar em uma medalha, mesmo bloqueada, para ver o desenho e quantos treinos já completaram. A galeria também abre pela ficha do aluno em **Evolução e medalhas**. A prévia não registra presenças. A data de conquista corresponde ao treino que completou o marco, calculado a partir das presenças confirmadas.

Os SVGs, gráficos e transições respeitam a opção de movimento reduzido do sistema. O arquivo `previews/medalhas.html` funciona offline. Para gerar as prévias novamente, execute `node medal-preview.mjs` com Google Chrome e FFmpeg instalados.

## YouTube

A aba **Biblioteca → YouTube** lista os vídeos públicos importados, com busca por título. Em **Início**, toque na aba **YouTube** ao lado das técnicas do ciclo para ver os três mais recentes. As miniaturas são carregadas do YouTube e os links abrem no YouTube. O servidor mantém apenas metadados no SQLite, sem baixar os vídeos.

O servidor usa o executável `curl` e consulta o feed Atom na inicialização, ao mudar o canal e a cada 15 minutos enquanto está ligado. A tela aberta consulta o servidor a cada minuto. O endereço configurável em **Ciclos → Canal** precisa ter o formato `https://www.youtube.com/channel/UC...` para ativar a importação. Um endereço com @ funciona como link simples. A variável `YOUTUBE_SYNC=off` desativa as consultas externas nos testes.

O feed cobre apenas as publicações recentes e pode incluir Shorts. Cada ID de vídeo é salvo uma única vez por canal. O título é atualizado quando reaparece no feed. Os vídeos já importados ficam no histórico, mesmo se o autor os tornar indisponíveis. Se o servidor ficar desligado por muitas publicações, algumas poderão sair do feed antes da próxima consulta. Para validar a integração sem rede, use `node --test youtube.test.js`.
