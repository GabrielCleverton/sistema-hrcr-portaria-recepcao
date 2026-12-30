# Sistema HRCR — Portaria, Recepção, Visitas e Acompanhantes

Implementação do fluxo descrito na apresentação **Protocolo Institucional de Portaria, Recepção, Controle de Acesso, Visitas e Acompanhantes** do Hospital Regional de Catolé do Rocha (HRCR), com:

- frontend em **Next.js 14** (App Router + TypeScript + Tailwind);
- backend em **Spring Boot 2.7** (Java 8);
- banco de dados **H2 em arquivo** (salvo em `data/portariadb.mv.db`);
- cadastro de acompanhantes (documento CPF ou RG), controle de visitas/trocas com numeração sequencial por paciente, exceções, ocorrências, indicadores;
- consulta por período e relatório pronto para **impressão/PDF** (geral ou por paciente);
- snapshots salvos no navegador para reimpressão posterior;
- cadastro de pacientes tendo o **CPF ou o CNS como chave primária**, com relatório completo por paciente e exclusão assistida;
- identidade visual e logotipo extraídos do documento institucional.

## Como executar

### 1. Backend

Opção A — usar o JAR já gerado:

```bat
run-backend.cmd
```

Opção B — recompilar do código-fonte:

```bat
build-backend.cmd
run-backend.cmd
```

O backend sobe em `http://127.0.0.1:8080`. O console H2 fica em `http://127.0.0.1:8080/h2-console` (`sa` / senha vazia / JDBC `jdbc:h2:file:./data/portariadb`).

### 2. Frontend

```bat
run-frontend.cmd
```

A aplicação abre em `http://localhost:3000` e exige login.

> Use os dois terminais abertos: um para o backend e outro para o frontend.

### 3. Login (JWT)

- A API é protegida por **JWT**: todas as rotas `/api/**` exigem `Authorization: Bearer <token>`, exceto `POST /api/auth/login`.
- No primeiro início com o banco sem usuários, é criado o administrador inicial:
  - **Usuário:** `admin`
  - **Senha:** `admin123`
- Recomenda-se alterar a senha após o primeiro acesso (veja `POST /api/auth/change-password` abaixo) e definir um segredo próprio em `app.jwt.secret` no `application.properties` antes de uso real.
- O token expira em 8 horas (`app.jwt.expiration-hours`). Ao expirar ou ser invalidado, o frontend volta para a tela de login.
- O botão de sair no canto superior direito encerra a sessão no navegador.
- Endpoints de autenticação:
  - `POST /api/auth/login` — `{ "username": "...", "password": "..." }` → `{ token, tokenType, expiresIn, user }`
  - `GET /api/auth/me` — dados do usuário autenticado
  - `POST /api/auth/change-password` — `{ "currentPassword": "...", "newPassword": "..." }`

## Funcionalidades por tela

