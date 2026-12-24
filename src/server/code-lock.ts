import { crc32, deflateSync, inflateRawSync } from "node:zlib";
import { LOCK } from "./code-lock-art";

/* Draws the 3D padlock of the password email with the customer's own code on its rings.
   The picture travels inside the email, so the code never appears in a web address. */

function chunk(type: string, body: Buffer) {
  const head = Buffer.from(type, "latin1");
  const out = Buffer.alloc(12 + body.length);
  out.writeUInt32BE(body.length, 0);
  head.copy(out, 4);
  body.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([head, body])), 8 + body.length);
  return out;
}

/** A PNG of the open lock showing six digits. */
export function lockPicture(code: string): Buffer {
  if (!/^\d{6}$/.test(code)) throw new Error("Invalid code");
  const { width: W, height: H, cells } = LOCK;
  const art = inflateRawSync(Buffer.from(LOCK.data, "base64"));
  const rows = Buffer.alloc((W + 1) * H); // each line starts with a 0: no filter
  for (let y = 0; y < H; y++) art.copy(rows, y * (W + 1) + 1, y * W, (y + 1) * W);
  let at = W * H;
  cells.forEach(([x, y, w, h], i) => {
    const from = at + Number(code[i]) * w * h;
    for (let j = 0; j < h; j++) art.copy(rows, (y + j) * (W + 1) + 1 + x, from + j * w, from + (j + 1) * w);
    at += 10 * w * h;
  });
  const size = Buffer.alloc(13);
  size.writeUInt32BE(W, 0);
  size.writeUInt32BE(H, 4);
  size.set([8, 3, 0, 0, 0], 8); // 8 bits, palette
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", size),
    chunk("PLTE", Buffer.from(LOCK.palette, "base64")),
    chunk("IDAT", deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
