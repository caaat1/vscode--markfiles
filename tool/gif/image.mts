import { decode } from 'fast-png'

type GifImage = Readonly<{ height: number; rgba: Uint8Array; width: number }>

const rgbChannelCount = 3

const rgbaChannelCount = 4

const opaqueAlpha = 255

function readGifImage(png: Uint8Array): GifImage {
  const { channels, data, height, width } = decode(png)
  const pixelCount = width * height
  const rgba = new Uint8Array(pixelCount * rgbaChannelCount)
  rgba.fill(opaqueAlpha)
  for (let pixel = 0; pixel < pixelCount; pixel += 1) {
    const source = pixel * channels
    rgba.set(
      data.subarray(source, source + rgbChannelCount),
      pixel * rgbaChannelCount
    )
  }
  return { height, rgba, width }
}

export { type GifImage, readGifImage, rgbaChannelCount }
