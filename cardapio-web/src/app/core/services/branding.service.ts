import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { StoreInfo } from '../../features/store-info/types/store';

const FALLBACK_TITLE = 'Cardápio online';

/** Aplica o nome e o logo da loja na aba do navegador (título e favicon). */
@Injectable({ providedIn: 'root' })
export class BrandingService {
  private readonly title = inject(Title);
  private readonly document = inject(DOCUMENT);

  /** Título e favicon do index.html, usados quando a loja não informa os seus. */
  private readonly defaultTitle = this.title.getTitle().trim() || FALLBACK_TITLE;
  private readonly defaultIcon = this.readIcon();

  apply(store: Partial<Pick<StoreInfo, 'name' | 'logoUrl'>>) {
    this.title.setTitle(store.name?.trim() || this.defaultTitle);

    if (store.logoUrl) {
      this.setIcon(store.logoUrl);
    } else {
      this.resetIcon();
    }
  }

  /** Volta ao título e ao favicon padrão. */
  reset() {
    this.title.setTitle(this.defaultTitle);
    this.resetIcon();
  }

  private readIcon() {
    const link = this.document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
    return link ? { href: link.getAttribute('href'), type: link.getAttribute('type') } : null;
  }

  private setIcon(href: string, type: string | null = null) {
    let link = this.document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'icon';
      this.document.head.appendChild(link);
    }

    if (type) link.setAttribute('type', type);
    else link.removeAttribute('type');
    link.setAttribute('href', href);
  }

  private resetIcon() {
    if (this.defaultIcon?.href) this.setIcon(this.defaultIcon.href, this.defaultIcon.type);
  }
}
