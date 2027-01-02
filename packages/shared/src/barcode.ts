const EAN13_L = [
  "0001101",
  "0011001",
  "0010011",
  "0111101",
  "0100011",
  "0110001",
  "0101111",
  "0111011",
  "0110111",
  "0001011",
] as const;

const EAN13_G = [
  "0100111",
  "0110011",
  "0011011",
  "0100001",
  "0011101",
  "0111001",
  "0000101",
  "0010001",
  "0001001",
  "0010111",
] as const;

const EAN13_R = [
  "1110010",
  "1100110",
  "1101100",
  "1000010",
  "1011100",
  "1001110",
  "1010000",
  "1000100",
  "1001000",
  "1110100",
] as const;

const EAN13_PARITY = [
  "LLLLLL",
  "LLGLGG",
  "LLGGLG",
  "LLGGGL",
  "LGLLGG",
  "LGGLLG",
  "LGGGLL",
  "LGLGLG",
  "LGLGGL",
  "LGGLGL",
] as const;

const CODE128_PATTERNS = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112",
] as const;

export interface BarcodeBar {
  x: number;
  width: number;
  tall?: boolean;
}

export interface EncodedBarcode {
  format: "EAN13" | "CODE128";
  value: string;
  totalWidth: number;
  bars: BarcodeBar[];
}

export function computeEan13CheckDigit(first12: string): number {
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    const digit = Number(first12[i]);
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  return (10 - (sum % 10)) % 10;
}

export function isValidEan13(code: string): boolean {
  if (!/^\d{13}$/.test(code)) return false;
  return computeEan13CheckDigit(code.slice(0, 12)) === Number(code[12]);
}

export function generateEan13Barcode(existing?: Iterable<string | null | undefined>): string {
  const taken = new Set<string>();
  if (existing) {
    for (const item of existing) {
      if (item) taken.add(item.trim());
    }
  }

  for (let attempt = 0; attempt < 50; attempt += 1) {
    // Prefix 200 is reserved by GS1 for internal store-generated barcodes.
    let body = "200";
    for (let i = 0; i < 9; i += 1) {
      body += Math.floor(Math.random() * 10).toString();
    }
    const candidate = `${body}${computeEan13CheckDigit(body)}`;
    if (!taken.has(candidate)) {
      return candidate;
    }
  }

  // Fallback using timestamp digits
  const ts = Date.now().toString().slice(-9).padStart(9, "0");
  const body = `200${ts}`;
  return `${body}${computeEan13CheckDigit(body)}`;
}

function encodeBitsToBars(bits: string, isGuard?: (index: number) => boolean): BarcodeBar[] {
  const bars: BarcodeBar[] = [];
  let i = 0;
  while (i < bits.length) {
    if (bits[i] === "1") {
      const start = i;
      const tall = isGuard ? isGuard(start) : false;
      while (i < bits.length && bits[i] === "1") {
        i += 1;
      }
      bars.push({ x: start, width: i - start, tall });
    } else {
      i += 1;
    }
  }
  return bars;
}

function encodeEan13(value: string): EncodedBarcode {
  const first = Number(value[0]);
  const parity = EAN13_PARITY[first];
  let bits = "101"; // Start guard (0..2)

  for (let i = 1; i <= 6; i += 1) {
    const digit = Number(value[i]);
    bits += parity[i - 1] === "L" ? EAN13_L[digit] : EAN13_G[digit];
  }

  bits += "01010"; // Center guard (45..49)

  for (let i = 7; i <= 12; i += 1) {
    const digit = Number(value[i]);
    bits += EAN13_R[digit];
  }

  bits += "101"; // End guard (92..94)

  const bars = encodeBitsToBars(
    bits,
    (idx) => idx < 3 || (idx >= 45 && idx < 50) || idx >= 92
  );

  return {
    format: "EAN13",
    value,
    totalWidth: bits.length,
    bars,
  };
}

function encodeCode128B(rawValue: string): EncodedBarcode {
  const values: number[] = [104]; // Start Code B
  for (let i = 0; i < rawValue.length; i += 1) {
    const code = rawValue.charCodeAt(i);
    if (code >= 32 && code <= 126) {
      values.push(code - 32);
    }
  }

  let checksum = values[0];
  for (let i = 1; i < values.length; i += 1) {
    checksum += values[i] * i;
  }
  values.push(checksum % 103);
  values.push(106); // Stop

  const bars: BarcodeBar[] = [];
  let cursor = 0;
  for (const val of values) {
    const pattern = CODE128_PATTERNS[val];
    for (let j = 0; j < pattern.length; j += 1) {
      const width = Number(pattern[j]);
      if (j % 2 === 0) {
        bars.push({ x: cursor, width });
      }
      cursor += width;
    }
  }

  return {
    format: "CODE128",
    value: rawValue,
    totalWidth: cursor,
    bars,
  };
}

export function encodeBarcode(rawValue: string): EncodedBarcode | null {
  const value = rawValue.trim();
  if (!value) return null;
  if (isValidEan13(value)) {
    return encodeEan13(value);
  }
  return encodeCode128B(value);
}
