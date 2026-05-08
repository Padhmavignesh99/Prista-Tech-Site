import { Injectable, signal } from '@angular/core';

export type ConfirmDialogOptions = {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
};

type ConfirmDialogState = Required<Pick<ConfirmDialogOptions, 'message'>> &
  Pick<ConfirmDialogOptions, 'title' | 'destructive'> & {
    confirmText: string;
    cancelText: string;
    resolve: (result: boolean) => void;
  };

@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  private readonly dialogState = signal<ConfirmDialogState | null>(null);
  readonly dialog = this.dialogState.asReadonly();

  confirm(options: ConfirmDialogOptions): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      this.dialogState.set({
        title: options.title,
        message: options.message,
        confirmText: options.confirmText ?? 'Yes',
        cancelText: options.cancelText ?? 'No',
        destructive: options.destructive ?? false,
        resolve
      });
    });
  }

  close(result: boolean): void {
    const current = this.dialogState();
    if (!current) {
      return;
    }
    this.dialogState.set(null);
    current.resolve(result);
  }
}