- **Painel**: fluxo universal de chegada, princípios do protocolo e indicadores do mês.
- **Menu Acesso e Portaria**: no menu lateral, “Acesso e Portaria” é um submenu que abre as páginas **Visitas**, **Trocas**, **Todas as Trocas**, **Fornecedores** e **Autoridades** (a antiga página única de Acessos foi removida). O menu pode ser recolhido/expandido e abre automaticamente na página ativa.
- **Pacientes**: cadastro/busca por **CPF (11 números) ou CNS — Cartão Nacional de Saúde (15 números)** ou por nome, com checkboxes para escolher o tipo de documento; o cadastro do paciente inclui **enfermaria/setor e leito** e o **1º acompanhante** (salvo junto no mesmo formulário, com documento CPF ou RG); botões **Editar** (abre o paciente no formulário e foca o nome), **Relatório**, **Selecionar** e **Excluir** em cada paciente — a exclusão remove o cadastro e os registros de portaria vinculados a ele; a **idade é calculada automaticamente** a partir da data de nascimento (exibida no formulário e no relatório); relatório individual por período separado por partes (Resumo, Dados cadastrais, Acessos e visitas, Acompanhantes, Trocas e Ocorrências), uma parte visível por vez, pronto para impressão/PDF. O botão **Selecionar** leva o paciente para a tela de Trocas com os dados preenchidos. Fornecedores e autoridades não entram no relatório do paciente.
- **Visitas**: registro de visitas de visitantes vinculadas ao paciente, com credencial, horários institucionais (enfermarias 14h–15h e 19h–20h; UTI 15h–15h30), urgência, exceção autorizada e ocorrências; ao informar o **CPF ou Cartão do Paciente (CNS)**, o sistema consulta o cadastro e **traz os dados do paciente** (nome, nascimento, idade, cidade, enfermaria/leito, observações) e o nome já preenchido, com botão **Editar paciente** para alterar esses dados ali mesmo; a **credencial** é um número de protocolo gerado pelo sistema (não precisa digitar); lista as visitas do período com opção de registrar a saída e botão **Excluir** em cada visita.
- **Trocas**: registro de trocas de acompanhantes nos horários 07h–09h e 18h–20h, com janelas de troca e exceções; a lista **Trocas registradas** mostra somente as trocas do paciente informado no formulário; o **Nº da troca** é automático e sequencial por paciente (1, 2, 3...); **Acompanhante que sai** já vem preenchido com o último acompanhante registrado do paciente; o documento do acompanhante que entra pode ser **CPF ou RG** (seleção por checkbox); ao informar o CPF/CNS do paciente, o quadro **Dados do paciente** aparece com o botão **Editar paciente** e a enfermaria/leito do cadastro do paciente são preenchidos automaticamente.
- **Todas as Trocas**: página separada com todas as trocas de acompanhantes registradas durante um período selecionado.
- **Fornecedores**: registro de acesso de fornecedores; para **empresa**, o formulário pede o **CNPJ**, com máscara `00.000.000/0000-00`, validação da quantidade exata de **14 números** no frontend e no backend (salvamento bloqueado se estiver incompleto) e indicação de quantos números faltam; para **pessoa física**, documento RG/CPF opcional. A credencial é um número de protocolo gerado pelo sistema. Lista os fornecedores do período com setor/destino, credencial/protocolo, status, saída e exclusão.
- **Autoridades**: registro de acesso de autoridades com nome, **cargo/órgão**, documento, setor, destino/motivo, credencial gerada pelo sistema e observações; lista as autoridades do período com credencial/protocolo, status, saída e exclusão.
- **Relatórios / Impressão**: abas individuais — **Indicadores**, **Geral do paciente**, **Pacientes**, **Visitantes**, **Acompanhantes**, **Fornecedores**, **Autoridades**, **Fornecedores e Autoridades** e **Visitas e Trocas**. Ao escolher um paciente, o relatório **Geral do paciente** abre com tudo que está cadastrado, separado por partes (uma por vez). A aba **Acompanhantes** contabiliza os acompanhantes cadastrados no período (`Companion`). A aba **Fornecedores e Autoridades** traz somente a quantidade de fornecedores e autoridades que entraram no período, fora da contagem de pacientes. Em todas é possível escolher **Geral (todos os pacientes)** ou um **paciente específico** durante o período, com botão **Imprimir / Salvar PDF** e snapshots locais para impressão futura.
- **Credencial / protocolo**: nos acessos (Visitas, Fornecedores e Autoridades) o campo de credencial é gerado automaticamente pelo sistema no formato `PRT-AAAAMMDD-0000`, sem digitação.

### Vínculo por CPF ou CNS

Os formulários de **Visitas**, **Trocas**, **Ocorrências** e o cadastro de **Pacientes** usam o campo *CPF ou CNS do paciente* com checkboxes **CPF (11 números)** e **CNS (15 números)** para o funcionário escolher o documento. O sistema valida a quantidade de números e bloqueia o salvamento quando o documento está incompleto. Ao completar o documento, o sistema consulta o cadastro, preenche o nome quando o paciente já existe e cria o cadastro automaticamente ao salvar um registro novo. Registros antigos sem CPF/CNS continuam aparecendo no relatório do paciente quando o nome do paciente coincide com o nome cadastrado. Ao registrar uma troca, o acompanhante que entra é gravado como novo acompanhante ativo e o que sai é encerrado.

### Fornecedores empresa — CNPJ

No formulário de **Fornecedores**, ao marcar **Empresa (CNPJ)** o campo de documento passa a ser o CNPJ e exige exatamente **14 números** (`00.000.000/0000-00`): a máscara limita a 14 dígitos, o formulário mostra “CNPJ incompleto (faltam X)” e bloqueia o envio enquanto faltar número, e o backend rejeita com HTTP 400 qualquer CNPJ com quantidade diferente de 14 números.

### Contagem de acompanhantes, fornecedores e autoridades

- **Acompanhantes** são contabilizados pelo cadastro de acompanhantes (`GET /api/companions?from=&to=&patientCpf=`), incluindo o 1º acompanhante cadastrado com o paciente e os que entram pelas trocas.
- **Fornecedores e autoridades** ficam fora da contagem de pacientes, visitantes e acompanhantes no relatório do paciente e nos indicadores; o endpoint `GET /api/stats` devolve `totalFornecedores`, `totalAutoridades`, `fornecedoresEmpresa`, `fornecedoresPessoaFisica` e `totalExternos` para o relatório próprio do período.

## Banco de dados

Os dados ficam no arquivo `data/portariadb.mv.db`. Para recomeçar do zero com o backend parado, apague os arquivos dentro de `data/`.

## API (resumo)

