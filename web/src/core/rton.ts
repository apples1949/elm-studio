/**
 * RTON (Reflection Template Object Notation) decoder / encoder.
 *
 * PvZ2 stores compiled level definitions and player profiles as RTON: a compact
 * binary JSON used by PopCap's engine.  This is a TypeScript port of the
 * reference decoder from Twinning (twinstar6980/Twinning,
 * module/script/src/support/popcap/reflection_object_notation/decode_lenient.ts),
 * which is MIT licensed — see THIRD_PARTY_NOTICES.md.
 *
 * File layout:
 *   u32  magic   "RTON" (little endian 0x4E4F5452)
 *   u32  version (1)
 *   unit root    (normally an object, type 0x85)
 *   u32  done    "DONE"  (0x454E4F44)
 */

export class RtonError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RtonError';
  }
}

const MAGIC = 0x4e4f5452; // "RTON"
const DONE = 0x454e4f44; // "DONE"

/** Type identifiers used by RTON units. */
export const enum RtonType {
  False = 0x00,
  True = 0x01,
  Int8 = 0x08,
  Int8Zero = 0x09,
  UInt8 = 0x0a,
  UInt8Zero = 0x0b,
  Int16 = 0x10,
  Int16Zero = 0x11,
  UInt16 = 0x12,
  UInt16Zero = 0x13,
  Int32 = 0x20,
  Int32Zero = 0x21,
  Float32 = 0x22,
  Float32Zero = 0x23,
  VarIntUnsigned32 = 0x24,
  VarIntSigned32 = 0x25,
  UInt32 = 0x26,
  UInt32Zero = 0x27,
  VarIntUnsigned32b = 0x28,
  Int64 = 0x40,
  Int64Zero = 0x41,
  Float64 = 0x42,
  Float64Zero = 0x43,
  VarIntUnsigned64 = 0x44,
  VarIntSigned64 = 0x45,
  UInt64 = 0x46,
  UInt64Zero = 0x47,
  VarIntUnsigned64b = 0x48,
  String = 0x81,
  UnicodeString = 0x82,
  Reference = 0x83,
  ReferenceNull = 0x84,
  Object = 0x85,
  Array = 0x86,
  StringIndexed = 0x90,
  StringIndex = 0x91,
  UnicodeStringIndexed = 0x92,
  UnicodeStringIndex = 0x93,
}

const ARRAY_BEGIN = 0xfd;
const ARRAY_END = 0xfe;
const OBJECT_END = 0xff;

class Reader {
  private readonly view: DataView;
  private offset = 0;

  constructor(private readonly bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }

  get position(): number {
    return this.offset;
  }

  get remaining(): number {
    return this.bytes.length - this.offset;
  }

  private need(count: number): void {
    if (this.offset + count > this.bytes.length) {
      throw new RtonError(
        `RTON 数据在 0x${this.offset.toString(16)} 处意外结束（需要 ${count} 字节，剩余 ${this.remaining}）`,
      );
    }
  }

  u8(): number {
    this.need(1);
    return this.view.getUint8(this.offset++);
  }

  i8(): number {
    this.need(1);
    return this.view.getInt8(this.offset++);
  }

  u16(): number {
    this.need(2);
    const v = this.view.getUint16(this.offset, true);
    this.offset += 2;
    return v;
  }

  i16(): number {
    this.need(2);
    const v = this.view.getInt16(this.offset, true);
    this.offset += 2;
    return v;
  }

  u32(): number {
    this.need(4);
    const v = this.view.getUint32(this.offset, true);
    this.offset += 4;
    return v;
  }

  i32(): number {
    this.need(4);
    const v = this.view.getInt32(this.offset, true);
    this.offset += 4;
    return v;
  }

  u64(): number {
    this.need(8);
    const v = this.view.getBigUint64(this.offset, true);
    this.offset += 8;
    return Number(v);
  }

  i64(): number {
    this.need(8);
    const v = this.view.getBigInt64(this.offset, true);
    this.offset += 8;
    return Number(v);
  }

  f32(): number {
    this.need(4);
    const v = this.view.getFloat32(this.offset, true);
    this.offset += 4;
    return v;
  }

  f64(): number {
    this.need(8);
    const v = this.view.getFloat64(this.offset, true);
    this.offset += 8;
    return v;
  }

  /** Protobuf-style LEB128 unsigned integer (same algorithm as the reference). */
  varintUnsigned(): number {
    let value = 0;
    let shift = 0;
    for (; shift < 64; shift += 7) {
      const byte = this.u8();
      if ((byte & 0x80) !== 0) {
        value += (byte & 0x7f) * 2 ** shift;
      } else {
        value += byte * 2 ** shift;
        break;
      }
    }
    return value;
  }

