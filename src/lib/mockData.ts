import type { CreatorProfile } from './types';
import { alex } from './fixture-alex';
import { sarah } from './fixture-sarah';
import { kavinsky } from './fixture-kavinsky';
import { bloom } from './fixture-bloom';

export const FLAGSHIP_PROFILES: Record<string, CreatorProfile> = { alex, sarah, kavinsky, bloom };
export { MOCK_ANALYTICS } from './analyticsFixture';
