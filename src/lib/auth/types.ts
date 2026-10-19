export interface AccountUser { id: string; email: string; confirmed: boolean }
export interface ClaimPreview {
  profiles: { handle: string; displayName: string }[];
  assetCount: number;
  alreadyClaimed: boolean;
}
