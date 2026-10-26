import { describe, expect, it } from 'vitest';
import { AccountAssignLicensesPageComponent } from './account-assign-licenses.page';
import { AccountGroupsPageComponent } from './account-groups.page';
import { AccountLicensesRedesignPageComponent } from './account-licenses-redesign.page';
import { MyAppsPageComponent } from './my-apps.page';
import { UserOrdersPageComponent } from './user-orders.page';
import { AdminDashboardPageComponent } from './admin-dashboard.page';

const dashboardPages = [
  MyAppsPageComponent,
  AccountGroupsPageComponent,
  UserOrdersPageComponent,
  AccountLicensesRedesignPageComponent,
  AccountAssignLicensesPageComponent,
  AdminDashboardPageComponent
] as const;

describe('account dashboard visual system', () => {
  it('compiles the shared gradient and responsive theme into every value-card dashboard', () => {
    for (const page of dashboardPages) {
      const styles = ((page as any).ɵcmp?.styles ?? []).join('\n');
      expect(styles).toContain('dashboard-violet');
      expect(styles).toContain('linear-gradient');
      expect(styles).toContain('@media (max-width: 767px)');
      expect(styles).toContain('_dashboard_value_card_specificity');
      expect(styles).toContain('#086b6c');
      expect(styles).toContain('#08a8bd');
      expect(styles).toContain('#ff8a00');
      expect(styles).toContain('#763fee');
    }
  });
});
