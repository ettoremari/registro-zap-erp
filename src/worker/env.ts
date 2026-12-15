export type Env = {
  FILES: R2Bucket;
  ASSETS: Fetcher;
  REGISTRO_ZAP_PREFIX?: string;
  CORS_ORIGIN?: string;
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
};

export type RegistroZapRecord = {
  id: string;
  sourceKey: string;
  folderName: string;
  date: string;
  location: string;
  vaccinationLocation: string;
  responsible: string;
  vaccinatorName: string;
  vaccinesPerformed: number | null;
  remainingStock: number | null;
  vaccinationInfo: string;
  photos: string[];
  source: "Registro Zap";
};
