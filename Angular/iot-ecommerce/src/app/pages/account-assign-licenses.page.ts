import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { AssignLicenseItem, EmployeeItem, GroupItem, Subscription } from '../core/models';
import { AccountAssignLicenseFormPageComponent } from './account-assign-license-form.page';

@Component({
  selector: 'app-account-assign-licenses-page',
  standalone: true,
  imports: [RouterLink, FormsModule, AccountAssignLicenseFormPageComponent],
  styleUrl: './account-dashboard-theme.css',
  template: `
    <main class="license-page">
      <nav class="breadcrumb"><a routerLink="/account">Account</a><i>chevron_right</i><b>Assign Licenses</b></nav>
      <header class="page-header">
        <div><span class="dashboard-eyebrow">Workspace Seat Manager</span><div class="title-line"><h1><span class="desktop-title">License Allocation &amp; Assignments</span><span class="mobile-title">License Allocation</span></h1></div></div>
        <div class="header-actions"><button type="button" class="primary" (click)="openAssignmentModal()"><i>add</i>Add Assignment</button></div>
      </header>
      <section class="metric-grid" aria-label="License summary">
        <article><div><label>Total Licenses</label><strong>{{ totalAllowedLicenses }}</strong><span>seats pool</span><small>Group Plan Allocation</small></div><i class="metric-icon neutral">description</i></article>
        <article><div><label>Assigned Seats</label><strong class="red">{{ totalAssignedLicenses }}</strong><span class="usage">{{ usagePercent }}% used</span><small>Active across {{ assignedGroupCount }} {{ assignedGroupCount === 1 ? 'group' : 'groups' }}</small></div><i class="metric-icon red-bg">person</i></article>
        <article><div><label>Remaining</label><strong class="green">{{ remainingLicenses }}</strong><span>seats left</span><small class="green-copy">✓&nbsp; Ready to assign</small></div><i class="metric-icon green-bg">check</i></article>
        <article><div><label>Group Plan Apps</label><strong>{{ totalGroupPlanApps }}</strong><span>apps purchased</span><small>Active group-plan products</small></div><i class="metric-icon purple-bg">apps</i></article>
      </section>
      <section class="toolbar">
        <label class="assignment-search"><i>search</i><input type="search" placeholder="Search by name, ID, role or group..." [(ngModel)]="search"/></label>
        <select aria-label="Filter by group" [(ngModel)]="groupFilter"><option [ngValue]="0">All Groups</option>@for(group of groups;track group.groupId){<option [ngValue]="group.groupId">{{ group.name }}</option>}</select>
        <select aria-label="Filter by license" [(ngModel)]="licenseFilter"><option [ngValue]="0">All Licenses</option>@for(sub of subscribedAppWiseSubscriptions();track sub.subscriptionId){<option [ngValue]="sub.subscriptionId">{{ getSubscriptionAppName(sub) }}</option>}</select>
        <button type="button" class="refresh" (click)="ngOnInit()" aria-label="Refresh">refresh</button>
      </section>
      <section class="allocation-list">
        @for (section of appSections; track section.subscriptionId) {
          <article class="allocation-card">
            <header class="app-header">
              <div class="app-summary"><span class="app-logo">⚡</span><div><div class="app-title"><h2>{{ section.name }}</h2><span>Active</span></div><p>{{ section.bundle }} <b>•</b> {{ section.assigned }} assigned <b>•</b> <strong>{{ section.remaining }} remaining</strong> <b>•</b> {{ section.total }} total licenses</p></div></div>
              <div class="quota"><div><span>{{ section.groupCount }} {{ section.groupCount === 1 ? 'group' : 'groups' }} assigned</span><small>• &nbsp; Renews {{ section.expiry }}</small></div><progress [value]="section.assigned" [max]="section.total || 1"></progress></div>
            </header>
            <div class="members-head"><b>Allocated Team Members ({{ section.assigned }} of {{ section.total }})</b><span>showing active seats</span></div>
            <div class="member-grid">
              @for(item of section.items;track item.assignLicenseId){
                <article class="member-card"><div class="person-icon"><i>person</i><em></em></div><div class="person-copy"><div><code>{{ employeeCode(item) }}</code><strong>{{ employeeName(item) }}</strong></div><p>Team member <b>•</b> {{ getGroupLabel(item) }}</p></div><div class="member-actions"><button type="button" (click)="editAssign(item)" aria-label="Edit"><i>edit</i></button><button type="button" (click)="deleteAssign(item)" aria-label="Delete"><i>delete</i></button></div><div class="license-row"><span><em></em>{{ getLicenseBundleName(item) }}</span><small>Assigned</small></div></article>
              }
            </div>
          </article>
        }
        @if(loading){<p class="status">Loading assignments…</p>} @if(error){<p class="status error">{{ error }}</p>}
      </section>
      @if (assignmentModalOpen) {
        <div class="modal-backdrop" (click)="closeAssignmentModal()" role="presentation">
          <section class="assignment-modal" role="dialog" aria-modal="true" aria-label="Add new seat assignment" (click)="$event.stopPropagation()">
            <button type="button" class="modal-close" (click)="closeAssignmentModal()" aria-label="Close assignment dialog"><i>close</i></button>
            <app-account-assign-license-form-page [embedded]="true" (assignmentSaved)="assignmentCreated()" (dismissed)="closeAssignmentModal()" />
          </section>
        </div>
      }
    </main>
  `,
  styles: [`
    :host{display:block;max-width:100%;overflow:hidden;background:#f7f9fc;color:#111b30}.license-page{max-width:1540px;margin:auto;padding:0 40px 36px;font:14px/1.35 Arial,sans-serif}.mobile-title{display:none}.breadcrumb{height:48px;display:flex;align-items:center;gap:10px;color:#94a3b8}.breadcrumb a{color:#64748b;text-decoration:none}.breadcrumb b{color:#ef1745}.breadcrumb i,.toolbar i,.header-actions i,.metric-icon,.member-actions i,.person-icon i,.available-seat>i,.refresh{font-family:'Material Symbols Outlined';font-style:normal}.page-header{display:flex;justify-content:space-between;align-items:center;padding:38px 0 28px}.title-line{display:flex;align-items:center;gap:14px}.title-line h1{margin:0;font-size:30px;letter-spacing:-.7px}.tier{display:flex;align-items:center;gap:7px;padding:4px 13px;border:1px solid #a7eed4;border-radius:20px;background:#eafff6;color:#008d66;font-weight:700}.tier em{width:7px;height:7px;border-radius:50%;background:#11bd88}.page-header p{max-width:790px;margin:5px 0 0;color:#64748b;font-size:16px}.header-actions{display:flex;gap:14px}.header-actions button{height:42px;border-radius:9px;padding:0 22px;font-weight:700}.header-actions i{font-size:19px}.export{display:flex;align-items:center;gap:10px;border:1px solid #d7deea;background:#fff;color:#475569}.primary{display:flex;align-items:center;gap:9px;border:0;background:#ed1747;color:#fff}.metric-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}.metric-grid article{min-width:0;min-height:112px;display:flex;justify-content:space-between;align-items:center;padding:15px 20px;border:1px solid #dbe2ec;border-radius:14px;background:#fff}.metric-grid label{display:block;margin-bottom:5px;color:#94a3b8;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.5px}.metric-grid strong{font-size:25px}.metric-grid span{margin-left:7px;color:#8fa0b8;font-size:12px}.metric-grid small{display:block;margin-top:7px;color:#64748b}.metric-grid .usage{padding:4px 9px;border-radius:5px;background:#fff0f3;color:#f43f5e}.metric-grid .red{color:#ed1747}.metric-grid .green,.green-copy{color:#009b6f!important}.metric-grid .app-name{font-size:16px}.metric-icon{width:48px;height:48px;display:grid;place-items:center;border-radius:14px;font-size:23px}.neutral{background:#f0f4f8;color:#52657a}.red-bg{background:#fff0f2;color:#ed1747}.green-bg{background:#eafff6;color:#009b6f}.purple-bg{background:#eef1ff;color:#5146ff}.toolbar{display:grid;grid-template-columns:minmax(300px,1fr) 260px 220px 34px;gap:12px;margin:30px 0;padding:16px;border:1px solid #dbe2ec;border-radius:14px;background:#fff}.search-wrap{min-width:0;height:42px;display:grid;grid-template-columns:34px minmax(0,1fr) auto;align-items:center;border:1px solid #dbe2ec;border-radius:9px;overflow:hidden}.search-wrap>i{padding-left:13px;color:#8fa0b8}.search-wrap input{min-width:0;height:100%;border:0;outline:0;font-size:14px}.search-wrap button{height:34px;margin-right:4px;padding:0 14px;border:0;border-radius:7px;background:#ed1747;color:#fff;font-weight:700;text-transform:uppercase}.toolbar select{min-width:0;height:42px;padding:0 14px;border:1px solid #dbe2ec;border-radius:9px;background:#fff;color:#334155}.refresh{border:0;background:transparent;color:#8fa0b8;font-size:20px}.allocation-list{display:grid;gap:20px}.allocation-card,.embedded-form{border:1px solid #dbe2ec;border-radius:17px;background:#fff;box-shadow:0 2px 4px #0f172a0a;overflow:hidden}.app-header{display:flex;justify-content:space-between;align-items:center;padding:25px 30px;border-bottom:1px solid #edf1f6}.app-summary{display:flex;align-items:center;gap:18px}.app-logo{width:58px;height:58px;display:grid;place-items:center;border-radius:15px;background:linear-gradient(135deg,#0877b8,#168ee5);color:#fff;font-size:24px}.app-title{display:flex;align-items:center;gap:12px}.app-title h2{margin:0;font-size:20px}.app-title span{padding:4px 10px;border:1px solid #abe7cf;border-radius:4px;background:#dff9ef;color:#008560;font-size:11px;font-weight:800;text-transform:uppercase}.app-summary p{margin:5px 0 0;color:#64748b}.app-summary p strong{color:#009b6f}.quota{width:315px}.quota>div{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}.quota span{padding:4px 10px;border-radius:4px;background:#fff0f2;color:#ed1747;font-weight:700}.quota small{color:#64748b}.quota progress{width:100%;height:9px;accent-color:#ed1747}.members-head{display:flex;justify-content:space-between;padding:28px 30px 18px;color:#94a3b8;text-transform:uppercase;letter-spacing:.4px}.member-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;padding:0 30px 30px}.member-card{min-width:0;display:grid;grid-template-columns:60px minmax(0,1fr) auto;align-items:center;padding:18px 20px;border:1px solid #dbe2ec;border-radius:13px}.person-icon{position:relative;width:56px;height:56px;display:grid;place-items:center;border:1px solid #dbe2ec;border-radius:12px;background:#f3f6fa;color:#52657a}.person-icon i{font-size:28px}.person-icon em{position:absolute;right:-5px;bottom:-5px;width:16px;height:16px;border:3px solid #fff;border-radius:50%;background:#11b981}.person-copy>div{display:flex;align-items:center;gap:8px}.person-copy code{padding:3px 7px;border-radius:4px;background:#edf2f7;color:#52657a;font-size:10px}.person-copy strong{font-size:16px}.person-copy p{margin:4px 0;color:#64748b;font-size:12px}.member-actions{display:flex;gap:10px}.member-actions button{border:0;background:transparent;color:#8fa0b8}.license-row{grid-column:1/-1;display:flex;justify-content:space-between;margin-top:15px;padding-top:13px;border-top:1px solid #edf1f6;color:#475569;font-size:12px}.license-row em{display:inline-block;width:7px;height:7px;margin-right:8px;border-radius:50%;background:#ed1747}.license-row small{color:#8fa0b8}.available-seat{min-height:130px;display:flex;align-items:center;justify-content:center;gap:12px;border:2px dashed #dbe2ec;border-radius:13px;background:#fff;color:#334155}.available-seat>i{width:44px;height:44px;display:grid;place-items:center;border-radius:50%;background:#f1f5f9;color:#64748b}.available-seat span{display:grid;text-align:left}.available-seat small{color:#8fa0b8}.embedded-form{margin-top:28px}.status{padding:25px}.error{color:#b00020}
    @media(max-width:850px){.license-page{box-sizing:border-box;width:100%;padding:0 13px 24px;overflow:hidden}.breadcrumb{height:39px;font-size:12px;white-space:nowrap}.page-header{display:grid;gap:17px;padding:18px 0}.title-line{gap:8px}.desktop-title{display:none}.mobile-title{display:inline}.title-line h1{font-size:21px}.header-actions{min-width:0;display:flex}.header-actions button{box-sizing:border-box;width:100%;min-width:0;height:36px;padding:0 6px;font-size:12px}.metric-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}.metric-grid article{min-height:112px;padding:13px}.metric-grid article>div{min-width:0}.metric-grid label{font-size:11px}.metric-grid strong{font-size:21px}.metric-grid .app-name{font-size:15px}.metric-icon{flex:0 0 32px;width:32px;height:32px;border-radius:9px;font-size:17px}.toolbar{box-sizing:border-box;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin:17px 0;padding:13px}.toolbar select{width:100%;font-size:12px}.refresh{display:none}.app-header{display:grid;gap:18px;padding:17px}.app-logo{width:43px;height:43px;border-radius:11px;font-size:18px}.app-summary{gap:12px}.app-title h2{font-size:17px}.app-summary p{font-size:12px}.quota{width:100%}.quota>div{font-size:11px}.members-head{padding:16px;font-size:11px}.member-grid{grid-template-columns:minmax(0,1fr);gap:11px;padding:0 16px 16px}.member-card{grid-template-columns:48px minmax(0,1fr) auto;padding:12px}.person-icon{width:40px;height:40px;border-radius:9px}.person-icon i{font-size:21px}.person-copy strong{font-size:13px}.member-actions{gap:4px}.member-actions i{font-size:17px}.allocation-card,.embedded-form{border-radius:13px}.embedded-form{margin-top:17px}}
    .toolbar{grid-template-columns:repeat(2,minmax(0,1fr)) 42px}
    .assignment-search{box-sizing:border-box;grid-column:1/-1;min-width:0;width:auto;height:52px;display:flex;align-items:center;gap:12px;border:1px solid #c6d3e3;border-radius:10px;overflow:hidden;background:#fff;box-shadow:0 2px 7px rgb(15 23 42 / 6%)}
    .assignment-search>i{flex:0 0 auto;padding-left:15px;color:#8fa0b8}
    .assignment-search input{min-width:0;width:100%;height:100%;margin:0;padding:0 15px 0 0;border:0!important;border-radius:0!important;outline:0;background:transparent!important;box-shadow:none!important;font-size:14px}
    .metric-grid article{min-height:120px;border:1px solid #d7e0eb!important;border-radius:16px!important;background:#fff!important;box-shadow:0 10px 26px rgb(15 23 42 / 10%)!important}
    .toolbar{border-color:#d7e0eb;border-radius:16px;box-shadow:0 8px 22px rgb(15 23 42 / 8%)}
    .allocation-list{gap:24px}
    .allocation-card,.embedded-form{border:1px solid #d7e0eb!important;border-radius:18px!important;background:#fff!important;box-shadow:0 12px 30px rgb(15 23 42 / 10%)!important}
    .member-card{border:1px solid #d7e0eb!important;border-radius:14px!important;background:#fff!important;box-shadow:0 6px 16px rgb(15 23 42 / 8%)!important}
    .header-actions .primary{min-width:210px;justify-content:center;border:1px solid transparent!important;color:#fff!important;background:linear-gradient(110deg,#5b45e8,#df174b)!important;box-shadow:0 8px 20px rgba(91,69,232,.22)!important;cursor:pointer;transition:transform .18s ease,box-shadow .18s ease,filter .18s ease}
    .header-actions .primary:hover{filter:saturate(1.08) brightness(.97);transform:translateY(-1px);box-shadow:0 11px 24px rgba(91,69,232,.28)!important}
    .header-actions .primary:focus-visible{outline:3px solid rgba(91,69,232,.25);outline-offset:3px}
    @media(max-width:850px){.toolbar{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.assignment-search{grid-column:1/-1;height:46px}.metric-grid article{min-height:112px;border-radius:13px!important;box-shadow:0 6px 16px rgb(15 23 42 / 9%)!important}.allocation-list{gap:16px}.allocation-card,.embedded-form{border-radius:14px!important;box-shadow:0 8px 22px rgb(15 23 42 / 10%)!important}.member-card{box-shadow:0 5px 14px rgb(15 23 42 / 8%)!important}}
  `]
})
export class AccountAssignLicensesPageComponent implements OnInit, OnDestroy {
  private readonly api=inject(ApiService);private readonly router=inject(Router);private readonly confirm=inject(ConfirmDialogService);private readonly cdr=inject(ChangeDetectorRef);
  items:AssignLicenseItem[]=[];employees:EmployeeItem[]=[];subscriptions:Subscription[]=[];groups:GroupItem[]=[];search='';groupFilter=0;licenseFilter=0;loading=false;error='';assignmentModalOpen=false;
  get appSections(){const q=this.search.trim().toLowerCase();return this.subscribedAppWiseSubscriptions().filter(s=>!this.licenseFilter||s.subscriptionId===this.licenseFilter).map(s=>{const all=this.activeItems().filter(i=>i.subscriptionId===s.subscriptionId);const items=all.filter(i=>(!this.groupFilter||Number(i.groupId)===Number(this.groupFilter))&&(!q||`${this.employeeName(i)} ${this.employeeCode(i)} ${this.getGroupLabel(i)} ${this.getLicenseBundleName(i)} ${s.productTitle}`.toLowerCase().includes(q)));return{subscriptionId:s.subscriptionId,name:this.getSubscriptionAppName(s),bundle:s.licenseBundleName?.trim()||'Group Plan',total:this.total(s),assigned:this.assigned(s,all.length),remaining:this.remaining(s,all.length),groupCount:new Set(all.map(i=>i.groupId).filter(Boolean)).size,items,expiry:this.formatDate(s.expiredOn)}}).filter(s=>(!this.groupFilter||s.items.length>0)&&(!q||s.items.length>0||s.name.toLowerCase().includes(q)))}
  get totalAllowedLicenses(){return this.subscribedAppWiseSubscriptions().reduce((n,s)=>n+this.total(s),0)}
  get totalAssignedLicenses(){return this.subscribedAppWiseSubscriptions().reduce((n,s)=>n+this.assigned(s,this.activeItems().filter(i=>i.subscriptionId===s.subscriptionId).length),0)}
  get remainingLicenses(){return Math.max(0,this.totalAllowedLicenses-this.totalAssignedLicenses)}
  get totalGroupPlanApps(){return new Set(this.subscribedAppWiseSubscriptions().map(s=>Number(s.productId)).filter(id=>id>0)).size}
  get usagePercent(){return this.totalAllowedLicenses?Math.round(this.totalAssignedLicenses/this.totalAllowedLicenses*100):0}
  get assignedGroupCount(){return new Set(this.activeItems().map(i=>i.groupId).filter(Boolean)).size}
  ngOnInit(){this.loading=true;this.error='';this.api.getAssignLicensePageData().subscribe({next:d=>{this.employees=d.members??[];this.subscriptions=d.licenses??[];this.items=d.assignments??[];this.groups=d.groups??[];this.loading=false;this.cdr.detectChanges()},error:e=>{this.error=Number(e?.status)===401?'Your session expired. Please sign in again.':'Unable to load license allocations.';this.loading=false;this.cdr.detectChanges()}})}
  subscribedAppWiseSubscriptions(){const now=Date.now();return this.subscriptions.filter(s=>s.isActive!==false&&!s.isExpired&&(!Number.isFinite(Date.parse(s.expiredOn))||Date.parse(s.expiredOn)>now)&&((s.planType||'').toLowerCase().includes('group')||Math.max(+s.noOfLicensesAssigned||0,+s.noOfLicenses||0)>1)).sort((a,b)=>Date.parse(b.startOn)-Date.parse(a.startOn))}
  getSubscriptionAppName(s:Subscription){return s.productTitle?.trim()||`License #${s.subscriptionId}`}
  getGroupLabel(i:AssignLicenseItem){return this.groups.find(g=>Number(g.groupId)===Number(i.groupId))?.name||(i.groupId?`Group #${i.groupId}`:'No group')}
  employeeCode(i:AssignLicenseItem){return i.empCode?.trim()||this.employees.find(e=>e.empId===i.empId)?.empCode||`EMP-${i.empId||i.tenantUserId}`}
  employeeName(i:AssignLicenseItem){return i.employeeName?.trim()||(()=>{const e=this.employees.find(x=>x.empId===i.empId);return e?`${e.firstName||''} ${e.lastName||''}`.trim():i.employeeEmail||`User ${i.tenantUserId}`})()}
  getLicenseBundleName(i:AssignLicenseItem){const app=i.productTitle?.trim()||this.subscriptions.find(s=>s.subscriptionId===i.subscriptionId)?.productTitle?.trim()||'App';return i.licenseBundleName?.trim()||this.subscriptions.find(s=>s.subscriptionId===i.subscriptionId)?.licenseBundleName?.trim()||`${app}'s Licenses`}
  editAssign(i:AssignLicenseItem){this.router.navigateByUrl(`/account/user/${i.assignLicenseId}/edit`)}
  async deleteAssign(i:AssignLicenseItem){if(!await this.confirm.confirm({title:'Delete Assignment',message:`Delete the license assigned to ${this.employeeName(i)}?`,confirmText:'Delete',cancelText:'Cancel',destructive:true}))return;this.api.deleteAssignLicense(i.assignLicenseId,i.groupId).subscribe({next:()=>this.ngOnInit()})}
  openAssignmentModal(){this.assignmentModalOpen=true;document.body.style.overflow='hidden'}
  closeAssignmentModal(){this.assignmentModalOpen=false;document.body.style.overflow=''}
  assignmentCreated(){this.closeAssignmentModal();this.ngOnInit()}
  @HostListener('document:keydown.escape') onEscape(){if(this.assignmentModalOpen)this.closeAssignmentModal()}
  ngOnDestroy(){document.body.style.overflow=''}
  private activeItems(){return this.items.filter(i=>i.isActive!==false)}
  private total(s:Subscription){return Math.max(0,+s.noOfLicensesAssigned||0,+s.noOfLicenses||0)}
  private assigned(s:Subscription,count:number){return Math.min(this.total(s),Math.max(count,this.total(s)-Math.max(0,+s.noOfLicenses||0)))}
  private remaining(s:Subscription,count:number){return Math.max(0,this.total(s)-this.assigned(s,count))}
  private formatDate(v:string){const d=new Date(v);return Number.isNaN(d.getTime())?'N/A':d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
}
