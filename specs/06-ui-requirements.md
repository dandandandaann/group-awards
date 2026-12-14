# 06 — UI Requirements

Angular SPA. All user-facing text in **pt-BR**. This table is the canonical string reference; the frontend uses these strings verbatim.

## Routes

| Route | Page | Access |
|-------|------|--------|
| `/login` | Login ("Entrar") | anonymous |
| `/registrar` | Registration ("Criar conta") | anonymous |
| `/` | Dashboard "Meus Awards" — list of owned awards + awards the user voted in + "Criar award" | logged in |
| `/awards/novo` | Create award form (título, descrição, optional "Link (slug)" with preview `/awards/<slug>`; blank = automatic; API 400/409 error shown) | logged in |
| `/awards/:slug/gerenciar` | Award management (owner): structure CRUD, photo upload, open/close, voters panel, reveal per category, share-link copy box | owner/admin |
| `/awards/:slug/palco` | TV stage: reveal a Closed award's categories one envelope at a time, fullscreen-ready | owner/admin |
| `/awards/:slug` | Voting & results (voter): vote per category, edit while open, results with counts after reveal | logged in |
| `/admin` | Admin panel: users table with actions | global admin |

Shell header (hotel letterhead): "Meus Awards" link on the left (logged in), the brand "Group Awards" in the center (links to `/`), and on the right an avatar with the user's initials (aria-label "Conta de {nome}") that opens an account menu with the display name, "Administração" (global admin only) and "Sair". Logged out, only the brand shows. The stage page is a bare route (`data: { bare: true }`): the shell header is not rendered there, so nothing behind the stage can take keyboard focus. On phones every header control is a 44px tap target.

## Canonical pt-BR strings

