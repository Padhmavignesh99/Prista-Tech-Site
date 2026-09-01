import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ApiService } from '../core/api.service';
import { SiteContentAdminData, SiteContentEntry, SiteContentSectionKey, SiteContentTrack, SiteMenuGroup, SiteMenuSection, SiteMenuTopic } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-admin-site-content-page',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="admin-content-shell">
      <header><div><a routerLink="/admin">← Admin dashboard</a><h1>Site Content</h1><p>Manage the Solutions, Support, and Technologies menus and their Hardware/Software pages.</p></div><button type="button" class="refresh" (click)="load()">Refresh</button></header>
      @if (loading()) { <div class="state">Loading site content…</div> }
      @else if (error()) { <div class="state error">{{ error() }} <button type="button" (click)="load()">Try again</button></div> }
      @else {
        <nav class="section-tabs" aria-label="Site content sections">
          @for (section of data().sections; track section.sectionKey) { <button type="button" [class.active]="selectedSectionKey() === section.sectionKey" (click)="selectSection(section.sectionKey)">{{ section.displayName }}</button> }
        </nav>
        @if (selectedSection(); as section) {
          <div class="workspace">
            <aside class="tree-panel">
              <div class="tree-head"><div><span>Navigation</span><strong>{{ section.displayName }}</strong></div><button type="button" (click)="startNewGroup()">+ Group</button></div>
              <button type="button" class="landing-link" [class.active]="selectedTopicId() === null" (click)="selectLanding()"><span class="material-symbols-outlined">home</span>Landing page</button>
              @for (group of section.groups; track group.siteMenuGroupId) {
                <div class="tree-group">
                  <div class="group-row"><button type="button" (click)="editGroup(group)"><strong>{{ group.title }}</strong><small>{{ group.isActive ? 'Active' : 'Hidden' }} · order {{ group.sortOrder }}</small></button><button type="button" class="mini" title="Add topic" (click)="startNewTopic(group)">+</button></div>
                  @for (topic of group.topics; track topic.siteMenuTopicId) { <div class="topic-row"><button type="button" class="topic-link" [class.active]="selectedTopicId() === topic.siteMenuTopicId" (click)="selectTopic(topic)"><span>{{ topic.title }}</span><small>{{ topic.isActive ? topic.slug : 'Hidden' }}</small></button><button type="button" class="mini" title="Edit topic" (click)="editTopic(topic)">✎</button></div> }
                </div>
              }
            </aside>

            <main class="editor-panel">
              <details class="settings" open><summary>Section and spotlight settings</summary>
                <div class="form-grid">
                  <label>Display name<input [(ngModel)]="sectionForm.displayName" /></label><label>Order<input type="number" [(ngModel)]="sectionForm.sortOrder" /></label>
                  <label>Spotlight eyebrow<input [(ngModel)]="sectionForm.spotlightEyebrow" /></label><label>Spotlight CTA<input [(ngModel)]="sectionForm.spotlightCtaLabel" /></label>
                  <label class="wide">Spotlight title<input [(ngModel)]="sectionForm.spotlightTitle" /></label><label class="wide">Spotlight summary<textarea rows="2" [(ngModel)]="sectionForm.spotlightSummary"></textarea></label>
                  <label>Spotlight topic slug<input [(ngModel)]="sectionForm.spotlightTopicSlug" placeholder="Optional" /></label><label class="check"><input type="checkbox" [(ngModel)]="sectionForm.isActive" /> Section active</label>
                </div><div class="actions"><button type="button" class="primary" [disabled]="saving()" (click)="saveSection()">Save section</button></div>
              </details>

              @if (groupEditorOpen()) {
                <section class="modal-card"><div class="modal-title"><h2>{{ groupForm.id ? 'Edit group' : 'New group' }}</h2><button type="button" (click)="groupEditorOpen.set(false)">×</button></div><div class="form-grid">
                  <label class="wide">Group title<input [(ngModel)]="groupForm.title" /></label><label>Order<input type="number" [(ngModel)]="groupForm.sortOrder" /></label><label class="check"><input type="checkbox" [(ngModel)]="groupForm.showTitle" /> Show heading</label><label class="check"><input type="checkbox" [(ngModel)]="groupForm.isActive" /> Active</label>
                </div><div class="actions"><button type="button" class="primary" [disabled]="saving()" (click)="saveGroup()">Save group</button>@if(groupForm.id){<button type="button" class="danger" (click)="deleteGroup()">Delete group</button>}</div></section>
              }

              @if (topicEditorOpen()) {
                <section class="modal-card"><div class="modal-title"><h2>{{ topicForm.id ? 'Edit topic' : 'New topic' }}</h2><button type="button" (click)="topicEditorOpen.set(false)">×</button></div><div class="form-grid">
                  <label>Group<select [(ngModel)]="topicForm.groupId">@for(group of section.groups;track group.siteMenuGroupId){<option [ngValue]="group.siteMenuGroupId">{{ group.title }}</option>}</select></label><label>Order<input type="number" [(ngModel)]="topicForm.sortOrder" /></label>
                  <label>Topic title<input [(ngModel)]="topicForm.title" /></label><label>URL slug<input [(ngModel)]="topicForm.slug" placeholder="Generated from title if blank" /></label>
                  <label class="wide">Menu description<textarea rows="2" [(ngModel)]="topicForm.menuSummary"></textarea></label><label class="check"><input type="checkbox" [(ngModel)]="topicForm.isActive" /> Active</label>
                </div><div class="actions"><button type="button" class="primary" [disabled]="saving()" (click)="saveTopic()">Save topic</button>@if(topicForm.id){<button type="button" class="danger" (click)="deleteTopic()">Delete topic and content</button>}</div></section>
              }

              <section class="content-editor">
                <div class="content-editor-head"><div><span>Page content</span><h2>{{ selectedTopic()?.title || section.displayName + ' landing page' }}</h2></div><div class="track-tabs"><button type="button" [class.active]="selectedTrack() === 'hardware'" (click)="selectTrack('hardware')">Hardware (IoT)</button><button type="button" [class.active]="selectedTrack() === 'software'" (click)="selectTrack('software')">Software App</button></div></div>
                <div class="form-grid content-form">
                  <label>Eyebrow<input [(ngModel)]="contentForm.eyebrow" /></label><label class="check"><input type="checkbox" [(ngModel)]="contentForm.isPublished" /> Published</label>
                  <label class="wide">Hero title<input [(ngModel)]="contentForm.heroTitle" /></label><label class="wide">Summary<textarea rows="4" [(ngModel)]="contentForm.summary"></textarea></label>
                  <label class="wide image-field">Hero image<input type="file" accept="image/*" (change)="chooseImage($event)" />@if(contentForm.heroImageBase64 || currentEntry()?.heroImageBase64){<span>Image selected. Choose another file to replace it.</span>}<button type="button" (click)="removeImage()">Remove image</button></label>
                  <label>Highlights <small>One per line</small><textarea rows="7" [(ngModel)]="contentForm.highlightsText"></textarea></label><label>Use cases <small>One per line</small><textarea rows="7" [(ngModel)]="contentForm.useCasesText"></textarea></label>
                  <label class="wide">Resources <small>One per line</small><textarea rows="5" [(ngModel)]="contentForm.resourcesText"></textarea></label><label>CTA label<input [(ngModel)]="contentForm.ctaLabel" /></label><label>CTA URL<input [(ngModel)]="contentForm.ctaUrl" placeholder="/contact" /></label>
                </div><div class="actions"><button type="button" class="primary" [disabled]="saving()" (click)="saveContent()">{{ saving() ? 'Saving…' : 'Save ' + (selectedTrack() === 'hardware' ? 'Hardware' : 'Software') + ' content' }}</button></div>
              </section>
            </main>
          </div>
        }
      }
    </section>
  `,
  styles: `
    :host{display:block;background:#f3f5f7;min-height:100vh;color:#183247;font-family:'Manrope','Segoe UI',sans-serif}.admin-content-shell{padding:26px clamp(14px,3vw,42px) 60px;max-width:1600px;margin:auto}header{display:flex;justify-content:space-between;gap:20px;align-items:flex-start;margin-bottom:22px}header a{color:#d9251c;text-decoration:none;font-weight:800}h1{margin:6px 0 4px;font-size:2rem}header p{margin:0;color:#657784}.refresh,.tree-head button,.mini{border:1px solid #cad5dc;background:#fff;border-radius:9px;padding:9px 13px;font-weight:800;cursor:pointer}.section-tabs{display:flex;gap:8px;margin-bottom:18px}.section-tabs button,.track-tabs button{border:1px solid #ccd7dd;background:#fff;border-radius:999px;padding:10px 17px;font-weight:850;cursor:pointer}.section-tabs button.active,.track-tabs button.active{background:#153f58;color:#fff;border-color:#153f58}.workspace{display:grid;grid-template-columns:310px minmax(0,1fr);gap:18px}.tree-panel,.editor-panel>section,.settings{background:#fff;border:1px solid #d9e1e6;border-radius:14px;box-shadow:0 8px 24px rgba(20,51,71,.06)}.tree-panel{padding:14px;height:fit-content}.tree-head{display:flex;justify-content:space-between;align-items:center;padding:4px 3px 12px}.tree-head div{display:grid}.tree-head span,.content-editor-head>div>span{font-size:.7rem;text-transform:uppercase;letter-spacing:.12em;color:#758591}.landing-link,.topic-link{width:100%;border:0;background:transparent;border-radius:9px;padding:10px;text-align:left;display:flex;align-items:center;gap:9px;cursor:pointer}.landing-link.active,.topic-link.active{background:#e9f2f6;color:#0c526d}.tree-group{border-top:1px solid #e5ebee;padding-top:10px;margin-top:8px}.group-row,.topic-row{display:flex;align-items:center}.group-row>button:first-child{flex:1;border:0;background:none;text-align:left;padding:8px;display:grid;cursor:pointer}.group-row small,.topic-link small{color:#84929a}.topic-link{justify-content:space-between;padding-left:18px;min-width:0}.topic-link span{overflow:hidden;text-overflow:ellipsis}.topic-row .mini{padding:6px 8px}.editor-panel{display:grid;gap:16px}.settings{padding:0 20px 18px}.settings summary{padding:17px 0;font-weight:900;cursor:pointer}.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.form-grid label{display:grid;gap:6px;font-weight:750;font-size:.88rem}.form-grid label small{color:#788993;font-weight:600}.form-grid .wide{grid-column:1/-1}.form-grid input:not([type=checkbox]):not([type=file]),.form-grid textarea,.form-grid select{width:100%;box-sizing:border-box;border:1px solid #cbd7dd;border-radius:8px;padding:10px 11px;font:inherit;background:#fff}.form-grid textarea{resize:vertical}.check{display:flex!important;grid-auto-flow:column;justify-content:start;align-items:center;align-self:end;padding:10px 0}.check input{width:18px;height:18px}.actions{display:flex;gap:9px;margin-top:16px}.actions button{border:0;border-radius:9px;padding:10px 16px;font-weight:850;cursor:pointer}.primary{background:#e62920;color:#fff}.danger{background:#fff0ef;color:#b91c1c}.actions button:disabled{opacity:.5}.modal-card,.content-editor{padding:20px}.modal-title,.content-editor-head{display:flex;justify-content:space-between;gap:16px;align-items:center;margin-bottom:17px}.modal-title h2,.content-editor-head h2{margin:3px 0}.modal-title>button{border:0;background:none;font-size:1.8rem;cursor:pointer}.content-form{border-top:1px solid #e2e8eb;padding-top:18px}.image-field{grid-template-columns:1fr auto;align-items:center}.image-field>span{color:#477080}.image-field>button{border:0;background:#fff0ef;color:#b91c1c;padding:8px;border-radius:7px;cursor:pointer}.state{min-height:50vh;display:grid;place-content:center;text-align:center;color:#657784}.state button{margin-top:10px}.error{color:#a11}@media(max-width:950px){.workspace{grid-template-columns:1fr}.tree-panel{max-height:420px;overflow:auto}}@media(max-width:620px){header,.content-editor-head{align-items:flex-start;flex-direction:column}.section-tabs,.track-tabs{width:100%;overflow:auto}.form-grid{grid-template-columns:1fr}.form-grid .wide{grid-column:auto}.admin-content-shell{padding:15px 10px 50px}}
  `
})
export class AdminSiteContentPageComponent implements OnInit {
  private readonly api = inject(ApiService); private readonly toast = inject(ToastService);
  readonly data = signal<SiteContentAdminData>({ sections: [], entries: [] }); readonly loading = signal(true); readonly saving = signal(false); readonly error = signal('');
  readonly selectedSectionKey = signal<SiteContentSectionKey>('solutions'); readonly selectedTopicId = signal<number | null>(null); readonly selectedTrack = signal<SiteContentTrack>('hardware');
  readonly groupEditorOpen = signal(false); readonly topicEditorOpen = signal(false);
  readonly selectedSection = computed(() => this.data().sections.find(x => x.sectionKey === this.selectedSectionKey()) ?? null);
  readonly selectedTopic = computed(() => this.selectedSection()?.groups.flatMap(x => x.topics).find(x => x.siteMenuTopicId === this.selectedTopicId()) ?? null);
  readonly currentEntry = computed(() => this.data().entries.find(x => x.sectionKey === this.selectedSectionKey() && (x.siteMenuTopicId ?? null) === this.selectedTopicId() && x.track === this.selectedTrack()) ?? null);
  sectionForm = this.emptySectionForm(); groupForm = { id: 0, title: '', showTitle: true, isActive: true, sortOrder: 1 }; topicForm = { id: 0, groupId: 0, slug: '', title: '', menuSummary: '', isActive: true, sortOrder: 1 };
  contentForm = this.emptyContentForm();

  ngOnInit(): void { this.load(); }
  load(): void { this.loading.set(true); this.error.set(''); this.api.getAdminSiteContent().pipe(finalize(() => this.loading.set(false))).subscribe({ next: data => { this.data.set(data); if(!data.sections.some(x=>x.sectionKey===this.selectedSectionKey())) this.selectedSectionKey.set(data.sections[0]?.sectionKey ?? 'solutions'); this.hydrateSection(); this.hydrateContent(); }, error:()=>this.error.set('Unable to load site content administration.') }); }
  selectSection(key: SiteContentSectionKey): void { this.selectedSectionKey.set(key); this.selectedTopicId.set(null); this.groupEditorOpen.set(false); this.topicEditorOpen.set(false); this.hydrateSection(); this.hydrateContent(); }
  selectLanding(): void { this.selectedTopicId.set(null); this.topicEditorOpen.set(false); this.hydrateContent(); }
  selectTopic(topic: SiteMenuTopic): void { this.selectedTopicId.set(topic.siteMenuTopicId); this.topicEditorOpen.set(false); this.hydrateContent(); }
  selectTrack(track: SiteContentTrack): void { this.selectedTrack.set(track); this.hydrateContent(); }
  startNewGroup():void{this.groupForm={id:0,title:'',showTitle:true,isActive:true,sortOrder:(this.selectedSection()?.groups.length??0)+1};this.groupEditorOpen.set(true)}
  editGroup(group:SiteMenuGroup):void{this.groupForm={id:group.siteMenuGroupId,title:group.title,showTitle:group.showTitle,isActive:group.isActive,sortOrder:group.sortOrder};this.groupEditorOpen.set(true)}
  startNewTopic(group:SiteMenuGroup):void{this.topicForm={id:0,groupId:group.siteMenuGroupId,slug:'',title:'',menuSummary:'',isActive:true,sortOrder:group.topics.length+1};this.topicEditorOpen.set(true)}
  editSelectedTopic():void{const topic=this.selectedTopic();if(topic)this.editTopic(topic)}
  editTopic(topic:SiteMenuTopic):void{this.topicForm={id:topic.siteMenuTopicId,groupId:topic.siteMenuGroupId,slug:topic.slug,title:topic.title,menuSummary:topic.menuSummary??'',isActive:topic.isActive,sortOrder:topic.sortOrder};this.topicEditorOpen.set(true)}
  saveSection():void{const key=this.selectedSectionKey();this.runSave(this.api.updateSiteMenuSection(key,{...this.sectionForm,spotlightTopicSlug:this.sectionForm.spotlightTopicSlug||undefined}), 'Section saved.');}
  saveGroup():void{const payload={sectionKey:this.selectedSectionKey(),title:this.groupForm.title,showTitle:this.groupForm.showTitle,isActive:this.groupForm.isActive,sortOrder:Number(this.groupForm.sortOrder)};this.runSave(this.groupForm.id?this.api.updateSiteMenuGroup(this.groupForm.id,payload):this.api.createSiteMenuGroup(payload),'Menu group saved.',()=>this.groupEditorOpen.set(false));}
  deleteGroup():void{if(!this.groupForm.id||!confirm('Delete this empty menu group?'))return;this.runSave(this.api.deleteSiteMenuGroup(this.groupForm.id),'Menu group deleted.',()=>this.groupEditorOpen.set(false));}
  saveTopic():void{const payload={siteMenuGroupId:Number(this.topicForm.groupId),slug:this.topicForm.slug,title:this.topicForm.title,menuSummary:this.topicForm.menuSummary||undefined,isActive:this.topicForm.isActive,sortOrder:Number(this.topicForm.sortOrder)};this.runSave(this.topicForm.id?this.api.updateSiteMenuTopic(this.topicForm.id,payload):this.api.createSiteMenuTopic(payload),'Menu topic saved.',()=>this.topicEditorOpen.set(false));}
  deleteTopic():void{if(!this.topicForm.id||!confirm('Permanently delete this topic and both content tracks?'))return;this.runSave(this.api.deleteSiteMenuTopic(this.topicForm.id),'Topic deleted.',()=>{this.topicEditorOpen.set(false);this.selectedTopicId.set(null)});}
  saveContent():void{const entry=this.currentEntry();const payload:Omit<SiteContentEntry,'siteContentEntryId'>={sectionKey:this.selectedSectionKey(),siteMenuTopicId:this.selectedTopicId()??undefined,track:this.selectedTrack(),eyebrow:this.contentForm.eyebrow,heroTitle:this.contentForm.heroTitle,summary:this.contentForm.summary,heroImageBase64:this.contentForm.heroImageChanged?this.contentForm.heroImageBase64:undefined,heroImageContentType:this.contentForm.heroImageContentType||undefined,highlights:this.lines(this.contentForm.highlightsText),useCases:this.lines(this.contentForm.useCasesText),resources:this.lines(this.contentForm.resourcesText),ctaLabel:this.contentForm.ctaLabel||undefined,ctaUrl:this.contentForm.ctaUrl||undefined,isPublished:this.contentForm.isPublished};void entry;this.runSave(this.api.upsertSiteContentEntry(payload),'Page content saved.');}
  chooseImage(event:Event):void{const file=(event.target as HTMLInputElement).files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{this.contentForm.heroImageBase64=String(reader.result??'');this.contentForm.heroImageContentType=file.type||'image/png';this.contentForm.heroImageChanged=true};reader.readAsDataURL(file)}
  removeImage():void{this.contentForm.heroImageBase64='';this.contentForm.heroImageContentType='';this.contentForm.heroImageChanged=true}
  private hydrateSection():void{const x=this.selectedSection();this.sectionForm=x?{displayName:x.displayName,spotlightEyebrow:x.spotlightEyebrow,spotlightTitle:x.spotlightTitle,spotlightSummary:x.spotlightSummary,spotlightCtaLabel:x.spotlightCtaLabel,spotlightTopicSlug:x.spotlightTopicSlug??'',isActive:x.isActive,sortOrder:x.sortOrder}:this.emptySectionForm()}
  private hydrateContent():void{const x=this.currentEntry();this.contentForm=x?{eyebrow:x.eyebrow,heroTitle:x.heroTitle,summary:x.summary,heroImageBase64:'',heroImageContentType:x.heroImageContentType??'',heroImageChanged:false,highlightsText:x.highlights.join('\n'),useCasesText:x.useCases.join('\n'),resourcesText:x.resources.join('\n'),ctaLabel:x.ctaLabel??'',ctaUrl:x.ctaUrl??'',isPublished:x.isPublished}:this.emptyContentForm()}
  private runSave(request:any,message:string,after?:()=>void):void{this.saving.set(true);request.pipe(finalize(()=>this.saving.set(false))).subscribe({next:()=>{this.toast.show(message);after?.();this.load()},error:(e:any)=>this.toast.show(typeof e?.error==='string'?e.error:'Unable to save the changes.')})}
  private lines(value:string):string[]{return value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)}
  private emptySectionForm(){return{displayName:'',spotlightEyebrow:'',spotlightTitle:'',spotlightSummary:'',spotlightCtaLabel:'View All',spotlightTopicSlug:'',isActive:true,sortOrder:1}}
  private emptyContentForm(){return{eyebrow:'',heroTitle:'',summary:'',heroImageBase64:'',heroImageContentType:'',heroImageChanged:false,highlightsText:'',useCasesText:'',resourcesText:'',ctaLabel:'Talk to our team',ctaUrl:'/contact',isPublished:true}}
}
