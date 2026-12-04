import type { ImagePickerAsset } from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export async function prepareBackdrop(asset: ImagePickerAsset, base64 = false) {
  const limit = base64 ? 850 : 1152;
  const context = ImageManipulator.manipulate(asset.uri);
  try {
    if (Math.max(asset.width, asset.height) > limit) {
      context.resize(asset.width >= asset.height ? { width: limit } : { height: limit });
    }
    const image = await context.renderAsync();
    try {
      return await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.76, base64 });
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}
