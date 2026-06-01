declare module "luxon" {
  export class DateTime {
    static fromISO(
      text: string,
      options?: { zone?: string }
    ): DateTime;
    readonly isValid: boolean;
    readonly hour: number;
    readonly minute: number;
    setZone(zone: string): DateTime;
  }

  export class IANAZone {
    static isValidZone(zone: string): boolean;
  }
}
