import jsQR from 'jsqr'
import { PNG } from 'pngjs'
import { expect, type Locator } from '@playwright/test'

/** Reads the QR code as it is drawn on screen, the way a phone camera would, and returns its text. */
export async function scanQr(image: Locator): Promise<string> {
  let text = ''
  // Retried because the image may still be loading.
  await expect(async () => {
    const { data, width, height } = PNG.sync.read(await image.screenshot())
    text = jsQR(new Uint8ClampedArray(data), width, height)?.data ?? ''
    expect(text, 'text in the QR code').not.toBe('')
  }).toPass({ timeout: 7_000 })
  return text
}