- `GET /api/meta` — listas de apoio
- `GET /api/access`, `POST /api/access`, `PUT /api/access/{id}/exit`, `DELETE /api/access/{id}`
- `GET /api/companions`, `POST /api/companions`, `PUT /api/companions/{id}/checkout`, `GET /api/companions/latest?patientCpf=`
- `GET /api/swaps`, `POST /api/swaps`, `GET /api/swaps/next-number?patientCpf=`
- `GET /api/occurrences`, `POST /api/occurrences`
- `GET /api/stats?from=YYYY-MM-DD&to=YYYY-MM-DD&patientCpf=`
- `GET /api/patients?q=CPF_CNS_ou_nome`, `GET /api/patients/{cpf_ou_cns}`, `POST /api/patients`, `DELETE /api/patients/{cpf_ou_cns}`
- `GET /api/patients/{cpf_ou_cns}/report?from=YYYY-MM-DD&to=YYYY-MM-DD` — relatório completo do paciente
- Os endpoints de acessos, acompanhantes, trocas, ocorrências e indicadores aceitam o filtro `patientCpf` (CPF ou CNS); no caso de acessos, combina com `type`

Filtros de período usam `from` e `to` no formato `YYYY-MM-DD`.

As trocas de acompanhantes são contabilizadas nos indicadores pela **janela declarada no registro** (`MANHA_07_09`, `NOITE_18_20` ou `EXCECAO`), e não pelo relógio do momento do cadastro. O formulário de troca preenche automaticamente a exceção e o autorizador quando a janela "Exceção" é selecionada.

## Deploy (Vercel + Render)

A arquitetura de produção usa o **frontend Next.js na Vercel** e o **backend Spring Boot no Render** (Docker), com o banco H2 em arquivo dentro do container.

### Backend no Render

O arquivo [`render.yaml`](render.yaml) na raiz é um Blueprint do Render:

1. Envie o repositório para o GitHub.
2. No Render, clique em **New → Blueprint** e selecione o repositório.
3. O Render lê o `render.yaml`, constrói `backend/Dockerfile` e sobe o serviço `hrcr-portaria-api`.
4. Health check público: `GET https://<servico>.onrender.com/api/health`.
5. Login inicial: `admin` / `admin123` (definido em `APP_ADMIN_PASSWORD`; troque após o primeiro acesso).

Variáveis de ambiente aceitas pelo backend:

| Variável | Padrão | Função |
| --- | --- | --- |
| `PORT` | `8080` | Porta HTTP (o Render define automaticamente) |
| `APP_JWT_SECRET` | segredo de desenvolvimento | Segredo JWT (o Render gera um valor aleatório no Blueprint) |
| `APP_ADMIN_USERNAME` / `APP_ADMIN_PASSWORD` / `APP_ADMIN_NAME` | `admin` / `admin123` / `Administrador` | Usuário inicial criado quando o banco não tem usuários |
| `APP_CORS_ALLOWED_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000,https://*.vercel.app` | Origens liberadas (lista separada por vírgula; aceita `*`) |
| `SPRING_DATASOURCE_URL` | arquivo H2 em `/app/data/portariadb` | Banco de dados |
| `H2_CONSOLE_ENABLED` | `false` | Habilita o console H2 em `/h2-console` |

> **Importante (plano gratuito do Render):** o disco do container é efêmero — os dados são perdidos a cada novo deploy ou reinício do serviço. Para uma apresentação isso é suficiente; para persistência real, adicione um **Persistent Disk** montado em `/app/data` (plano pago) ou use um banco externo via `SPRING_DATASOURCE_*`.

### Frontend na Vercel

1. No painel da Vercel, **Add New → Project** e importe o mesmo repositório.
2. Configure **Root Directory = `frontend`** (o framework Next.js é detectado automaticamente).
3. Em **Environment Variables**, defina `NEXT_PUBLIC_API_BASE` com a URL pública do backend + `/api`, por exemplo `https://hrcr-portaria-api.onrender.com/api` (variável de build — após alterá-la, faça um novo deploy).
4. Deploy. O CORS do backend já libera `https://*.vercel.app` por padrão; se usar domínio próprio, inclua-o em `APP_CORS_ALLOWED_ORIGINS`.

### Teste local do build de produção

```bat
cd frontend
set NEXT_PUBLIC_API_BASE=https://hrcr-portaria-api.onrender.com/api
npm ci
npm run build
npm start
```

## Observações

- O protocolo prevê que a portaria não informa diagnóstico, leito ou dados sensíveis; o sistema reforça isso no texto das telas.
- Exceções registram sempre responsável pela autorização e motivo (Direção Geral, Direção Técnica, Jurídico, equipe médica plantonista, Serviço Social).
- O login com JWT já está ativo. Perfis de acesso diferenciados por tela, recuperação de senha por e-mail e trilha de auditoria reforçada ainda devem ser evoluídos conforme a política de segurança da instituição antes de uso hospitalar real. O usuário inicial e o segredo JWT padrão devem ser trocados.
