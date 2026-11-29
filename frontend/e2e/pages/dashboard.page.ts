import { Page } from '@playwright/test';

export class DashboardPage {
  constructor(private readonly page: Page) {}

  private get heading() { return this.page.getByRole('heading', { name: /dashboard/i }); }
  private get profileLink() { return this.page.getByRole('link', { name: /perfil/i }); }
  private get logoutButton() { return this.page.getByRole('button', { name: /cerrar sesión/i }); }
  private get notificationsBadge() { return this.page.getByTestId('notification-badge'); }

  async goto() {
    await this.page.goto('/dashboard');
  }

  async isVisible(): Promise<boolean> {
    try {
      await this.heading.waitFor({ timeout: 5000 });
      return true;
    } catch {
      return false;
    }
  }

  async logout() {
    await this.logoutButton.click();
  }
}