| Key | String |
|-----|--------|
| app.title | Group Awards |
| auth.login | Entrar |
| auth.logout | Sair |
| auth.register | Criar conta |
| auth.email | E-mail |
| auth.password | Senha |
| auth.displayName | Nome de exibição |
| auth.loginTitle | Entrar |
| auth.registerTitle | Criar conta |
| auth.loginLine | A recepção funciona 24 horas. |
| auth.registerLine | Preencha a ficha. A gerência agradece. |
| shell.nav | Principal *(aria-label of the header nav)* |
| shell.account | Conta de {nome} *(aria-label of the avatar button)* |
| dashboard.title | Meus Awards |
| dashboard.createAward | Criar award |
| dashboard.votedTitle | Awards que você votou |
| dashboard.votedMeta | {voted} de {total} categorias votadas |
| award.newTitle | Novo award |
| award.deadpanDefault | Uma cerimônia muito séria para assuntos que não são. *(under the award title when it has no description)* |
| award.facts | {c} categorias · {n} indicados *(singular: "1 categoria", "1 indicado")* |
| award.title | Título |
| award.description | Descrição |
| award.shareLink | Link de votação |
| award.copy | Copiar |
| award.copied | Copiado! |
| award.openVoting | Abrir votação |
| award.closeVoting | Fechar votação |
| award.openConfirm | Abrir a votação trava a estrutura do award (categorias e indicados não poderão mais ser editados). Continuar? |
| award.closeConfirm | Fechar a votação impede novos votos e edições. Continuar? |
| status.draft | Rascunho |
| status.open | Votação aberta |
| status.closed | Votação encerrada |
| tile.voting | Votando agora |
| tile.voted | Votado |
| tile.pending | Falta votar |
| tile.revealed | Revelado |
| tile.sealed | Lacrado |
| tile.nav | Categorias *(aria-label of the category tile shelf)* |
| category.add | Adicionar categoria |
| category.name | Nome da categoria |
| category.deleteConfirm | Excluir esta categoria e todos os seus indicados? |
| nominee.add | Adicionar indicado |
| nominee.name | Nome do indicado |
| nominee.description | Descrição |
| nominee.photo | Foto (opcional) |
| nominee.upload | Enviar foto |
| voting.progress | Você votou em {voted} de {total} |
| voting.hint | Escolha um indicado. Dá para trocar até a votação fechar. |
| voting.stamp | Votado |
| voting.secret | Ninguém vê em quem você votou. Nem o anfitrião. |
| voting.voteSaved | Voto salvo! |
| voting.expandImage | Ver imagem em tela cheia |
| voting.closeImage | Fechar |
| voting.closed | Votação encerrada |
| voting.waitingReveal | Aguardando revelação dos resultados |
| voting.waitingStatus | aguardando revelação dos resultados *(status line under the title; screen readers hear the prefix "Votação encerrada — ")* |
| plaque.label | Aviso da gerência |
| plaque.voting | É proibido espiar os envelopes. Multa: um brigadeiro. |
| voting.unavailable | Este award não está disponível |
| results.reveal | Revelar |
| results.revealConfirm | Revelar é permanente: os resultados desta categoria ficarão visíveis para todos. Continuar? |
| results.winner | Vencedor(es) |
| results.votes | votos *(singular: "1 voto")* |
| results.noWinner | Sem votos nesta categoria |
| results.verdict | A Academia decidiu. Não cabe recurso. |
| results.tie | Empate |
| manage.stage | Abrir o palco |
| manage.stageHint | Revele na TV, um envelope por vez. |
| stage.open | Abrir o envelope |
| stage.again | Fechar e ver de novo |
| stage.next | Próximo envelope |
| stage.prev | Envelope anterior |
| stage.finish | Encerrar a cerimônia |
| stage.envelopeOf | Envelope {i} de {n} |
| stage.nominees | {n} indicados *(singular: "1 indicado")* |
| stage.captionBefore | Nem o anfitrião sabe o que tem aqui dentro. |
| stage.sealText | NÃO ABRA ANTES DA HORA · |
| stage.tie | Empate |
| stage.tieVotes | {v} votos cada *(singular: "1 voto cada")* |
| stage.votesOf | {v} de {total} votos *(singular total: "1 de 1 voto")* |
| stage.notClosed | Os envelopes só abrem depois que a votação fecha. |
| stage.exit | Sair do palco |
| stage.fullscreen | Tela cheia |
| stage.exitFullscreen | Sair da tela cheia |
| stage.announceWinner | Vencedor: {nome}, com {v} de {total} votos. *(live region)* |
| stage.announceTie | Empate: {a}, {b} e {c}, com {v} votos cada. *(live region)* |
| stage.announceNone | Sem votos nesta categoria. *(live region)* |
| stage.revealError | Não foi possível abrir o envelope. Tente de novo. *(error toast)* |
| stage.resultsError | Não foi possível carregar o resultado. Tente de novo. *(error toast when the reveal worked but its results did not load; the retry only reloads results)* |
| stage.rotateHint | Gire o celular para ver melhor. *(portrait phones only)* |
| voters.title | Quem votou |
| voters.nobody | Ninguém votou ainda |
| voters.count | {n} categorias *(singular: "1 categoria")* |
| admin.title | Administração |
| admin.users | Usuários |
| admin.joined | Cadastro *(users-table column: registration date, pt-BR format)* |
| admin.ban | Banir |
| admin.unban | Desbanir |
| admin.banError | Erro ao banir usuário. |
| admin.unbanError | Erro ao desbanir usuário. |
| admin.resetPassword | Resetar senha |
| admin.promote | Promover a admin |
| admin.demote | Remover admin |
| award.titleRequired | Informe o título. *(new-award form, checked before the request)* |
| common.save | Salvar |
| common.cancel | Cancelar |
| common.delete | Excluir |
| common.edit | Editar |
| common.loading | Carregando… |

### API error messages

The API answers errors in English (`{ "error": "Title is required." }`). The frontend never shows that text: `shared/api-error.ts` (`apiErrorMessage(err, fallback)`) maps each known message to pt-BR, passes through the messages the API already sends in pt-BR (the slug errors), and otherwise shows the caller's pt-BR fallback.

