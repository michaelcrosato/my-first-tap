// The same coordinate system for the model, the report and the volunteer.
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';

// Use the image header, never the extension, to check the coordinate system.
// The JPEG frame can follow several variable-length metadata segments.
export function imageSize(bytes) {
  if (bytes.length >= 33 && bytes.subarray(0,16).equals(Buffer.from('89504e470d0a1a0a0000000d49484452','hex'))) {
    return {width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)};
  }
  if (bytes[0] === 255 && bytes[1] === 216) {
    let at = 2;
    while (bytes[at++] === 255) {
      while (bytes[at] === 255) at++;
      const tag = bytes[at++];
      if (!tag || tag === 0xda || tag === 0xd9 || at+2 > bytes.length) break;
      if (tag === 1 || (tag >= 0xd0 && tag <= 0xd7)) continue;
      const length = bytes.readUInt16BE(at);
      if (length < 2 || at + length > bytes.length) break;
      if (length >= 8 && tag >= 0xc0 && tag <= 0xcf && ![0xc4,0xc8,0xcc].includes(tag)) {
        return {width:bytes.readUInt16BE(at+5),height:bytes.readUInt16BE(at+3)};
      }
      at += length;
    }
  }
  throw Error('Cannot read the picture size. Supply a PNG or JPEG.');
}

// Only the promise gallery also allows a WebP picture. Its screenshots
// have no tap coordinates to check against the study.
export function readImage(directory, file, screen) {
  if (isAbsolute(file) || file.includes(':') || (sep === '/' && file.includes('\\'))) {
    throw Error('Pictures must be local files beside the study or in its folders.');
  }
  const base = realpathSync(directory);
  const real = realpathSync(resolve(base,file));
  const name = relative(base,real);
  if (name === '..' || name.startsWith('..'+sep) || isAbsolute(name) || !statSync(real).isFile()) {
    throw Error('Keep each picture inside the ' + (screen ? 'study' : 'review') + ' folder.');
  }
  const bytes = readFileSync(real);
  if (!screen && bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP') {
    return {bytes, mime:'webp'};
  }
  const {width,height} = imageSize(bytes);
  if (!width || !height || (screen && (width !== screen.width || height !== screen.height))) {
    throw Error('The picture for ' + (screen?.id ?? file) + ' is ' + width + ' × ' + height + ' pixels. Check the study dimensions.');
  }
  return {bytes, mime:bytes[0] === 255 ? 'jpeg' : 'png'};
}

export function imageUrl(directory, file, screen) {
  const {bytes,mime} = readImage(directory,file,screen);
  return 'data:image/' + mime + ';base64,' + bytes.toString('base64');
}
