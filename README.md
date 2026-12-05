# Evolve

Agenda, hábitos, saúde e desenvolvimento pessoal em uma PWA local-first em português brasileiro.

## Executar

Use Node.js 24 e npm. Na raiz do repositório, execute:

```sh
npm ci
npm run dev
```

Abra o endereço indicado pelo Vite. Em **Mais → Configurar perfil e aparência**, cadastre os dados desejados, metas, fuso e período da rotina. Em **Agenda**, crie compromissos ou modelos. Um modelo pode conter linhas como `08:00 Caminhar` ou `Organizar a mesa`. Em **Hoje**, marque atividades, desfaça conclusões e registre água. As ações de cada atividade permitem justificar um pulo ou mudar a data.

## Verificar e publicar

```sh
npm run lint
npm test
npm run build
npm run preview
```

O build gera `dist/` com dependências, manifest, ícones, ilustração e worker locais. Para repetir o ensaio ponta a ponta em Chromium instalado, execute `npm run test:browser` depois do build. O padrão é `/usr/bin/chromium`. A variável `CHROMIUM_PATH` aceita outro executável. O teste serve o build em um subdiretório temporário e usa um perfil descartável.

No GitHub, selecione **Settings → Pages → Build and deployment → GitHub Actions**. Após enviar o código à branch `main`, o workflow testa, compila e publica o artefato. Também pode ser acionado em **Actions → Verificar e publicar → Run workflow**. Pull requests executam a verificação. O roteamento por hash e os caminhos relativos permitem hospedar em `/evolve/`.

## iPhone e offline

Abra o site HTTPS no Safari. Use **Compartilhar → Adicionar à Tela de Início**. Ao abrir o app instalado pela primeira vez, mantenha a conexão até aparecer a confirmação de cache em **Mais**. O Service Worker é gerado no build de produção. A primeira instalação armazena também o módulo de gráficos. Uma nova versão aguarda o fechamento das abas da versão anterior. O cache do aplicativo e o banco pessoal têm ciclos independentes.

Lembretes internos aparecem com a interface aberta. Para alarmes que precisam tocar com a tela bloqueada, configure o Relógio ou exporte o período da Agenda em ICS e importe no Calendário do iPhone.

## Privacidade e recuperação

Os dados ficam no IndexedDB da origem e do perfil de navegador utilizados. Limpeza do site, perda do aparelho ou decisões de retenção do navegador podem removê-los. Armazenamento local não fornece backup permanente nem criptografia automática. Solicite persistência em **Mais**, quando disponível. Dados de endereços e navegadores distintos têm armazenamentos separados.

**Mais → Criar backup** gera um arquivo versionado. Fotos são opcionais. Uma senha ativa AES-GCM com chave derivada por PBKDF2. Guarde a senha, pois não existe recuperação remota. Sem senha, o arquivo é legível. A restauração valida o arquivo e solicita confirmação antes de substituir todo o banco. Um backup sem fotos também substitui as fotos existentes.

Em **Exportar para análise**, escolha datas e categorias, revise o texto, remova detalhes privados e copie ou baixe o relatório. Para incluir o diário, marque o tipo e as entradas individuais. O compartilhamento com o ChatGPT é manual.

A especificação sanitizada está em [SPECIFICATION.md](SPECIFICATION.md). Consulte [PROGRESS.md](PROGRESS.md) para cobertura, limitações e testes e [IMPLEMENTATION.md](IMPLEMENTATION.md) para decisões arquiteturais.