| API message | Shown as |
|-----|--------|
| Title is required. | Informe o título. |
| Category name is required. | Informe o nome da categoria. |
| Nominee name is required. / Nominee name cannot be empty. | Informe o nome do indicado. |
| The award structure is locked once voting opens. | Categorias e indicados ficam travados depois que a votação abre. |
| Only draft awards can be edited. | Só dá para editar um award em rascunho. |
| Only draft awards can be opened. | Só dá para abrir a votação de um award em rascunho. |
| At least 1 category with 2+ nominees each is required. | Para abrir a votação, o award precisa de pelo menos 1 categoria, e cada categoria precisa de 2 indicados ou mais. |
| Only open awards can be closed. | Só dá para fechar uma votação aberta. |
| Categories can only be revealed after voting closes. | Os envelopes só abrem depois que a votação fecha. |
| Category already revealed. | Esta categoria já foi revelada. |
| Voting is only allowed while the award is open. | Votação encerrada. |
| No file uploaded. | Escolha uma foto para enviar. |
| Only jpg, png, webp and heic images are allowed. | A foto precisa ser jpg, png, webp ou heic. |
| Image dimensions are too large. | A foto tem resolução alta demais (máx 50 megapixels). |
| The file is not a valid image. | Não foi possível ler esta foto. Tente outra imagem. |
| Image must be between 1 byte and 2 MB. | A foto pode ter no máximo 2 MB. |
| You cannot ban yourself. | Não é possível banir a própria conta. |
| Password must be at least 6 characters. | A senha precisa ter pelo menos 6 caracteres. |
| You cannot remove your own admin flag. | Não é possível remover o próprio acesso de admin. |
| Invalid registration data. | Confira os dados. A senha precisa ter pelo menos 6 caracteres. |
| Email already registered. | Este e-mail já está cadastrado. |
| Invalid credentials. | Credenciais inválidas. |
| This account is banned. | Esta conta está banida. |

## UX rules

- Voting view shows one card per category; radio-select among nominees; current vote pre-selected from `my-votes`. Voting commits immediately on selection: the UI updates optimistically and a per-category PUT upsert (`PUT /api/categories/{categoryId}/vote`) fires right away — there is no save button. Confirmation = "Voto salvo!" toast fixed to the top-right of the viewport (overlays the page, so the layout never shifts; `role="status"` live region stays mounted; shown 2s, a new commit restarts the timer) plus the persistent "Voto registrado" tag per category. Rapid re-selections converge (latest click wins, one in-flight PUT per category). On failure the selection reverts to the last confirmed vote and the "Votação encerrada." / "Não foi possível salvar o voto." error banner (`role="alert"`) is shown. Nominee photos (voting and results views) carry a small "Ver imagem em tela cheia" button on their top-right corner; it opens the photo in a fullscreen viewer and never casts a vote. Nominees without a photo get no button.
- Award page header: the award title, the facts line ("{c} categorias · {n} indicados") and the description, or "Uma cerimônia muito séria para assuntos que não são." when there is none; then the status ticket and, while Open and signed in, "Você votou em {voted} de {total}". A shelf of category tiles ("Categorias") links to each ballot; tile states are "Votado" / "Votando agora" (the ballot in view) / "Falta votar" while Open and "Revelado" / "Lacrado" once Closed. The voted nominee carries a "Votado" stamp. While Open the page shows "Ninguém vê em quem você votou. Nem o anfitrião."; it always ends with the "Aviso da gerência" plaque.
- After close, before reveal: the status line reads "aguardando revelação dos resultados" (announced as "Votação encerrada — aguardando revelação dos resultados") and each sealed category shows "Aguardando revelação dos resultados".
- Revealed categories show per-nominee counts (bar layout), winner highlight; ties show multiple winners; zero votes shows "Sem votos nesta categoria". Counts agree in number ("1 voto", "2 votos"). Each revealed category ends with "A Academia decidiu. Não cabe recurso."
- Opening an unknown slug, or a Draft award while signed out, shows a single generic message: "Este award não está disponível" (API returns 404 for both), plus sign-in links when signed out.
- A signed-in user opening a Draft award's link sees the structure editor (categories and nominees). Only the owner/admin sees status actions (open, close, reveal) and the voters panel.
- Destructive actions (open, close, reveal, delete category/award) require a confirmation dialog.
- Revealing a category plays a one-shot confetti burst: from the category card on the manage page, from the medal on the stage (skipped under reduced motion).
- Manage page, Closed award, owner/admin: a stage card with "Abrir o palco" (links to `/awards/:slug/palco`) and "Revele na TV, um envelope por vez."; per-category "Revelar" stays available below it.
- Manage page, every status, owner/admin (same condition as the status buttons): a switch "Award oculto" (`role="switch"`) with a hint: hidden "Só você e administradores conseguem abrir o link.", public "Qualquer pessoa com o link pode abrir." Toggling calls `PUT /api/awards/{id}/visibility`, updates optimistically, shows a floating toast ("Award oculto" / "Award visível de novo"), and reverts with an error toast on failure.
- A hidden award shows an "Oculto" ticket next to the status ticket on the manage page and on the "Meus awards" tiles. Non-managers get 404 from the API and see "Este award não está disponível".
- Transient feedback floats in a fixed toast that never shifts the layout ("Voto salvo!", admin action errors, the stage reveal error).

