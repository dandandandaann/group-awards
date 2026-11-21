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
| `/awards/:slug` | Voting & results (voter): vote per category, edit while open, results with counts after reveal | logged in |
| `/admin` | Admin panel: users table with actions | global admin |

Shell header: app name "Group Awards" + "Sair" (logout) when logged in.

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
| dashboard.title | Meus Awards |
| dashboard.createAward | Criar award |
| dashboard.votedTitle | Awards que você votou |
| dashboard.votedMeta | {voted} de {total} categorias votadas |
| award.newTitle | Novo award |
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
| category.add | Adicionar categoria |
| category.name | Nome da categoria |
| category.deleteConfirm | Excluir esta categoria e todos os seus indicados? |
| nominee.add | Adicionar indicado |
| nominee.name | Nome do indicado |
| nominee.description | Descrição |
| nominee.photo | Foto (opcional) |
| nominee.upload | Enviar foto |
| voting.voteSaved | Voto salvo! |
| voting.expandImage | Ver imagem em tela cheia |
| voting.closeImage | Fechar |
| voting.closed | Votação encerrada |
| voting.waitingReveal | Aguardando revelação dos resultados |
| voting.unavailable | Este award não está disponível |
| results.reveal | Revelar |
| results.revealConfirm | Revelar é permanente: os resultados desta categoria ficarão visíveis para todos. Continuar? |
| results.winner | Vencedor(es) |
| results.votes | votos |
| results.noWinner | Sem votos nesta categoria |
| voters.title | Quem votou |
| voters.nobody | Ninguém votou ainda |
| admin.title | Administração |
| admin.users | Usuários |
| admin.ban | Banir |
| admin.unban | Desbanir |
| admin.resetPassword | Resetar senha |
| admin.promote | Promover a admin |
| admin.demote | Remover admin |
| common.save | Salvar |
| common.cancel | Cancelar |
| common.delete | Excluir |
| common.edit | Editar |
| common.loading | Carregando… |

## UX rules

- Voting view shows one card per category; radio-select among nominees; current vote pre-selected from `my-votes`. Voting commits immediately on selection: the UI updates optimistically and a per-category PUT upsert (`PUT /api/categories/{categoryId}/vote`) fires right away — there is no save button. Confirmation = "Voto salvo!" toast fixed to the top-right of the viewport (overlays the page, so the layout never shifts; `role="status"` live region stays mounted; shown 2s, a new commit restarts the timer) plus the persistent "Voto registrado" tag per category. Rapid re-selections converge (latest click wins, one in-flight PUT per category). On failure the selection reverts to the last confirmed vote and the "Votação encerrada." / "Não foi possível salvar o voto." error banner (`role="alert"`) is shown. Nominee photos (voting and results views) carry a small "Ver imagem em tela cheia" button on their top-right corner; it opens the photo in a fullscreen viewer and never casts a vote. Nominees without a photo get no button.
- After close, before reveal: "Votação encerrada — aguardando revelação dos resultados".
- Revealed categories show per-nominee counts (bar layout), winner highlight; ties show multiple winners; zero votes shows "Sem votos nesta categoria".
- Opening an unknown slug, or a Draft award while signed out, shows a single generic message: "Este award não está disponível" (API returns 404 for both), plus sign-in links when signed out.
- A signed-in user opening a Draft award's link sees the structure editor (categories and nominees). Only the owner/admin sees status actions (open, close, reveal) and the voters panel.
- Destructive actions (open, close, reveal, delete category/award) require a confirmation dialog.
- Revealing a category plays a one-shot confetti burst around the category card (skipped under reduced motion).
