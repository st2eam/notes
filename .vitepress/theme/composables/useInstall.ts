import { shallowRef } from "vue";
export type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};

export const installPrompt = shallowRef<InstallPrompt | null>(null);
export async function install() {
  const prompt = installPrompt.value;
  if (!prompt) return;
  installPrompt.value = null;
  await prompt.prompt();
  await prompt.userChoice;
}
