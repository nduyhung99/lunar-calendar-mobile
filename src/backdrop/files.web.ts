import { prepareBackdrop } from './photo';
import type { BackdropAsset, BackdropScope } from './scopes';

export function resolvePhoto(_scope: BackdropScope, uri: string | null) {
  return uri?.startsWith('data:image/jpeg;base64,') ? uri : null;
}

export function discardPhoto(_scope: BackdropScope, _uri: string | null) {}

export async function createPhoto(_scope: BackdropScope, asset: BackdropAsset) {
  const image = await prepareBackdrop(asset, true);
  if (!image.base64) throw new Error('Calendar background could not be converted to JPEG');
  return `data:image/jpeg;base64,${image.base64}`;
}
