import { getPref, setPref } from "./prefs";

export type SecretValidateResult = {
  valid: boolean;
  message?: string;
};

export type AllowedSettingsMethods = {
  addInput: (label: string, key: string, defaultValue?: string) => void;
  addDropdown: (
    label: string,
    key: string,
    options: { label: string; value: string }[],
    defaultValue?: string,
  ) => void;
  addCheckbox: (label: string, key: string, defaultValue?: boolean) => void;
};

export function getServiceSecret(serviceId: string): string {
  try {
    const secrets = JSON.parse((getPref("secretObj") as string) || "{}");
    return secrets[serviceId] || "";
  } catch {
    return "";
  }
}

export function setServiceSecret(serviceId: string, secret: string) {
  try {
    const secrets = JSON.parse((getPref("secretObj") as string) || "{}");
    secrets[serviceId] = secret;
    setPref("secretObj", JSON.stringify(secrets));
  } catch {
    setPref("secretObj", JSON.stringify({ [serviceId]: secret }));
  }
}
