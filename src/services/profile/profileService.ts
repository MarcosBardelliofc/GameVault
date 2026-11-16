import { Profile } from '../../types';

export interface ProfileService { update(profile: Profile, values: Partial<Profile>): Promise<Profile>; }
export const localProfileService: ProfileService = { async update(profile, values) { return { ...profile, ...values }; } };