  /** Zig-zag encoded signed integer. */
  varintSigned(): number {
    const raw = this.varintUnsigned();
    return raw % 2 === 0 ? raw / 2 : -(raw + 1) / 2;
  }

  utf8String(byteLength: number): string {
    this.need(byteLength);
    const slice = this.bytes.subarray(this.offset, this.offset + byteLength);
    this.offset += byteLength;
    return new TextDecoder('utf-8').decode(slice);
  }

  /** Byte-per-character string ("eascii" in the reference implementation). */
  easciiString(length: number): string {
    this.need(length);
    let out = '';
    for (let i = 0; i < length; i += 1) out += String.fromCodePoint(this.bytes[this.offset + i]);
    this.offset += length;
    return out;
  }
}

export interface RtonDecodeOptions {
  /** Treat "native" strings as UTF-8 instead of one-byte characters. */
  nativeUtf8?: boolean;
  /** Maximum nesting depth (guards against corrupt data). */
  maxDepth?: number;
}

export function isRton(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x54 &&
    bytes[2] === 0x4f &&
    bytes[3] === 0x4e
  );
}

export function isZlib(bytes: Uint8Array): boolean {
  return bytes.length > 2 && bytes[0] === 0x78 && (bytes[1] === 0x01 || bytes[1] === 0x9c || bytes[1] === 0xda);
}

class Decoder {
  private readonly nativeStrings: string[] = [];
  private readonly unicodeStrings: string[] = [];

  constructor(
    private readonly reader: Reader,
    private readonly options: Required<RtonDecodeOptions>,
  ) {}

  private readString(byteLength: number): string {
    return this.options.nativeUtf8
      ? this.reader.utf8String(byteLength)
      : this.reader.easciiString(byteLength);
  }

  private readUnicodeString(): string {
    const length = this.reader.varintUnsigned();
    const size = this.reader.varintUnsigned();
    // `size` is the byte length; `length` is the code point count.
    const start = this.reader.position;
    const value = this.reader.utf8String(size);
    const consumed = this.reader.position - start;
    if (consumed !== size) {
      throw new RtonError(`RTON 字符串长度不一致：声明 ${size} 字节，实际 ${consumed}`);
    }
    void length;
    return value;
  }

  private readReference(): string {
    const kind = this.reader.u8();
    if (kind === 0x00) return 'RTID(0)';
    if (kind === 0x02) {
      const sheet = this.readUnicodeString();
      const middle = this.reader.varintUnsigned();
      const first = this.reader.varintUnsigned();
      const last = this.reader.u32();
      return `RTID(${first}.${middle}.${last}@${sheet})`;
    }
    if (kind === 0x03) {
      const sheet = this.readUnicodeString();
      const alias = this.readUnicodeString();
      return `RTID(${alias}@${sheet})`;
    }
    throw new RtonError(
      `RTON 引用类型无效：0x${kind.toString(16)} @0x${this.reader.position.toString(16)}`,
    );
  }

  private readUnicodeStringWithLength(): string {
    // 0x82/0x92 encode (code point length, byte size, utf-8 bytes)
    const length = this.reader.varintUnsigned();
    const size = this.reader.varintUnsigned();
    const start = this.reader.position;
    const value = this.reader.utf8String(size);
    if (this.reader.position - start !== size) {
      throw new RtonError(`RTON 字符串长度不一致（期望 ${size}，实际 ${this.reader.position - start}）`);
    }
    void length;
    return value;
  }

