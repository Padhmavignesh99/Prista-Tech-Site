import { PageContentDocument } from '../core/page-content.models';
import { PageContentDocumentComponent } from './page-content-document.component';
import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CmsBlock, CmsBlockRegion } from '../core/models';
import { appConfigValues } from '../core/config';

@Component({
  selector: 'app-cms-block-renderer',
  imports: [RouterLink, PageContentDocumentComponent],
  templateUrl: './cms-block-renderer.component.html',
  styleUrl: './cms-block-renderer.component.css'
})
export class CmsBlockRendererComponent {
  @Input({ required: true }) blocks: CmsBlock[] = [];
  @Input() region: CmsBlockRegion = 'main';

  pageContent(block: CmsBlock): PageContentDocument { return block.content as unknown as PageContentDocument; }
  visibleBlocks(): CmsBlock[] { return this.blocks.filter((x) => x.region === this.region).sort((a, b) => a.sortOrder - b.sortOrder); }
  cards(block: CmsBlock): any[] { return Array.isArray(block.content['cards']) ? block.content['cards'] : []; }
  items(block: CmsBlock): any[] { return Array.isArray(block.content['items']) ? block.content['items'] : []; }
  imageUrl(block: CmsBlock): string {
    const direct = String(block.content['imageUrl'] ?? '');
    const mediaId = Number(block.content['mediaId'] ?? 0);
    return direct || (mediaId ? `${appConfigValues.apiBaseUrl}/cms/media/${mediaId}` : '');
  }
}
