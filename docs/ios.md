# mova no iPhone (TestFlight, só para a Gabi)

O app do iPhone é o próprio mova publicado (https://mova-eosin.vercel.app) dentro de um app de verdade, com ícone, tela cheia e sem a barra do Safari. Ele é feito com o **Capacitor** (pasta `ios/`, configuração em `capacitor.config.ts`) e gerado na nuvem pelo **Codemagic** (`codemagic.yaml`), então **não precisa de Mac**.

Ele vai pelo **TestFlight**: só quem você convidar instala, não aparece na App Store e não passa pela revisão da Apple.

- **Mudanças no mova chegam sozinhas** no app (ele abre o site publicado). É só fechar e abrir de novo.
- **Cada build vale 90 dias** no TestFlight. Antes de vencer, é só rodar o build de novo no Codemagic (passo 6).

---

## 1. Conta de desenvolvedor da Apple (uma vez)
1. Entre em https://developer.apple.com/programs/enroll com o seu Apple ID.
2. Escolha **Individual** e pague a anuidade (US$ 99).
3. Espere o e-mail de aprovação (normalmente 1–2 dias).

## 2. Registrar o identificador do app (uma vez)
1. Em https://developer.apple.com/account/resources/identifiers, toque em **+**.
2. Escolha **App IDs** → **App**.
3. Descrição: `mova`. Bundle ID: **Explicit**, `com.gabi.mova`.
4. Toque em **Continue** → **Register**.

## 3. Criar o app no App Store Connect (uma vez)
1. Em https://appstoreconnect.apple.com → **Apps** → **+** → **New App**.
2. Plataforma **iOS**. Nome: algo como **mova da Gabi** (o nome precisa ser único na loja, mesmo que o app não seja publicado). Idioma: Português (Brasil).
3. Bundle ID: `com.gabi.mova`. SKU: `mova`. Acesso: **Full Access**.

## 4. Chave da API da App Store Connect (uma vez)
1. No App Store Connect: **Users and Access** → **Integrations** → **App Store Connect API** → **Team Keys** → **+**.
2. Nome: `codemagic`. Acesso: **App Manager**.
3. Baixe o arquivo **.p8**: ele só pode ser baixado uma vez, guarde bem. Anote também o **Issuer ID** e o **Key ID**.

Não mande esse arquivo nem os códigos no chat: eles vão direto no Codemagic.

## 5. Codemagic (uma vez)
1. Crie a conta em https://codemagic.io entrando com o **GitHub**.
2. Adicione o repositório **mova** e escolha **codemagic.yaml** como configuração.
3. **Team settings → Team integrations → Developer Portal → Connect**:
   - nome: **`mova`** (exatamente assim, é o nome usado no `codemagic.yaml`);
   - cole o Issuer ID e o Key ID e envie o arquivo .p8.
4. **Team settings → codemagic.yaml settings → Code signing identities**:
   - **iOS certificates**: gere um certificado **Apple Distribution** usando a chave `mova`;
   - **iOS provisioning profiles**: busque (ou crie) o perfil **App Store** do `com.gabi.mova`.
     - Se o Codemagic não conseguir criar o perfil, crie em https://developer.apple.com/account/resources/profiles: **+** → **App Store Connect** → App ID `com.gabi.mova` → o certificado gerado acima. Depois volte e toque em buscar de novo.

## 6. Gerar o app
1. No Codemagic, abra o app **mova** → **Start new build** → workflow **mova (iPhone) → TestFlight** → branch `main`.
2. Leva uns 10–20 minutos. No fim, o build vai sozinho para o TestFlight.
3. Se der erro, copie a parte vermelha do log e mande para o Claude.

## 7. Instalar no iPhone
1. No App Store Connect → seu app → **TestFlight** → **Internal Testing** → **+**:
   - crie um grupo (ex.: "Eu");
   - adicione você mesma;
   - marque o build.
2. No iPhone, instale o app **TestFlight** da App Store.
3. Abra o convite que chega no e-mail e toque em **Instalar**.
4. Pronto: o mova aparece na tela de início com a florzinha.

Na primeira vez que o build é processado, a Apple pode perguntar sobre criptografia. O app já declara que não usa criptografia especial (`ITSAppUsesNonExemptEncryption = false`), então normalmente não pergunta.
