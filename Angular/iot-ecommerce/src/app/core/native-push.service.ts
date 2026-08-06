import { Injectable, effect, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { appConfigValues } from './config';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class NativePushService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly listeners: PluginListenerHandle[] = [];
  private listenersReady = false;
  private registeredToken = '';

  constructor() {
    effect(() => {
      if (!Capacitor.isNativePlatform() || !this.auth.isAuthenticated()) return;
      void this.initialize();
    });
  }

  async requestPermissionAndRegister(): Promise<boolean> {
    if (!Capacitor.isNativePlatform() || !this.auth.isAuthenticated()) return false;
    await this.initialize();
    let permission = await PushNotifications.checkPermissions();
    if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') permission = await PushNotifications.requestPermissions();
    if (permission.receive !== 'granted') return false;
    await PushNotifications.register();
    return true;
  }

  private async initialize(): Promise<void> {
    if (this.listenersReady) {
      const permission = await PushNotifications.checkPermissions();
      if (permission.receive === 'granted') await PushNotifications.register();
      return;
    }
    this.listenersReady = true;
    this.listeners.push(await PushNotifications.addListener('registration', ({ value }) => this.registerToken(value)));
    this.listeners.push(await PushNotifications.addListener('registrationError', () => { this.registeredToken = ''; }));
    this.listeners.push(await PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
      const actionUrl = String(notification.data?.['actionUrl'] ?? notification.data?.['ActionUrl'] ?? '');
      if (actionUrl.startsWith('/chat')) void this.router.navigateByUrl(actionUrl);
    }));
    const permission = await PushNotifications.checkPermissions();
    if (permission.receive === 'granted') await PushNotifications.register();
  }

  private registerToken(token: string): void {
    const normalized = token.trim();
    if (!normalized || normalized === this.registeredToken || !this.auth.isAuthenticated()) return;
    const platform = Capacitor.getPlatform();
    if (platform !== 'android' && platform !== 'ios') return;
    this.http.post(`${appConfigValues.apiBaseUrl}/notifications/push/devices`, {
      token: normalized,
      platform,
      deviceName: `${platform === 'ios' ? 'iOS' : 'Android'} · ${navigator.userAgent.slice(0, 120)}`
    }).subscribe({
      next: () => { this.registeredToken = normalized; },
      error: () => { this.registeredToken = ''; }
    });
  }
}
