export interface EmulatorDemoProvider {
  signIn(): Promise<string>;
  write(): Promise<string>;
  read(): Promise<string[]>;
}
