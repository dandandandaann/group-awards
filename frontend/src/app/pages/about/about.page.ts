import { Component, HostListener, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-about',
  template: `
    <article class="envelope-card about" aria-labelledby="about-title">
      <button type="button" class="back" aria-label="Voltar ao início" (click)="goHome()">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
          <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <p class="label">Política de privacidade</p>
      <h1 id="about-title">Group Awards</h1>
      <p class="deadpan about-line">
        Cerimônia de premiação para o seu grupo. 
        <br/>
        Traje de gala opcional. Tapete vermelho não incluso.
      </p>

      <section aria-labelledby="sobre">
        <h2 id="sobre">Sobre o Group Awards</h2>
        <p>
          O Group Awards deixa um grupo de amigos criar uma premiação: o organizador define categorias e indicados,
          todos votam em segredo e o resultado é revelado numa cerimônia.
        </p>
      </section>

      <section aria-labelledby="dados">
        <h2 id="dados">Quais dados guardamos</h2>
        <ul>
          <li>Conta: e-mail, nome de exibição, senha (guardada somente como hash, nunca em texto), marcações internas de administrador e de banimento, e a data de criação.</li>
          <li>Premiações: títulos, categorias e indicados, com nome e, se você quiser, uma foto.</li>
          <li>Votos: quem votou em qual categoria e em quem.</li>
        </ul>
        <p>
          Ao receber uma foto, removemos os dados de localização (GPS) e outros metadados, e reduzimos o tamanho da imagem.
        </p>
      </section>

      <section aria-labelledby="uso">
        <h2 id="uso">Para que usamos</h2>
        <p>
          Só para fazer o site funcionar: entrar na sua conta, montar premiações, registrar votos e revelar resultados.
          Não mostramos anúncios e não vendemos nem repassamos seus dados.
        </p>
      </section>

      <section aria-labelledby="cookies">
        <h2 id="cookies">Cookies e armazenamento local</h2>
        <p>
          O Group Awards, por si só, não define cookies. Ao entrar, guardamos um token de sessão no armazenamento local do seu
          navegador. Ele é necessário para o site funcionar e some quando você sai da conta.
        </p>
        <p>
          O tutorial em vídeo "Como usar" é hospedado no Vimeo. O vídeo só é carregado se você clicar no botão
          "Como usar". Nesse momento, seu navegador se conecta ao Vimeo (player.vimeo.com), que recebe seu endereço IP
          e dados técnicos do navegador e pode definir cookies próprios, conforme a política de privacidade do Vimeo.
        </p>
      </section>

      <section aria-labelledby="quem-ve">
        <h2 id="quem-ve">Quem vê o quê</h2>
        <ul>
          <li>As premiações não são listadas em nenhum diretório: só acessa quem tem o link.</li>
          <li>O organizador vê quem votou, nunca em quem a pessoa votou.</li>
          <li>As fotos dos indicados podem ser abertas por qualquer pessoa que tenha o link do arquivo.</li>
          <li>O site não envia e-mails.</li>
        </ul>
      </section>

      <section aria-labelledby="direitos">
        <h2 id="direitos">Seus direitos</h2>
        <p>
          Pela LGPD, você pode pedir acesso, correção e exclusão dos seus dados, incluindo a exclusão da sua conta.
          Escreva para o e-mail de contato abaixo. Confirmamos o recebimento em até 3 dias úteis e atendemos o quanto
          antes, em no máximo 15 dias.
        </p>
      </section>

      <section aria-labelledby="fotos">
        <h2 id="fotos">Remoção de fotos</h2>
        <p>
          Quem aparece na foto de um indicado, tendo conta ou não, pode pedir a remoção dela. Envie ao e-mail de contato
          o link da premiação e diga qual foto é.
        </p>
      </section>

      <section aria-labelledby="contato">
        <h2 id="contato">Contato</h2>
        @if (contactEmail(); as email) {
          <p><a [href]="'mailto:' + email">{{ email }}</a></p>
        } @else if (failed()) {
          <p>Não conseguimos carregar o e-mail de contato agora. Tente novamente mais tarde.</p>
        }
      </section>

      <section class="maker" aria-labelledby="quem-fez">
        <p class="label">Criado por</p>
        <h2 id="quem-fez">Estufa Dev</h2>
        <p>
          O Group Awards é mais um projeto da Estufa Dev, feito pelo Daniel. Criamos produtos digitais, sites
          pessoais e sistemas empresariais. Tem uma ideia? A gente ajuda a tirar do papel.
        </p>
        <p class="maker-cta">
          <a class="btn btn-primary" href="https://estufa.dev/" target="_blank" rel="noopener">Conhecer a Estufa Dev</a>
        </p>
      </section>

      <p class="updated label">Última atualização: 1 de dezembro de 2026</p>
    </article>
  `,
  styles: `
    .about { text-align: left; max-width: 100%; }
    .back { position: absolute; top: 1.4rem; left: 1.4rem; z-index: 2; display: grid; place-items: center;
      width: 2.25rem; height: 2.25rem; padding: 0; background: transparent; color: var(--ga-accent);
      border: 0; border-radius: 50%; cursor: pointer; }
    .back:hover { background: rgba(142, 38, 34, 0.08); }
    .back:focus-visible { outline: 2px solid var(--ga-accent); outline-offset: 2px; }
    .about .label, .about .updated { display: block; max-width: none; margin-inline: auto; text-align: center; }
    .about > * { position: relative; z-index: 1; }
    .about h1, .about .label, .about-line { text-align: center; }
    .about-line { margin: 0 auto var(--space-6); color: var(--ga-ink-soft); }
    .about section { margin-top: var(--space-6); }
    .about h2 { font-size: 1.25rem; margin: 0 0 var(--space-2); }
    .about p, .about li { line-height: 1.55; }
    /* the global p cap (70ch) is narrower than this card, so paragraphs broke early; fill the card like the lists */
    .about section p { max-width: none; }
    .about ul { padding-left: 1.25rem; margin: 0 0 var(--space-3); }
    .about a { overflow-wrap: anywhere; }
    .updated { margin-top: var(--space-8); text-align: center; }
    .about .maker { margin-top: var(--space-7); padding: var(--space-5) var(--space-5) var(--space-4);
      text-align: center; background: var(--ga-gold-tint); color: var(--ga-ink);
      border-top: 3px double var(--ga-gold); border-bottom: 3px double var(--ga-gold); }
    .about .maker .label { margin-bottom: var(--space-1); color: var(--ga-gold-ink); }
    .about .maker h2 { font-size: 1.75rem; color: var(--ga-accent); }
    .about .maker p { max-width: 48ch; margin-inline: auto; }
    .maker-cta { margin: var(--space-4) 0 0; }
    .maker-cta .btn { width: auto; max-width: 100%; box-sizing: border-box; text-decoration: none; }
    .about .maker-cta a { overflow-wrap: normal; }
  `,
})
export class AboutPage {
  private router = inject(Router);
  readonly contactEmail = signal('');
  readonly failed = signal(false);

  constructor() {
    inject(Title).setTitle('Política de privacidade · Group Awards');
    inject(ApiService).getSiteInfo().subscribe({
      next: (info) => (info.contactEmail ? this.contactEmail.set(info.contactEmail) : this.failed.set(true)),
      error: () => this.failed.set(true),
    });
  }

  goHome(): void {
    this.router.navigateByUrl('/');
  }

  /** Modal behaviour: a click on the page area outside the card, or Escape, closes it. */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as Element | null;
    if (target?.closest('main') && !target.closest('.about')) this.goHome();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.goHome();
  }
}
