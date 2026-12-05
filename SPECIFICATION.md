# Evolve

PWA pessoal em português brasileiro para iPhone, com horário de 24 horas, fuso inicial America/Sao_Paulo e moeda BRL. Cadastrar perfil, formação, valores, objetivos e medidas exclusivamente no aparelho. A rotina deve acomodar trabalho, deslocamentos, curso, igreja, férias, semestre, feriados, descanso e mudanças de turno sem presumir horários.

## Fundação

HTML semântico, CSS, módulos JavaScript, Vite, IndexedDB versionado, Service Worker, manifest, Chart.js e Lucide locais. Vitest, fake-indexeddb, ESLint, Prettier e Actions para Pages. Sem servidor obrigatório, cadastro, publicidade, CDN ou análise remota. Interface translúcida, sóbria, responsiva, com navegação inferior, folhas modais, temas claro/escuro/automático, destaque configurável, safe areas, alvos de toque e movimento reduzido.

Hoje reúne saudação, data, próximo compromisso, prioridades, rotina, hábitos, progresso, água, peso, sono e próximo treino. Personalizar indicadores e registrar rapidamente. Concluir, desfazer, ordenar, justificar pulos, adiar e consultar dias futuros. Agenda diária/semanal/mensal com categorias livres, prioridades, descrição, início/fim, recorrência, conflitos, reagendamento, cancelamento e ICS. Categorias sugeridas incluem trabalho, faculdade, inglês, igreja, academia, saúde, estudos, família, relacionamentos, lazer e cuidados pessoais. Modelos de manhã, pós-trabalho, noite, sábado, domingo, férias e semestre têm itens ordenados, dias, duração e hora opcional. Separar modelos e ocorrências, preservar histórico, gerar sem duplicação e permitir exceções. Hábitos têm nome, categoria, descrição, dias, hora, meta qualitativa ou quantitativa, unidade, início e status ativo/pausado/arquivado. Histórico e consistência semanal/mensal respeitam descanso e doença.

## Saúde e espiritualidade

Perfil físico editável com histórico. Peso e medidas de abdômen, peitoral, braços, cintura, quadril, coxas e personalizadas com comparativos. Fotos comprimidas em Blob no IndexedDB com data, vista frontal/lateral/posterior, comparação e exclusão individual. Treinos semanais com fichas, exercícios, séries, repetições, cargas, descanso, observações e histórico de frequência e carga. Meta semanal configurável inicialmente de três sessões. Refeições planejadas ou realizadas com alimentos, porções, observações e nutrientes manuais opcionais. Água em 150/250/500 ml ou volume livre. Sono com horários, duração atravessando meia-noite, qualidade, despertares e médias. Medicamentos, consultas, exames e sintomas opcionais. Sem diagnóstico, prescrição ou estimativa nutricional automática.
Espaço cristão para oração, pedidos, gratidão, igreja, planos bíblicos configuráveis, capítulos lidos, versículos e reflexões offline, sem pontuação.

## Desenvolvimento

Áreas configuráveis de maturidade, emoções, comunicação, postura, vocabulário, relações, habilidades sociais, confiança, higiene, estilo, leitura, disciplina, produtividade, telas, finanças, carreira e estudos. Objetivos, atividades práticas, reflexões, livros, páginas e sessões por habilidade. Tempo de tela manual. Diário privado com humor, acontecimentos e revisão diária, semanal e mensal sobre aprendizados, relações, gratidão, dificuldades e prioridades. Metas qualitativas/quantitativas de curto, médio e longo prazo com área, motivação, início, prazo, etapas, tarefas, histórico e status.

## Consolidação

Receitas, despesas, categorias, recorrência, parcelas, contas pagas/pendentes, orçamento, objetivos e resumo mensal. Evolução filtra período/categoria e compara hábitos, tarefas, treinos, medidas, peso, água, sono, estudo e metas por semana, mês e ano. Distinguir zero de ausência de registro e evitar notas pessoais. Exportar para análise com seleção de período, campos e reflexões, prévia editável, cópia e download Markdown/texto/JSON/CSV. Prompt opcional para orientação realista e sustentável. Sem envio automático. Excluir diário e fotos por padrão.

## Integridade e entrega

IDs únicos, timestamps, índices, migrações, transações, datas civis e virada do dia. Backup versionado com fotos opcionais, validação, prévia, confirmação, prevenção de duplicatas, lembrete e data do último backup. Considerar Web Crypto com senha. Apagar tudo mediante confirmação, tratar quota e pedir persistência. Alertas internos com app aberto, ICS e orientação para Calendário/Relógio do iPhone. Atualizações do cache preservam IndexedDB. Documentar instalação, riscos de armazenamento local, testes e pendências. Cobrir CRUD, reabertura, migração, recorrências, reagendamento, metas, saúde, finanças, backup inválido e datas. Conferir build em subdiretório, manifest, worker, instalação física, modo avião, fotos, exportação, temas e atualização.
