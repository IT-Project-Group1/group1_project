export type AccountRole = "participant" | "organiser" | "applicant";

export interface AccountSession {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: AccountRole;
}

export interface ProfileNameInput {
  firstName: string;
  lastName: string;
}

export interface RegistrationInput extends ProfileNameInput {
  email: string;
  password: string;
  consent: boolean;
  setupInvitation?: string;
}

export interface AccountProvider {
  current(): Promise<AccountSession | null>;
  subscribe(next: (session: AccountSession | null) => void, error: () => void): () => void;
  signUp(input: RegistrationInput): Promise<AccountSession>;
  signIn(email: string, password: string): Promise<AccountSession>;
  updateName(input: ProfileNameInput): Promise<AccountSession>;
  signOut(): Promise<void>;
}
