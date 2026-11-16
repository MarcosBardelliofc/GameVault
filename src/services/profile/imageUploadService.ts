export type ImageKind = 'avatar' | 'banner';
export type ImageSelection = { uri: string; kind: ImageKind; width?: number; height?: number };

export interface ImageUploadService { save(selection: ImageSelection): Promise<ImageSelection>; }
export const localImageUploadService: ImageUploadService = { async save(selection) { return selection; } };
