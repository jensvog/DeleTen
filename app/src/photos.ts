import { Asset, AssetField, MediaType, Query } from 'expo-media-library';
import { Platform } from 'react-native';

import type { Photo } from './session';

export async function loadLibrary(): Promise<Photo[]> {
  const found = await new Query().eq(AssetField.MEDIA_TYPE, MediaType.IMAGE).exeForMetadata();
  return found.map((a) => ({ id: a.id, createdAt: a.creationTime }));
}

/**
 * Moves photos to "Recently Deleted" in the iOS Photos app, where they stay recoverable
 * for up to 30 days. iOS shows its own confirmation; declining it rejects this promise.
 */
export async function moveToTrash(photos: Photo[]): Promise<void> {
  if (Platform.OS !== 'ios') {
    // expo-media-library deletes PERMANENTLY on Android (MediaStore.createDeleteRequest).
    // Before shipping there, add a native module that uses MediaStore.createTrashRequest.
    throw new Error('Moving photos to the trash is not implemented on this platform yet.');
  }
  await Asset.delete(photos.map((p) => new Asset(p.id)));
}
