import { Page } from '@playwright/test';

export class LoginPage {
  constructor(private readonly page: Page) {}

  private get emailInput() { return this.page.getByLabel('Email'); }
  private get passwordInput() { return this.page.getByLabel('Contraseña'); }
  private get submitButton() { return this.page.getByRole('button', { name: 'Ingresar' }); }
  private get errorMessage() { return this.page.getByTestId('login-error'); }
  private get dashboardHeading() { return this.page.getByRole('heading', { name: /dashboard/i }); }

  async goto() {
    await this.page.goto('/login');
  }

  async fillCredentials(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
  }

  async submit() {
    await this.submitButton.click();
  }

  async loginAs(email: string, password: string) {
    await this.goto();
    await this.fillCredentials(email, password);
    await this.submit();
  }

  async waitForDashboard() {
    await this.dashboardHeading.waitFor({ timeout: 15000 });
  }

  async isLoggedIn(): Promise<boolean> {
    try {
      await this.dashboardHeading.waitFor({ timeout: 5000 });
      return true;
    } catch {
      return false;
    }
  }

  async getErrorMessage() {
    return this.errorMessage.textContent();
  }
}
