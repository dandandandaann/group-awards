import { Component, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-about',
  template: `
    <article class="envelope-card about" aria-labelledby="about-title">
      <p class="label">Sobre e privacidade</p>
      <h1 id="about-title">Group Awards</h1>
      <p class="deadpan about-line">Cerimônia de premiação para o seu grupo. Sem tapete vermelho, com muita pompa.</p>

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
          <li>Premiações: títulos, categorias e indicados, com nome e, se você quiser, uma foto (jpg, png ou webp, até 2 MB).</li>
          <li>Votos: quem votou em qual categoria e em quem.</li>
        </ul>
        <p>
          As fotos ficam guardadas exatamente como foram enviadas, sem remoção de metadados. Antes de enviar uma foto,
          remova dela os dados de localização (GPS), se houver.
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
          O Group Awards não define cookies. Ao entrar, guardamos um token de sessão no armazenamento local (localStorage) do seu
          navegador. Ele é necessário para o site funcionar e some quando você sai da conta.
        </p>
      </section>

      <section aria-labelledby="analise">
        <h2 id="analise">Análise de acesso</h2>
        <p>
          Medimos visitas com o Umami, hospedado por nós em umami.estufa.dev, sem cookies. Ele conta páginas vistas e
          o desempenho do carregamento, em números agregados. Não há rastreamento entre sites. O tráfego do site passa
          pela Cloudflare, que atua como proxy e CDN.
        </p>
      </section>

      <section aria-labelledby="quem-ve">
        <h2 id="quem-ve">Quem vê o quê</h2>
        <ul>
          <li>As premiações não são listadas em nenhum diretório: só acessa quem tem o link, e as páginas pedem aos buscadores que não as indexem.</li>
          <li>O organizador vê quem votou, nunca em quem a pessoa votou.</li>
          <li>Resultados revelados são permanentes.</li>
          <li>As fotos dos indicados podem ser abertas por qualquer pessoa que tenha o link do arquivo.</li>
          <li>O site não envia e-mails.</li>
        </ul>
      </section>

      <section aria-labelledby="direitos">
        <h2 id="direitos">Seus direitos</h2>
        <p>
          Pela LGPD, você pode pedir acesso, correção e exclusão dos seus dados, incluindo a exclusão da sua conta.
          Escreva para o e-mail de contato abaixo. Confirmamos o recebimento em até 3 dias úteis e atendemos o quanto
          antes, em no máximo 15 dias. Se não for possível atender, ou se precisarmos de mais tempo, explicamos o
          motivo. O atendimento é gratuito.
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

      <p class="updated label">Última atualização: 1 de dezembro de 2026</p>
    </article>
  `,
  styles: `
    .about { text-align: left; }
    .about > * { position: relative; z-index: 1; }
    .about h1, .about .label, .about-line { text-align: center; }
    .about-line { margin: 0 auto var(--space-6); color: var(--ga-ink-soft); }
    .about section { margin-top: var(--space-6); }
    .about h2 { font-size: 1.25rem; margin: 0 0 var(--space-2); }
    .about p, .about li { line-height: 1.55; }
    .about ul { padding-left: 1.25rem; margin: 0 0 var(--space-3); }
    .about a { overflow-wrap: anywhere; }
    .updated { margin-top: var(--space-8); text-align: center; }
  `,
})
export class AboutPage {
  readonly contactEmail = signal('');
  readonly failed = signal(false);

  constructor() {
    inject(Title).setTitle('Sobre e privacidade · Group Awards');
    inject(ApiService).getSiteInfo().subscribe({
      next: (info) => (info.contactEmail ? this.contactEmail.set(info.contactEmail) : this.failed.set(true)),
      error: () => this.failed.set(true),
    });
  }
}
