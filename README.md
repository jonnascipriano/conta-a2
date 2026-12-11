# Conta A2

Aplicação de finanças pessoais construída com React, JavaScript, Vite, Tailwind CSS, Firebase Authentication e Cloud Firestore. Acompanhe ganhos, gastos, cartões de crédito e gastos fixos recorrentes. Os dados financeiros compartilhados são lidos e gravados no Firestore; o tema continua salvo localmente no navegador.

## Executar localmente

```bash
npm install
npm run dev
```

Para validar ou gerar a versão de produção, execute `npm run build`. Os arquivos compilados serão criados em `dist/`. Use o servidor Vite (`npm run dev`) para abrir o aplicativo; ele não deve ser aberto diretamente como `file://`.

## Publicar no GitHub Pages

O workflow em `.github/workflows/deploy.yml` compila e publica o site automaticamente quando há um push para `main`, e tenta habilitar o Pages. Se a configuração automática não for permitida, abra **Settings → Pages** e escolha **GitHub Actions** como fonte de publicação. Depois do primeiro deploy, o site ficará disponível em `https://jonnascipriano.github.io/conta-a2/`.

Em dispositivos móveis, a opção **Instalar app** usa o prompt do navegador quando disponível. No iPhone/iPad, use o Safari e escolha **Compartilhar → Adicionar à Tela de Início**. A instalação precisa ser acessada por HTTPS (como no GitHub Pages) ou por `localhost`.

`legacy.html` contém a versão anterior em HTML e JavaScript puro. Como `file://` e o servidor Vite possuem armazenamentos locais separados, use **Exportar dados para a versão React** na versão anterior e depois **Importar** no Dashboard React para migrar seus lançamentos.

## Firebase

- O login aceita somente `jonnascipriano@gmail.com` e `loiolalidia486@gmail.com`. Cada pessoa cria a própria conta e confirma o endereço de e-mail antes de abrir o banco.
- As regras seguras que devem ser publicadas no Firestore estão em `firestore.rules`. Elas permitem acesso apenas a esses dois e-mails verificados no documento `households/conta-a2`; os outros documentos continuam bloqueados.
- No primeiro login verificado, a tela inicial permite importar explicitamente os dados locais deste navegador ou criar uma base vazia. A base só é criada se ainda não existir; transações do Firestore evitam sobrescrever alterações simultâneas dos dois usuários.
- A configuração do Firebase para Web no código é pública por natureza. A segurança dos dados depende das regras do Firestore e da autenticação, não de esconder essa configuração.
- Ao lançar uma compra no cartão, é possível dividir cada parcela igualmente entre a pessoa selecionada e Lídia (ou Jonnas, se Lídia estiver selecionada). A fatura mantém o valor integral, enquanto os resumos e filtros mostram a parte de cada pessoa.
- Na aba **Cartão de Crédito**, confirme separadamente o pagamento mensal de Jonnas ou Lídia. O aplicativo salva cada status individual no banco compartilhado e mostra uma previsão das parcelas e faturas dos próximos seis meses.
- No resumo do Dashboard, Jonnas ou Lídia também pode registrar como pago o valor mensal de cartão devido por outras pessoas; o status recebido fica compartilhado.
