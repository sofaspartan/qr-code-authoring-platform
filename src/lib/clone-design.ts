import type { QRDesign } from '@/types'

export function cloneDesign(design: QRDesign): QRDesign {
  return JSON.parse(JSON.stringify(design)) as QRDesign
}
