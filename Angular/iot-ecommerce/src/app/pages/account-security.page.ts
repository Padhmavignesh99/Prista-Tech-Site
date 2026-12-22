import { DatePipe } from '@angular/common';
import { Component, ElementRef, OnInit, QueryList, ViewChildren, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { AuthSession, TwoFactorSecurityStatus } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({selector:'app-account-security-page',standalone:true,imports:[FormsModule,RouterLink,DatePipe],templateUrl:'./account-security.page.html',styleUrl:'./account-security.page.css'})
export class AccountSecurityPageComponent implements OnInit {
  private readonly api=inject(ApiService); private readonly auth=inject(AuthService); private readonly toast=inject(ToastService); private readonly router=inject(Router);
  readonly loading=signal(false); readonly status=signal<TwoFactorSecurityStatus|null>(null); readonly qrCodeDataUrl=signal(''); readonly manualSecret=signal(''); readonly sessions=signal<AuthSession[]>([]); readonly sessionsLoading=signal(false);
  verificationCode=''; @ViewChildren('digitInput') digitInputs!:QueryList<ElementRef<HTMLInputElement>>;
  private removalChallenge = '';
  ngOnInit(): void { this.loadStatus(); this.loadSessions(); }
  loadSessions():void{this.sessionsLoading.set(true);this.api.getAuthSessions().pipe(finalize(()=>this.sessionsLoading.set(false))).subscribe({next:x=>this.sessions.set(x),error:()=>this.sessions.set([])})}
  deviceName(s:AuthSession):string{if(s.deviceName?.trim())return s.deviceName;const a=s.userAgent||'';const b=/Edg\//.test(a)?'Edge':/Chrome\//.test(a)?'Chrome':/Firefox\//.test(a)?'Firefox':/Safari\//.test(a)?'Safari':'Browser';const p=/Android/i.test(a)?'Android':/iPhone|iPad/i.test(a)?'iOS':/Windows/i.test(a)?'Windows':/Macintosh/i.test(a)?'macOS':/Linux/i.test(a)?'Linux':'device';return `${b} on ${p}`}
  sessionLocation(s:AuthSession):string{if(s.latitude==null||s.longitude==null)return s.timeZone||'Location unavailable';return `${s.latitude.toFixed(5)}, ${s.longitude.toFixed(5)}${s.timeZone?' · '+s.timeZone:''}`}
  deviceIcon(s:AuthSession):string{return /Android|iPhone|iPad/i.test(s.userAgent||'')?'smartphone':'desktop_windows'}
  codeDigit(i:number):string{return this.verificationCode[i]??''}
  updateDigit(i:number,e:Event):void{const input=e.target as HTMLInputElement;const value=input.value.replace(/\D/g,'').slice(-1);const digits=this.verificationCode.padEnd(6,' ').split('');digits[i]=value||' ';this.verificationCode=digits.join('').trimEnd();input.value=value;if(value&&i<5)this.digitInputs.get(i+1)?.nativeElement.focus()}
  digitKeydown(i:number,e:KeyboardEvent):void{if(e.key==='Backspace'&&!this.codeDigit(i)&&i>0)this.digitInputs.get(i-1)?.nativeElement.focus()}
  pasteCode(e:ClipboardEvent):void{const value=e.clipboardData?.getData('text').replace(/\D/g,'').slice(0,6)??'';if(!value)return;e.preventDefault();this.verificationCode=value;queueMicrotask(()=>this.digitInputs.get(Math.min(value.length,6)-1)?.nativeElement.focus())}
  copySecret():void{if(!this.manualSecret())return;void navigator.clipboard?.writeText(this.manualSecret());this.toast.show('Manual setup key copied.')}
  revokeSession(s:AuthSession):void{if(!confirm(`${s.isCurrent?'Sign out this device':'Remotely sign out this device'}?`))return;this.sessionsLoading.set(true);this.api.revokeAuthSession(s.id).pipe(finalize(()=>this.sessionsLoading.set(false))).subscribe({next:()=>{if(s.isCurrent){this.auth.logout();void this.router.navigateByUrl('/login');return}this.sessions.update(x=>x.filter(i=>i.id!==s.id));this.toast.show('Device signed out.')},error:()=>this.toast.show('Unable to sign out this device.')})}
  friendlyMethod(method?:string):string{const x=(method??'').trim().toLowerCase();return x==='google_authenticator'?'Google Authenticator':x==='third_party_app'?'Authenticator App':x==='email'?'Email Code':'Unknown'}
  canEnable():boolean{return this.manualSecret().length>0&&/^\d{6}$/.test(this.verificationCode)}
  goBackToAccount():void{void this.router.navigateByUrl('/account')}
  startSetup(): void {
    if (this.status()?.twoFactorEnabled !== false || this.loading()) return;
    this.loading.set(true);
    this.auth.generate2FA().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: setup => {
        this.qrCodeDataUrl.set(setup.qrCodeDataUrl);
        this.manualSecret.set(setup.secretKey);
      },
      error: error => this.toast.show(this.extractError(error))
    });
  }

  enableAuthenticator(): void {
    if (!this.canEnable() || this.loading() || this.status()?.twoFactorEnabled !== false) return;
    this.loading.set(true);
    this.auth.verify2FA({ secretKey: this.manualSecret(), code: this.verificationCode })
      .pipe(finalize(() => this.loading.set(false))).subscribe({
        next: () => this.factorChanged(true),
        error: error => this.toast.show(this.extractError(error))
      });
  }

  sendRemovalCode(): void {
    if (this.loading() || this.status()?.twoFactorMethod !== 'email') return;
    this.removalChallenge = '';
    this.verificationCode = '';
    this.loading.set(true);
    this.api.startEmailTwoFactorSetup().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: response => {
        this.removalChallenge = response.challengeToken;
        this.toast.show('Check your email for a verification code.');
      },
      error: error => this.toast.show(this.extractError(error))
    });
  }

  canDisable(): boolean {
    const status = this.status();
    return !!status?.twoFactorEnabled && /^[0-9]{6}$/.test(this.verificationCode) &&
      (status.twoFactorMethod !== 'email' || !!this.removalChallenge);
  }

  disableTwoFactor(): void {
    if (this.loading() || !this.canDisable()) return;
    this.loading.set(true);
    this.api.disableTwoFactor(this.verificationCode, this.removalChallenge || undefined)
      .pipe(finalize(() => this.loading.set(false))).subscribe({
        next: () => this.factorChanged(false),
        error: error => {
          this.verificationCode = '';
          this.toast.show(this.extractError(error));
        }
      });
  }

  private factorChanged(enabled: boolean): void {
    this.loading.set(false);
    this.manualSecret.set('');
    this.qrCodeDataUrl.set('');
    this.verificationCode = '';
    this.removalChallenge = '';
    this.status.set(null);
    if (!enabled && this.auth.isAdmin()) {
      this.auth.logout();
      this.toast.show('Sign in again to set up your administrator authenticator.');
      void this.router.navigateByUrl('/login');
      return;
    }
    this.toast.show(enabled ? 'Two-step authentication enabled.' : 'Two-step authentication disabled.');
    this.loadStatus();
    this.loadSessions();
  }

  private loadStatus(): void {
    this.api.getTwoFactorSecurityStatus().subscribe({
      next: current => {
        this.status.set(current);
        if (!current.twoFactorEnabled) this.startSetup();
      },
      error: () => this.toast.show('Unable to load your security settings.')
    });
  }
  private extractError(error:unknown):string{if(typeof error==='object'&&error&&'error'in error){const x=(error as{error?:unknown}).error;if(typeof x==='string'&&x.trim())return x.trim();if(typeof x==='object'&&x&&'message'in x){const m=(x as{message?:unknown}).message;if(typeof m==='string'&&m.trim())return m.trim()}}return'Unable to complete two-step authentication action.'}
}
