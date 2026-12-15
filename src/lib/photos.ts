import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import type { Shot } from './items';

/** Long side of a saved photo. Sharp on the website and the POS, and quick to upload on store Wi-Fi. */
const MAX_SIDE = 1600;

/** Shrinks a photo before upload so ten photos go up in seconds instead of a minute. */
export async function prepare(shot: Shot): Promise<Shot> {
  try {
    const context = ImageManipulator.manipulate(shot.uri);
    const landscape = (shot.width ?? 0) >= (shot.height ?? 0);
    const big = Math.max(shot.width ?? 0, shot.height ?? 0) > MAX_SIDE;
    if (big) context.resize(landscape ? { width: MAX_SIDE } : { height: MAX_SIDE });
    const image = await context.renderAsync();
    const saved = await image.saveAsync({ compress: 0.82, format: SaveFormat.JPEG });
    return { uri: saved.uri, width: saved.width, height: saved.height };
  } catch {
    return shot; // send the original rather than fail
  }
}

/** Photos the employee already has on the phone. */
export async function pickFromLibrary(limit: number): Promise<Shot[]> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    quality: 1,
  });
  if (res.canceled) return [];
  return res.assets.map((a) => ({ uri: a.uri, width: a.width, height: a.height }));
}
