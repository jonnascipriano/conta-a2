# Conta A2

Aplicação de finanças pessoais construída com React, JavaScript, Vite e Tailwind CSS. Acompanhe ganhos, gastos, cartões de crédito e gastos fixos recorrentes. Os dados existentes continuam no armazenamento local do navegador usando a chave `conta_a2_financas_v1`.

## Executar localmente

```bash
npm install
npm run dev
```

Para validar ou gerar a versão de produção, execute `npm run build`. Os arquivos compilados serão criados em `dist/`. Use o servidor Vite (`npm run dev`) para abrir o aplicativo; ele não deve ser aberto diretamente como `file://`.

## Publicar no GitHub Pages

O workflow em `.github/workflows/deploy.yml` compila e publica o site automaticamente quando há um push para `main`, e tenta habilitar o Pages. Se a configuração automática não for permitida, abra **Settings → Pages** e escolha **GitHub Actions** como fonte de publicação. Depois do primeiro deploy, o site ficará disponível em `https://jonnascipriano.github.io/conta-a2/`.

`legacy.html` contém a versão anterior em HTML e JavaScript puro. Como `file://` e o servidor Vite possuem armazenamentos locais separados, use **Exportar dados para a versão React** na versão anterior e depois **Importar** no Dashboard React para migrar seus lançamentos.
