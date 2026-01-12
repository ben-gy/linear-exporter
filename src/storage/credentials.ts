import keytar from 'keytar';

const SERVICE_NAME = 'linear-exporter';
const ACCOUNT_NAME = 'api-key';

export class CredentialStore {
  async getApiKey(): Promise<string | null> {
    try {
      return await keytar.getPassword(SERVICE_NAME, ACCOUNT_NAME);
    } catch {
      return null;
    }
  }

  async setApiKey(apiKey: string): Promise<void> {
    await keytar.setPassword(SERVICE_NAME, ACCOUNT_NAME, apiKey);
  }

  async deleteApiKey(): Promise<boolean> {
    return await keytar.deletePassword(SERVICE_NAME, ACCOUNT_NAME);
  }

  async hasApiKey(): Promise<boolean> {
    const key = await this.getApiKey();
    return key !== null;
  }
}

export const credentialStore = new CredentialStore();