  unit(type: number, depth: number): unknown {
    if (depth > this.options.maxDepth) throw new RtonError('RTON 嵌套层级过深');
    const r = this.reader;
    switch (type) {
      case RtonType.False:
        return false;
      case RtonType.True:
        return true;
      case RtonType.Int8:
        return r.i8();
      case RtonType.Int8Zero:
        return 0;
      case RtonType.UInt8:
        return r.u8();
      case RtonType.UInt8Zero:
        return 0;
      case RtonType.Int16:
        return r.i16();
      case RtonType.Int16Zero:
        return 0;
      case RtonType.UInt16:
        return r.u16();
      case RtonType.UInt16Zero:
        return 0;
      case RtonType.Int32:
        return r.i32();
      case RtonType.Int32Zero:
        return 0;
      case RtonType.UInt32:
        return r.u32();
      case RtonType.UInt32Zero:
        return 0;
      case RtonType.Int64:
        return r.i64();
      case RtonType.Int64Zero:
        return 0;
      case RtonType.UInt64:
        return r.u64();
      case RtonType.UInt64Zero:
        return 0;
      case RtonType.Float32:
        return r.f32();
      case RtonType.Float32Zero:
        return 0;
      case RtonType.Float64:
        return r.f64();
      case RtonType.Float64Zero:
        return 0;
      case RtonType.VarIntUnsigned32:
      case RtonType.VarIntUnsigned32b:
      case RtonType.VarIntUnsigned64:
      case RtonType.VarIntUnsigned64b:
        return r.varintUnsigned();
      case RtonType.VarIntSigned32:
      case RtonType.VarIntSigned64:
        return r.varintSigned();
      case RtonType.String: {
        const value = this.readString(r.varintUnsigned());
        return value;
      }
      case RtonType.StringIndexed: {
        const value = this.readString(r.varintUnsigned());
        this.nativeStrings.push(value);
        return value;
      }
      case RtonType.StringIndex: {
        const index = r.varintUnsigned();
        if (index >= this.nativeStrings.length) throw new RtonError(`RTON 字符串索引越界：${index}`);
        return this.nativeStrings[index];
      }
      case RtonType.UnicodeString: {
        const value = this.readUnicodeStringWithLength();
        return value;
      }
      case RtonType.UnicodeStringIndexed: {
        const value = this.readUnicodeStringWithLength();
        this.unicodeStrings.push(value);
        return value;
      }
      case RtonType.UnicodeStringIndex: {
        const index = r.varintUnsigned();
        if (index >= this.unicodeStrings.length) throw new RtonError(`RTON unicode 字符串索引越界：${index}`);
        return this.unicodeStrings[index];
      }
      case RtonType.Reference:
        return this.readReference();
      case RtonType.ReferenceNull:
        return 'RTID(0)';
      case RtonType.Array: {
        const marker = r.u8();
        if (marker !== ARRAY_BEGIN) {
          throw new RtonError(`RTON 数组起始标记无效：0x${marker.toString(16)}`);
        }
        const size = r.varintUnsigned();
        const out: unknown[] = [];
        for (;;) {
          const typeId = r.u8();
          if (typeId === ARRAY_END) break;
          if (out.length > size + 1024) throw new RtonError('RTON 数组元素数量异常');
          out.push(this.unit(typeId, depth + 1));
        }
        return out;
      }
      case RtonType.Object: {
        const out: Record<string, unknown> = {};
        for (;;) {
          const keyType = r.u8();
          if (keyType === OBJECT_END) break;
          const key = this.unit(keyType, depth + 1);
          const valueType = r.u8();
          const value = this.unit(valueType, depth + 1);
          out[String(key)] = value;
        }
        return out;
      }
      default:
        throw new RtonError(
          `RTON 类型标识无效：0x${type.toString(16)} @0x${r.position.toString(16)}`,
        );
    }
  }
}

export interface RtonDocument {
  value: unknown;
  version: number;
}

/** Decode a raw RTON byte buffer. Throws {@link RtonError} on malformed data. */
export function decodeRton(bytes: Uint8Array, options: RtonDecodeOptions = {}): RtonDocument {
  if (!isRton(bytes)) {
    const head = Array.from(bytes.slice(0, 8))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join(' ');
    throw new RtonError(`不是 RTON 文件（文件头: ${head}）`);
  }
  const reader = new Reader(bytes);
  const magic = reader.u32();
  if (magic !== MAGIC) throw new RtonError('RTON 魔数无效');
  const version = reader.u32();
  const decoder = new Decoder(reader, {
    nativeUtf8: options.nativeUtf8 ?? false,
    maxDepth: options.maxDepth ?? 256,
  });
  const rootType = reader.u8();
  const value = decoder.unit(rootType, 0);
  const done = reader.u32();
  if (done !== DONE) {
    throw new RtonError(
      `RTON 结尾标记无效（可能是截断或加密文件）@0x${reader.position.toString(16)}`,
    );
  }
  return { value, version };
}

/* -------------------------------------------------------------------------- */
/* Encoder — used for round-trip tests and the optional ".rton" export.        */
/* -------------------------------------------------------------------------- */

class Writer {
  private buf = new Uint8Array(64 * 1024);
  private len = 0;

  private ensure(extra: number): void {
    if (this.len + extra <= this.buf.length) return;
    let size = this.buf.length * 2;
    while (size < this.len + extra) size *= 2;
    const next = new Uint8Array(size);
    next.set(this.buf.subarray(0, this.len));
    this.buf = next;
  }

