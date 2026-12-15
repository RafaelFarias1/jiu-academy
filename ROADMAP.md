# Roadmap da Jiu-Jitsu Academy

Atualizado em 15 de dezembro de 2026 · [Abrir protótipo](https://jiu-academy-prototipo.vercel.app) · [Guia do projeto](README.md)

**Próximo passo sugerido** — apresentar o protótipo aos dois professores e observar como fazem uma chamada pelo celular. Usar a foto de exemplo e dados fictícios.

## Onde estamos

| Ambiente | O que funciona | Limite atual |
| --- | --- | --- |
| Protótipo público na Vercel | Dois perfis de professor, um de aluno e 15 vídeos de exemplo | Cada aba é independente. Recarregar descarta alterações e fotos. |
| Servidor local | Contas, dados persistentes em SQLite e consulta ao canal a cada 15 minutos | A sincronização depende do servidor ligado e do feed recente do YouTube. |
| Versão online para a equipe | Planejada | Falta disponibilizar contas reais e armazenamento compartilhado privado. |

## Roadmap original concluído

- [x] 1. **Panorama** — frequência, ausências, aniversários, matrículas e alertas para avaliação de grau.
- [x] 2. **Evolução** — histórico, calendário, horas de treino e sequência de semanas.
- [x] 3. **Desafios e ranking** — meta mensal e medalhas de 10, 50, 100 e 500 treinos.
- [x] 4. **Diário** — anotações individuais sobre aprendizados, dificuldades e revisões.
- [x] 5. **Biblioteca** — técnicas por categoria e ciclo, favoritos e progresso de aprendizado.
- [x] 6. **Mural** — comunicados, eventos e fotos de treino.
- [x] 7. **Personalização** — tema claro e escuro, foto de perfil, carteirinha e celebração de graduação.

## Outras entregas

- [x] Cadastro de alunos com idade calculada, faixa, grau, data do último grau e histórico de graduação.
- [x] Academias com listas de alunos, vínculo com várias unidades e local por aula.
- [x] Agenda e publicação de aulas organizadas por ciclos de conteúdo.
- [x] Chamada pela foto da turma com marcação manual, correção e contagem de presenças.
- [x] Integração com o [canal Jiu-Jitsu Academy](https://www.youtube.com/channel/UCDyT4cYKZPsA1FLXaxI64aA/videos) na versão com servidor.
- [x] Início simplificado por perfil, navegação móvel, medalhas animadas em SVG e suporte a movimento reduzido.

## Próximas etapas propostas

A ordem abaixo pode mudar após o teste com os professores. Ainda não há datas de entrega definidas.

### 1. Validar a rotina no tatame

- [ ] Pedir a cada professor que cadastre uma academia, vincule alunos e publique uma aula.
- [ ] Fazer uma chamada com a foto fictícia, corrigir uma marcação e conferir o total.
- [ ] Entrar como Lucas na mesma aba e conferir presença, progresso e conteúdo do ciclo.
- [ ] Registrar dúvidas, tempo de chamada e os três principais pontos de dificuldade.

**Critério de conclusão** — os dois professores conseguem concluir a chamada sem ajuda e o aluno encontra o treino correspondente.

### 2. Preparar a versão online privada

- [ ] Definir hospedagem da API, banco persistente e armazenamento privado de fotos.
- [ ] Separar demonstração e produção. Configurar convites, recuperação de senha e encerramento de sessões.
- [ ] Testar permissões de professores e alunos, incluindo acesso ao diário, fotos e listas de cada academia.
- [ ] Definir autorização, prazo de retenção e exclusão de imagens antes de usar fotos reais.
- [ ] Automatizar backups e testar uma restauração com dados fictícios.
- [ ] Ativar a sincronização do YouTube no servidor hospedado e conferir a importação sem duplicatas.

**Critério de conclusão** — uma chamada registrada em um celular aparece na conta correta em outro dispositivo, sobrevive a uma reinicialização e pode ser restaurada de um backup.

### 3. Fazer um piloto com uma turma

- [ ] Convidar os dois professores e um grupo pequeno de alunos após a etapa 2.
- [ ] Acompanhar um ciclo de conteúdo e comparar os registros de presença com a conferência dos professores.
- [ ] Validar o fluxo para alunos visitantes e que treinam em mais de uma academia.
- [ ] Priorizar correções com base nas dificuldades observadas antes de ampliar o acesso.

**Critério de conclusão** — revisar as divergências de presença, corrigir falhas de acesso e obter a aprovação dos professores para incluir outras turmas.

## Ideia adiada

**Reconhecimento facial no check-in** — ficou para depois por decisão do projeto. O fluxo atual usa marcação manual na foto. Antes de retomar, avaliar necessidade, privacidade, consentimento, alternativas sem biometria e revisão de erros pelo professor.
