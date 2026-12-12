import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export type PickResult =
  | { status: 'ok'; uri: string; width: number; height: number }
  | { status: 'canceled' }
  | { status: 'denied'; canAskAgain: boolean };

const MAX_SIDE = 1024;
const MAX_BASE64_CHARS = 4_000_000; // server body limit is ~6 MB of JSON

/** Takes a photo (asks for camera permission) or picks one with the system photo picker. */
export async function pickPhoto(source: 'camera' | 'library'): Promise<PickResult> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return { status: 'denied', canAskAgain: perm.canAskAgain };
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, allowsMultipleSelection: false };
  const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.[0]) return { status: 'canceled' };
  const a = result.assets[0];
  return { status: 'ok', uri: a.uri, width: a.width, height: a.height };
}

/**
 * Shrinks the photo before upload (max 1024 px on the long side, JPEG). Smaller uploads are
 * faster, use less of the free quota's token budget, and never leave the original at full size.
 * Nothing is written anywhere but the temporary cache; the original is not uploaded.
 */
export async function compressForUpload(photo: { uri: string; width: number; height: number }) {
  for (const quality of [0.7, 0.5, 0.35]) {
    const ctx = ImageManipulator.manipulate(photo.uri);
    if (Math.max(photo.width, photo.height) > MAX_SIDE) {
      ctx.resize(photo.width >= photo.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
    }
    const ref = await ctx.renderAsync();
    const out = await ref.saveAsync({ format: SaveFormat.JPEG, compress: quality, base64: true });
    if (out.base64 && out.base64.length <= MAX_BASE64_CHARS) {
      return { base64: out.base64, mimeType: 'image/jpeg' as const, width: out.width, height: out.height };
    }
  }
  throw new Error('Image is too large to upload');
}
