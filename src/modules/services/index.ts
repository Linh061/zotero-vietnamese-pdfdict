import { TranslateService } from "./base";
import { VietnameseDict } from "./vietnamesedict";

const register: TranslateService[] = [
  VietnameseDict,
];

export class TranslationServices {
  #services: readonly TranslateService[] = Object.freeze(
    this.sortServices(register),
  );

  private sortServices<T extends TranslateService>(services: T[]) {
    return services.sort((a, b) => {
      const rank = (s: T) => {
        const needsSecret = !!s.defaultSecret || !!s.secretValidator;
        const needExternalConfig = s.requireExternalConfig;

        if (s.type === "sentence") {
          if (s.id.startsWith("custom")) return 3;
          if (!needsSecret && !needExternalConfig) return 0;
          if (!needsSecret && needExternalConfig) return 1;
          if (needsSecret && !s.config) return 2;
          return 2;
        } else {
          return 0;
        }
      };

      const ra = rank(a);
      const rb = rank(b);

      if (ra !== rb) return ra - rb;
      return a.id.localeCompare(b.id);
    });
  }

  public getServiceById(id: string): TranslateService | undefined {
    return this.#services.find((service) => service.id === id);
  }

  public getAllServices(): TranslateService[] {
    return [...this.#services];
  }

  public getAllServicesWithType(type: string): TranslateService[] {
    return this.getAllServices().filter((service) => service.type === type);
  }

  public getServiceNameByID(id: string): string {
    return `Vietnamese Dictionary`;
  }

  public getAllServiceNames(): string[] {
    return this.getAllServices().map((service) =>
      this.getServiceNameByID(service.id),
    );
  }

  public getAllServiceNamesWithType(type: string): string[] {
    return this.getAllServicesWithType(type).map((service) =>
      this.getServiceNameByID(service.id),
    );
  }

  public getUnconfiguredServiceIds(): Set<string> {
    return new Set();
  }

  public async runTranslationTask(
    task?: any,
    options: any = {},
  ): Promise<boolean> {
    return false;
  }
}

export const services = new TranslationServices();