  u8(v: number): void {
    this.ensure(1);
    this.buf[this.len++] = v & 0xff;
  }

  bytes(v: Uint8Array): void {
    this.ensure(v.length);
    this.buf.set(v, this.len);
    this.len += v.length;
  }

  u32(v: number): void {
    this.ensure(4);
    new DataView(this.buf.buffer).setUint32(this.len, v >>> 0, true);
    this.len += 4;
  }

  f64(v: number): void {
    this.ensure(8);
    new DataView(this.buf.buffer).setFloat64(this.len, v, true);
    this.len += 8;
  }

  varint(v: number): void {
    let value = Math.floor(v);
    if (value < 0) throw new RtonError('varint 不能为负');
    do {
      let byte = value % 128;
      value = Math.floor(value / 128);
      if (value > 0) byte |= 0x80;
      this.u8(byte);
    } while (value > 0);
  }

  varintSigned(v: number): void {
    const zig = v >= 0 ? v * 2 : -v * 2 - 1;
    this.varint(zig);
  }

  utf8(text: string): void {
    this.bytes(new TextEncoder().encode(text));
  }

  finish(): Uint8Array {
    return this.buf.slice(0, this.len);
  }
}

const RTID_PATTERN = /^RTID\((.*)@(.*)\)$/;

/**
 * Encode a JS value as RTON.
 *
 * Strings of the form `RTID(alias@sheet)` become proper reference units, which
 * is what the game expects for object references.
 */
export function encodeRton(value: unknown): Uint8Array {
  const w = new Writer();
  const nativeStrings: string[] = [];
  w.u32(MAGIC);
  w.u32(1);

  const writeUnit = (v: unknown): void => {
    if (typeof v === 'boolean') {
      w.u8(v ? 0x01 : 0x00);
      return;
    }
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) throw new RtonError('RTON 不支持 NaN/Infinity');
      if (Number.isInteger(v)) {
        w.u8(0x45); // signed 64-bit varint
        w.varintSigned(v);
      } else {
        w.u8(0x42); // float64
        w.f64(v);
      }
      return;
    }
    if (typeof v === 'string') {
      const ref = RTID_PATTERN.exec(v);
      if (ref) {
        w.u8(0x83); // reference
        w.u8(0x03); // alias@sheet
        writeUnicodeString(ref[2]);
        writeUnicodeString(ref[1]);
        return;
      }
      // Non-ASCII text must use the unicode string unit: the "native" string
      // unit is one byte per character in game files.
      if (/[^\x00-\x7f]/.test(v)) {
        w.u8(0x82);
        writeUnicodeString(v);
        return;
      }
      // Strings are indexed so repeated keys cost one varint.
      const existing = nativeStrings.indexOf(v);
      if (existing >= 0) {
        w.u8(0x91);
        w.varint(existing);
      } else {
        nativeStrings.push(v);
        w.u8(0x90);
        const encoded = new TextEncoder().encode(v);
        w.varint(encoded.length);
        w.bytes(encoded);
      }
      return;
    }
    if (Array.isArray(v)) {
      w.u8(0x86);
      w.u8(0xfd);
      w.varint(v.length);
      for (const item of v) writeUnit(item);
      w.u8(0xfe);
      return;
    }
    if (v && typeof v === 'object') {
      w.u8(0x85);
      for (const [key, item] of Object.entries(v as Record<string, unknown>)) {
        if (item === undefined) continue;
        writeKey(key);
        writeUnit(item);
      }
      w.u8(0xff);
      return;
    }
    if (v === null) {
      // JSON null has no exact counterpart; PvZ uses an empty object for it.
      w.u8(0x85);
      w.u8(0xff);
      return;
    }
    throw new RtonError(`无法编码的值类型: ${typeof v}`);
  };

  const writeUnicodeString = (text: string): void => {
    const encoded = new TextEncoder().encode(text);
    w.varint(Array.from(text).length);
    w.varint(encoded.length);
    w.bytes(encoded);
  };

  const writeKey = (key: string): void => {
    // Object keys: reuse the string index so the game reads them like PvZ does.
    const existing = nativeStrings.indexOf(key);
    if (existing >= 0) {
      w.u8(0x91);
      w.varint(existing);
    } else {
      nativeStrings.push(key);
      w.u8(0x90);
      const encoded = new TextEncoder().encode(key);
      w.varint(encoded.length);
      w.bytes(encoded);
    }
  };

  writeUnit(value);
  w.u32(DONE);
  return w.finish();
}