### Stage (`/awards/:slug/palco`)

- Access: signed in (auth guard) and owner or global admin; anyone else, or an unknown slug, is redirected to `/awards/:slug` (replacing the history entry). The page covers the whole viewport and the app shell.
- Not Closed (Draft or Open): shows the award title and "Os envelopes só abrem depois que a votação fecha."; no envelope, no controls.
- Closed: one envelope per category in display order, starting with the first. It shows the category name, "{n} indicados", "Envelope {i} de {n}", the award title, and the caption "Nem o anfitrião sabe o que tem aqui dentro." on a sealed envelope ("NÃO ABRA ANTES DA HORA").
- Opening an unrevealed envelope ("Abrir o envelope") asks the reveal confirmation (`results.revealConfirm`) only while no category of the award has been revealed yet; later reveals go straight through. Cancelling changes nothing. On confirm (or at once, when no confirm is asked) the category is revealed (`POST` reveal, then its results) and the envelope opens: the card shows the winner with "{v} de {total} votos"; on a tie "Empate" with every winner and "{v} votos cada" (one name per line up to four winners; from five, the names run on separated by " · "); with zero votes "Sem votos nesta categoria" and no medal. When every winner has a photo and there are at most 4 winners, the card shows the photos: one winner gets a portrait with the medal pinned to its bottom-right corner and the name beside it; a tie gets a row of portraits, each with its own medal and name. Otherwise the card stays text-only. The caption becomes "A Academia decidiu. Não cabe recurso."
- Moving to an envelope that was already revealed shows it open at once. "Fechar e ver de novo" reseals it; opening it again replays the reveal without a confirmation.
- Once open, the main button reads "Próximo envelope", or "Encerrar a cerimônia" on the last one (goes to `/awards/:slug`). "Envelope anterior" / "Próximo envelope" arrows move between envelopes and are disabled (`aria-disabled`) at the ends. While a confirmation, a reveal request or the opening animation runs, the main button is busy and navigation is blocked.
- Keys: ← / → move between envelopes; Space / Enter press the main button when focus is not on a control. Keys are ignored while a confirmation dialog is open or with Alt/Ctrl/Meta.
- "Tela cheia" / "Sair da tela cheia" toggles browser fullscreen (shown only when the browser allows it); leaving the page exits fullscreen. "Sair do palco" goes to `/awards/:slug/gerenciar`. After 2.5 s without pointer activity the cursor and these buttons hide (they return on mouse move, pointer down or focus).
- Small screens: below 62% scale the controls move under the stage with 44px targets.
- A screen-reader live region announces the result ("Vencedor: …", "Empate: …", "Sem votos nesta categoria."). If the reveal or the results request fails, the toast "Não foi possível abrir o envelope. Tente de novo." shows for 4 s and the envelope stays sealed.
- Reduced motion: the envelope opens without animation and without confetti.
