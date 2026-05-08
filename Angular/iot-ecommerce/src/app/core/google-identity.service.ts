import { Injectable } from '@angular/core';

type GoogleCredentialCallback = (credential: string) => void;

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdConfiguration {
  client_id: string;
  callback: (response: GoogleCredentialResponse) => void;
}

interface GoogleButtonConfiguration {
  theme?: 'outline' | 'filled_blue' | 'filled_black';
  size?: 'large' | 'medium' | 'small';
  text?: 'continue_with' | 'signin_with' | 'signup_with';
  width?: number;
}

interface GoogleIdentityApi {
  accounts: {
    id: {
      initialize: (config: GoogleIdConfiguration) => void;
      renderButton: (parent: HTMLElement, options: GoogleButtonConfiguration) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentityApi;
  }
}

@Injectable({ providedIn: 'root' })
export class GoogleIdentityService {
  private loadPromise: Promise<void> | null = null;

  renderButton(elementId: string, clientId: string, onCredential: GoogleCredentialCallback): Promise<void> {
    if (!clientId.trim()) {
      return Promise.reject(new Error('Google client ID is missing.'));
    }

    return this.loadScript().then(() => {
      const google = window.google;
      if (!google?.accounts?.id) {
        throw new Error('Google Identity SDK failed to load.');
      }

      const element = document.getElementById(elementId);
      if (!element) {
        throw new Error('Google login element not found.');
      }

      element.innerHTML = '';
      google.accounts.id.initialize({
        client_id: clientId,
        callback: (response: GoogleCredentialResponse) => {
          const token = response.credential?.trim();
          if (token) {
            onCredential(token);
          }
        }
      });
      google.accounts.id.renderButton(element, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        width: 320
      });
    });
  }

  private loadScript(): Promise<void> {
    if (this.loadPromise) {
      return this.loadPromise;
    }

    this.loadPromise = new Promise<void>((resolve, reject) => {
      const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
      if (existing) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load Google Identity SDK.'));
      document.head.appendChild(script);
    });

    return this.loadPromise;
  }
}
