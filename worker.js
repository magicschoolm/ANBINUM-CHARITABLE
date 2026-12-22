// node_modules/@portable/bytes/dist/internal/uint8Array.js
function isUint8Array(value) {
  return value instanceof Uint8Array || ArrayBuffer.isView(value) && Object.prototype.toString.call(value) === "[object Uint8Array]";
}
function assertUint8Array(value) {
  if (isUint8Array(value)) {
    return value;
  }
  throw new TypeError(`Expected a Uint8Array, got ${describe(value)}.`);
}
function describe(value) {
  if (value === null) {
    return "null";
  }
  if (typeof value !== "object") {
    return typeof value;
  }
  return Object.prototype.toString.call(value).slice(8, -1);
}

// node_modules/@portable/bytes/dist/concat.js
function concat(chunks) {
  let length = 0;
  for (const chunk of chunks) {
    length += assertUint8Array(chunk).length;
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}

// node_modules/@portable/base64/dist/encode.js
function encode(input, options = {}) {
  const { alphabet = "base64", newline = "\r\n", lineLength = false, omitPadding = false } = options;
  assertAlphabet(alphabet);
  assertLineLength(lineLength);
  return toBase64(toBytes(input), { alphabet, omitPadding, lineLength, newline }, 0);
}
var utf8 = new TextEncoder();
function toBytes(input) {
  return typeof input === "string" ? utf8.encode(input) : assertUint8Array(input);
}
var nativeToBase64 = Reflect.get(Uint8Array.prototype, "toBase64");
function toBase64(bytes, settings, column) {
  const { alphabet, omitPadding, lineLength, newline } = settings;
  if (!nativeToBase64 && bytes.length >= smallInput && lineLength !== false && lineLength % 4 === 0 && column % 4 === 0 && newline.length % 2 === 0 && isAscii(newline)) {
    return ascii.decode(encodeCodes(bytes, alphabet, omitPadding, lineLength, newline, column));
  }
  const text = nativeToBase64 ? nativeToBase64.call(bytes, { alphabet, omitPadding }) : encodeFallback(bytes, alphabet, omitPadding);
  return lineLength === false ? text : wrap(text, lineLength, newline, column);
}
function isAscii(text) {
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) > 127) {
      return false;
    }
  }
  return true;
}
var characters = {
  base64: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
  base64url: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
};
var tables = {};
var littleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
function tablesFor(alphabet) {
  const cached = tables[alphabet];
  if (cached) {
    return cached;
  }
  const chars = characters[alphabet];
  const pairCodes = new Uint16Array(4096);
  const pairStrings = [];
  for (let i = 0; i < 4096; i++) {
    const first = chars.charCodeAt(i >> 6);
    const second = chars.charCodeAt(i & 63);
    pairCodes[i] = littleEndian ? first | second << 8 : first << 8 | second;
    pairStrings.push(chars[i >> 6] + chars[i & 63]);
  }
  return tables[alphabet] = { chars, pairCodes, pairStrings };
}
var ascii = new TextDecoder();
var smallInput = 600;
function encodeFallback(bytes, alphabet, omitPadding) {
  if (bytes.length >= smallInput) {
    return ascii.decode(encodeCodes(bytes, alphabet, omitPadding));
  }
  const { chars, pairStrings } = tablesFor(alphabet);
  const whole = bytes.length - bytes.length % 3;
  let text = "";
  for (let i = 0; i < whole; i += 3) {
    const v = bytes[i] << 16 | bytes[i + 1] << 8 | bytes[i + 2];
    text += pairStrings[v >> 12] + pairStrings[v & 4095];
  }
  if (bytes.length - whole === 1) {
    const v = bytes[whole];
    text += chars[v >> 2] + chars[(v & 3) << 4] + (omitPadding ? "" : "==");
  } else if (bytes.length - whole === 2) {
    const v = bytes[whole] << 8 | bytes[whole + 1];
    text += chars[v >> 10] + chars[v >> 4 & 63] + chars[(v & 15) << 2] + (omitPadding ? "" : "=");
  }
  return text;
}
var pair = (first, second) => littleEndian ? first | second << 8 : first << 8 | second;
function encodeCodes(bytes, alphabet, omitPadding, lineLength = 0, newline = "", column = 0) {
  const { chars, pairCodes } = tablesFor(alphabet);
  const length = bytes.length;
  const whole = length - length % 3;
  const rest = length - whole;
  const groups = Math.ceil(length / 3);
  const perLine = lineLength / 4;
  let left = lineLength === 0 ? Infinity : (lineLength - column) / 4;
  const breaks = groups > left ? Math.ceil((groups - left) / perLine) : 0;
  const textLength = whole / 3 * 4 + (rest === 0 ? 0 : omitPadding ? rest + 1 : 4);
  const size = textLength + breaks * newline.length;
  const out = new Uint8Array(size + (size & 1));
  const pairs = new Uint16Array(out.buffer, 0, out.length >> 1);
  const endingPairs = [];
  for (let i = 0; i < newline.length; i += 2) {
    endingPairs.push(pair(newline.charCodeAt(i), newline.charCodeAt(i + 1)));
  }
  let p = 0;
  for (let i = 0; i < whole; i += 3) {
    if (left === 0) {
      for (const ending of endingPairs) {
        pairs[p++] = ending;
      }
      left = perLine;
    }
    const v = bytes[i] << 16 | bytes[i + 1] << 8 | bytes[i + 2];
    pairs[p] = pairCodes[v >> 12];
    pairs[p + 1] = pairCodes[v & 4095];
    p += 2;
    left--;
  }
  let j = p * 2;
  if (rest !== 0 && left === 0) {
    for (let i = 0; i < newline.length; i++) {
      out[j++] = newline.charCodeAt(i);
    }
  }
  if (rest === 1) {
    const v = bytes[whole];
    out[j++] = chars.charCodeAt(v >> 2);
    out[j++] = chars.charCodeAt((v & 3) << 4);
  } else if (rest === 2) {
    const v = bytes[whole] << 8 | bytes[whole + 1];
    out[j++] = chars.charCodeAt(v >> 10);
    out[j++] = chars.charCodeAt(v >> 4 & 63);
    out[j++] = chars.charCodeAt((v & 15) << 2);
  }
  out.fill(61, j, size);
  return out.subarray(0, size);
}
function wrap(text, lineLength, newline, column) {
  const first = lineLength - column;
  if (text.length <= first) {
    return text;
  }
  const lines = [text.slice(0, first)];
  for (let i = first; i < text.length; i += lineLength) {
    lines.push(text.slice(i, i + lineLength));
  }
  return lines.join(newline);
}
function assertAlphabet(alphabet) {
  if (alphabet !== "base64" && alphabet !== "base64url") {
    throw new RangeError(`Unknown alphabet: ${String(alphabet)}. Use 'base64' or 'base64url'.`);
  }
}
function assertLineLength(lineLength) {
  if (lineLength !== false && !(Number.isSafeInteger(lineLength) && Number(lineLength) > 0)) {
    throw new RangeError(`lineLength must be a positive integer or false, got ${String(lineLength)}.`);
  }
}

// node_modules/@portable/errors/dist/errors.js
var brand = Symbol.for("portable.error");
function isBranded(value) {
  return typeof value === "object" && value !== null && Array.isArray(value[brand]);
}
var BaseError = class extends Error {
  /** The class's name, such as `'Compress.MaxBytesError'`, which also becomes `name`. */
  static kind = "BaseError";
  constructor(message, options) {
    super(message, options);
    const kinds = [];
    for (let c = new.target; typeof c === "function"; c = Object.getPrototypeOf(c)) {
      if (Object.hasOwn(c, "kind")) {
        kinds.push(c.kind);
      }
    }
    Object.defineProperty(this, brand, { value: kinds });
    Object.defineProperty(this, "name", { value: kinds[0], writable: true, configurable: true });
  }
  static [Symbol.hasInstance](value) {
    return isBranded(value) && value[brand].includes(this.kind);
  }
};
var InvalidInputError = class extends BaseError {
  static kind = "InvalidInput";
  /** Where in the input the parser found the problem, when it knows. */
  offset;
  constructor(message, options = {}) {
    super(message, options);
    this.offset = options.offset;
  }
};
var TruncatedError = class extends BaseError {
  static kind = "Truncated";
  /** How much input arrived, when the package knows. */
  offset;
  constructor(message, options = {}) {
    super(message, options);
    this.offset = options.offset;
  }
};
var MaxBytesError = class extends BaseError {
  static kind = "MaxBytes";
  maxBytes;
  constructor(options) {
    const { maxBytes, message = `Exceeded maxBytes of ${maxBytes}.`, ...rest } = options;
    super(message, rest);
    this.maxBytes = maxBytes;
  }
};
var ResponseError = class extends BaseError {
  static kind = "Response";
  response;
  body;
  constructor(options) {
    const { response, body, message = `${response.url} answered ${response.status}.`, ...rest } = options;
    super(message, rest);
    this.response = response;
    this.body = body;
  }
  /** The HTTP status of `response`. */
  get status() {
    return this.response.status;
  }
};

// node_modules/@portable/base64/dist/errors.js
var InvalidInputError2 = class extends InvalidInputError {
  static kind = "Base64.InvalidInputError";
};
var TruncatedError2 = class extends TruncatedError {
  static kind = "Base64.TruncatedError";
};

// node_modules/@portable/base64/dist/decode.js
function decode(input, options = {}) {
  const { alphabet = "base64", mode = "loose" } = options;
  const state = createState(alphabet, mode);
  const text = typeof input === "string" ? input : utf82.decode(assertUint8Array(input));
  if (nativeFromBase64 && mode !== "mime") {
    try {
      return nativeFromBase64.call(Uint8Array, text, { alphabet, lastChunkHandling: mode });
    } catch (error) {
      if (!(error instanceof SyntaxError)) {
        throw error;
      }
      decodeChunk(state, text, true);
      throw new InvalidInputError2(error.message, { cause: error });
    }
  }
  return decodeChunk(state, text, true);
}
var utf82 = new TextDecoder();
var nativeFromBase64 = Reflect.get(Uint8Array, "fromBase64");
function table(characters2) {
  const values = new Int8Array(128).fill(-1);
  for (let i = 0; i < characters2.length; i++) {
    values[characters2.charCodeAt(i)] = i % 64;
  }
  return values;
}
var digits = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
var tables2 = {
  base64: table(digits + "+/"),
  base64url: table(digits + "-_"),
  both: table(digits + "+/" + digits + "-_")
};
var isWhitespace = (code) => code === 32 || code === 9 || code === 10 || code === 12 || code === 13;
function createState(alphabet, mode) {
  assertAlphabet(alphabet);
  if (mode !== "loose" && mode !== "strict" && mode !== "mime") {
    throw new RangeError(`Unknown mode: ${String(mode)}. Use 'loose', 'strict' or 'mime'.`);
  }
  return {
    values: mode === "mime" ? tables2.both : tables2[alphabet],
    mime: mode === "mime",
    strict: mode === "strict",
    bits: 0,
    count: 0,
    padding: "none",
    offset: 0
  };
}
function invalid(state, index, problem) {
  throw new InvalidInputError2(`${problem} at index ${state.offset + index}.`);
}
function decodeChunk(state, text, final) {
  const { values, mime, strict } = state;
  let { bits, count, padding } = state;
  const length = text.length;
  let end = length;
  while (end > 0 && text.charCodeAt(end - 1) === 61) {
    end--;
  }
  const out = new Uint8Array(Math.ceil((end + count) / 4) * 3);
  let j = 0;
  let i = 0;
  while (i < length) {
    if (count === 0 && padding === "none") {
      for (; i + 4 <= length; i += 4) {
        const c0 = text.charCodeAt(i);
        const c1 = text.charCodeAt(i + 1);
        const c2 = text.charCodeAt(i + 2);
        const c3 = text.charCodeAt(i + 3);
        if ((c0 | c1 | c2 | c3) > 127) {
          break;
        }
        const v0 = values[c0];
        const v1 = values[c1];
        const v2 = values[c2];
        const v3 = values[c3];
        if ((v0 | v1 | v2 | v3) < 0) {
          break;
        }
        const v = v0 << 18 | v1 << 12 | v2 << 6 | v3;
        out[j] = v >> 16;
        out[j + 1] = v >> 8;
        out[j + 2] = v;
        j += 3;
      }
      if (i >= length) {
        break;
      }
    }
    const code = text.charCodeAt(i);
    const value = code < 128 ? values[code] : -1;
    if (value >= 0) {
      if (padding !== "none") {
        invalid(state, i, "Unexpected character after padding");
      }
      bits = bits << 6 | value;
      if (++count === 4) {
        out[j] = bits >> 16;
        out[j + 1] = bits >> 8;
        out[j + 2] = bits;
        j += 3;
        bits = 0;
        count = 0;
      }
    } else if (code === 61) {
      if (!mime) {
        if (padding === "needsSecond") {
          padding = "done";
        } else if (padding === "done" || count < 2) {
          invalid(state, i, "Unexpected padding");
        } else {
          if (strict && (count === 2 ? bits & 15 : bits & 3) !== 0) {
            invalid(state, i, "Non-zero bits before padding");
          }
          padding = count === 2 ? "needsSecond" : "done";
        }
      }
      if (count === 2) {
        out[j++] = bits >> 4;
      } else if (count === 3) {
        out[j++] = bits >> 10;
        out[j++] = bits >> 2;
      }
      bits = 0;
      count = 0;
    } else if (!mime && !isWhitespace(code)) {
      invalid(state, i, "Invalid character");
    }
    i++;
  }
  if (final && !mime) {
    if (padding === "needsSecond") {
      throw new TruncatedError2("Incomplete padding at the end of the input.");
    }
    if (count > 0 && strict) {
      throw new TruncatedError2("Missing padding at the end of the input.");
    }
    if (count === 1) {
      throw new TruncatedError2("The input ends with a single character of a group.");
    }
  }
  if (final) {
    if (count === 2) {
      out[j++] = bits >> 4;
    } else if (count === 3) {
      out[j++] = bits >> 10;
      out[j++] = bits >> 2;
    }
    bits = 0;
    count = 0;
  }
  state.bits = bits;
  state.count = count;
  state.padding = padding;
  state.offset += length;
  return j === out.length ? out : out.slice(0, j);
}

// node_modules/@portable/web-push/dist/errors.js
var InvalidInputError3 = class extends InvalidInputError {
  static kind = "WebPush.InvalidInputError";
};
var MaxBytesError2 = class extends MaxBytesError {
  static kind = "WebPush.MaxBytesError";
};
var ResponseError2 = class extends ResponseError {
  static kind = "WebPush.ResponseError";
  constructor(options) {
    const { response, body } = options;
    super({
      message: `Push service responded with ${response.status}${body ? `: ${body.slice(0, 200)}` : ""}`,
      ...options
    });
  }
};

// node_modules/@portable/web-push/dist/encrypt.js
var maxPayloadBytes = 3993;
async function encrypt(options) {
  const { subscription, payload, signal } = options;
  signal?.throwIfAborted();
  const { userPublicKey, auth } = readKeys(subscription);
  const plaintext = toBytes2(payload);
  if (plaintext.length > maxPayloadBytes) {
    throw new MaxBytesError2({
      maxBytes: maxPayloadBytes,
      message: `Payload is ${plaintext.length} bytes, more than the ${maxPayloadBytes} bytes Web Push allows`
    });
  }
  const salt = options.salt ? new Uint8Array(assertUint8Array(options.salt)) : crypto.getRandomValues(new Uint8Array(16));
  if (salt.length !== 16) {
    throw new RangeError("salt must be 16 bytes");
  }
  const [userKey, keyPair] = await Promise.all([
    // WebKit imports a point that isn't on the curve, and ECDH with it then fails or returns
    // bits that depend on the server key, so the point is checked here first.
    (isOnCurve(userPublicKey) ? subtle.importKey("raw", userPublicKey, ecdh, false, []) : Promise.reject(new Error("The point is not on the curve"))).catch((cause) => {
      throw new InvalidInputError3("p256dh is not a point on the P-256 curve", { cause });
    }),
    options.keyPair ?? subtle.generateKey(ecdh, false, ["deriveBits"])
  ]);
  const [serverPublicKey, secret] = await Promise.all([
    subtle.exportKey("raw", keyPair.publicKey),
    subtle.deriveBits({ name: "ECDH", public: userKey }, keyPair.privateKey, 256)
  ]);
  const asPublic = new Uint8Array(serverPublicKey);
  const ikm = await hkdf(await subtle.importKey("raw", secret, "HKDF", false, ["deriveBits"]), auth, concat([keyInfo, userPublicKey, asPublic]), 256);
  const prk = await subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  const [cek, nonce] = await Promise.all([
    hkdf(prk, salt, cekInfo, 128),
    hkdf(prk, salt, nonceInfo, 96)
  ]);
  const key = await subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const record = new Uint8Array(plaintext.length + 1);
  record.set(plaintext);
  record[plaintext.length] = 2;
  const ciphertext = await subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, record);
  const body = new Uint8Array(headerLength + ciphertext.byteLength);
  body.set(salt);
  new DataView(body.buffer).setUint32(16, recordSize);
  body[20] = asPublic.length;
  body.set(asPublic, 21);
  body.set(new Uint8Array(ciphertext), headerLength);
  signal?.throwIfAborted();
  return body;
}
function readKeys(subscription) {
  const keys2 = subscription.keys;
  if (!keys2 || keys2.p256dh == null || keys2.auth == null) {
    throw new InvalidInputError3("A payload needs a subscription with p256dh and auth keys");
  }
  const userPublicKey = readKey(keys2.p256dh, "p256dh");
  if (userPublicKey.length !== 65 || userPublicKey[0] !== 4) {
    throw new InvalidInputError3("p256dh must be an uncompressed P-256 public key of 65 bytes");
  }
  const auth = readKey(keys2.auth, "auth");
  if (auth.length !== 16) {
    throw new InvalidInputError3("auth must be 16 bytes");
  }
  return { userPublicKey, auth };
}
function readKey(key, name) {
  if (typeof key !== "string" && !isUint8Array(key)) {
    throw new InvalidInputError3(`${name} must be a base64url string or a Uint8Array`);
  }
  if (isUint8Array(key)) {
    return new Uint8Array(key);
  }
  try {
    return new Uint8Array(decode(key.replaceAll("+", "-").replaceAll("/", "_"), { alphabet: "base64url" }));
  } catch (cause) {
    throw new InvalidInputError3(`${name} is not base64url`, { cause });
  }
}
function toBytes2(payload) {
  if (typeof payload === "string") {
    return utf83.encode(payload);
  }
  if (isUint8Array(payload)) {
    return payload;
  }
  throw new TypeError("payload must be a string or Uint8Array");
}
function hkdf(key, salt, info, bits) {
  return subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, bits);
}
var subtle = crypto.subtle;
var utf83 = new TextEncoder();
var ecdh = { name: "ECDH", namedCurve: "P-256" };
var recordSize = 4096;
var headerLength = 86;
var keyInfo = utf83.encode("WebPush: info\0");
var cekInfo = utf83.encode("Content-Encoding: aes128gcm\0");
var nonceInfo = utf83.encode("Content-Encoding: nonce\0");
var p256 = {
  p: 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn,
  b: 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn
};
function isOnCurve(point) {
  if (point.length !== 65 || point[0] !== 4) {
    return false;
  }
  const x = toBigInt(point.subarray(1, 33));
  const y = toBigInt(point.subarray(33));
  const { p, b } = p256;
  if (x >= p || y >= p) {
    return false;
  }
  return (y * y - (x * x * x - 3n * x + b)) % p === 0n;
}
function toBigInt(bytes) {
  let n = 0n;
  for (const byte of bytes) {
    n = n << 8n | BigInt(byte);
  }
  return n;
}

// node_modules/@portable/timers/dist/Instant.js
function toEpochMilliseconds(instant, name = "now") {
  const epochMilliseconds = instant?.epochMilliseconds;
  let time;
  if (typeof epochMilliseconds === "number") {
    time = epochMilliseconds;
  } else {
    try {
      time = Date.prototype.getTime.call(instant);
    } catch (cause) {
      throw new TypeError(`\`${name}\` must be a Date or an object with \`epochMilliseconds\`.`, {
        cause
      });
    }
  }
  if (!(Math.abs(time) <= 864e13)) {
    throw new RangeError(`\`${name}\` must be a valid Date or instant.`);
  }
  return time;
}
function toDate(instant, name = "now") {
  if (instant === void 0) {
    return /* @__PURE__ */ new Date();
  }
  return new Date(toEpochMilliseconds(instant, name));
}

// node_modules/@portable/web-push/dist/vapid.js
function authorization(audience, vapid, date) {
  if (!vapid) {
    throw new TypeError("vapid is required");
  }
  const { subject, publicKey, privateKey } = vapid;
  assertSubject(subject);
  const now = Math.floor(date.getTime() / 1e3);
  const id = `${audience} ${subject} ${publicKey} ${privateKey}`;
  const cached = tokens.get(id);
  if (cached && now >= cached.issued && now - cached.issued < 60 * 60) {
    return cached.header;
  }
  const header = sign(audience, vapid, now + 12 * 60 * 60);
  header.catch(() => tokens.delete(id));
  tokens.delete(id);
  if (tokens.size >= 64) {
    tokens.delete(tokens.keys().next().value);
  }
  tokens.set(id, { issued: now, header });
  return header;
}
async function sign(audience, vapid, exp) {
  const key = await signingKey(vapid);
  const claims = { aud: audience, exp, sub: vapid.subject };
  const input = `${jwtHeader}.${base64url(utf84.encode(JSON.stringify(claims)))}`;
  const signature = await crypto.subtle.sign(ecdsaSha256, key, utf84.encode(input));
  return `vapid t=${input}.${base64url(new Uint8Array(signature))}, k=${vapid.publicKey}`;
}
function assertSubject(subject) {
  if (typeof subject !== "string") {
    throw new TypeError("vapid.subject must be a string");
  }
  if (/\s/.test(subject)) {
    throw new RangeError("vapid.subject must not contain spaces");
  }
  const url = parseUrl(subject);
  if (url?.protocol !== "mailto:" && url?.protocol !== "https:") {
    throw new RangeError(`vapid.subject must be a mailto: or https: URL, not ${subject}`);
  }
}
function signingKey(vapid) {
  const { publicKey, privateKey } = vapid;
  const id = `${publicKey} ${privateKey}`;
  let key = keys.get(id);
  if (key) {
    return key;
  }
  key = importSigningKey(publicKey, privateKey);
  key.catch(() => keys.delete(id));
  if (keys.size >= 16) {
    keys.delete(keys.keys().next().value);
  }
  keys.set(id, key);
  return key;
}
async function importSigningKey(publicKey, privateKey) {
  const point = readVapidKey(publicKey, "publicKey", 65);
  if (point[0] !== 4) {
    throw new RangeError("vapid.publicKey must be an uncompressed P-256 key");
  }
  const d = readVapidKey(privateKey, "privateKey", 32);
  const jwk = {
    kty: "EC",
    crv: "P-256",
    x: base64url(point.subarray(1, 33)),
    y: base64url(point.subarray(33)),
    d: base64url(d)
  };
  let key;
  let matches;
  try {
    key = await crypto.subtle.importKey("jwk", jwk, ecdsa, false, ["sign"]);
    const verifier = await crypto.subtle.importKey("raw", new Uint8Array(point), ecdsa, false, [
      "verify"
    ]);
    const signature = await crypto.subtle.sign(ecdsaSha256, key, new Uint8Array());
    matches = await crypto.subtle.verify(ecdsaSha256, verifier, signature, new Uint8Array());
  } catch (cause) {
    throw new RangeError("vapid.publicKey and vapid.privateKey are not a P-256 key pair", {
      cause
    });
  }
  if (!matches) {
    throw new RangeError("vapid.publicKey and vapid.privateKey are not a P-256 key pair");
  }
  return key;
}
function readVapidKey(key, name, length) {
  if (typeof key !== "string") {
    throw new TypeError(`vapid.${name} must be a string`);
  }
  if (!/^[\w-]+$/.test(key)) {
    throw new RangeError(`vapid.${name} must be base64url without padding`);
  }
  let bytes;
  try {
    bytes = decode(key, { alphabet: "base64url" });
  } catch (cause) {
    throw new RangeError(`vapid.${name} must be base64url without padding`, { cause });
  }
  if (bytes.length !== length) {
    throw new RangeError(`vapid.${name} must be ${length} bytes`);
  }
  return bytes;
}
var base64url = (bytes) => encode(bytes, { alphabet: "base64url", omitPadding: true });
var utf84 = new TextEncoder();
var ecdsa = { name: "ECDSA", namedCurve: "P-256" };
var ecdsaSha256 = { name: "ECDSA", hash: "SHA-256" };
var jwtHeader = base64url(utf84.encode('{"typ":"JWT","alg":"ES256"}'));
var keys = /* @__PURE__ */ new Map();
var tokens = /* @__PURE__ */ new Map();
function parseUrl(text) {
  try {
    return new URL(text);
  } catch {
    return null;
  }
}

// node_modules/@portable/web-push/dist/send.js
async function toRequest(options) {
  const { subscription, payload, ttl = 2419200, urgency, topic, signal } = options;
  const endpoint = typeof subscription?.endpoint === "string" && parseUrl(subscription.endpoint);
  if (!endpoint || endpoint.protocol !== "https:") {
    throw new InvalidInputError3("The subscription endpoint must be an https: URL");
  }
  if (!Number.isSafeInteger(ttl) || ttl < 0) {
    throw new RangeError("ttl must be a non-negative integer");
  }
  if (urgency !== void 0 && !urgencies.has(urgency)) {
    throw new RangeError(`urgency must be 'very-low', 'low', 'normal' or 'high'`);
  }
  if (topic !== void 0 && !/^[\w-]{1,32}$/.test(topic)) {
    throw new RangeError("topic must be 1 to 32 base64url characters");
  }
  const now = toDate(options.now);
  const headers = new Headers({ ttl: String(ttl) });
  if (urgency) {
    headers.set("urgency", urgency);
  }
  if (topic) {
    headers.set("topic", topic);
  }
  let body;
  if (payload !== void 0) {
    body = await encrypt({ subscription, payload, signal });
    headers.set("content-encoding", "aes128gcm");
    headers.set("content-type", "application/octet-stream");
  }
  headers.set("authorization", await authorization(endpoint.origin, options.vapid, now));
  signal?.throwIfAborted();
  return new Request(endpoint, {
    method: "POST",
    headers,
    body: body ?? null,
    redirect: "manual",
    signal: signal ?? null
  });
}
async function send(options) {
  const request = await toRequest(options);
  const response = await (options.fetch ?? fetch)(request);
  const { status } = response;
  if (response.ok || status === 404 || status === 410) {
    await response.body?.cancel();
    return status === 404 || status === 410 ? { kind: "gone", status } : { kind: "sent", status };
  }
  throw new ResponseError2({ response, body: await response.text() });
}
var urgencies = /* @__PURE__ */ new Set(["very-low", "low", "normal", "high"]);

// worker.txt
var SESSION_DURATION = 1209600;
var MAX_IMAGE_SIZE = 5 * 1024 * 1024;
var IMAGE_TYPES = /* @__PURE__ */ new Set(["image/jpeg", "image/png", "image/webp"]);
var MEMBERSHIP_STATUSES = ["Pending Approval", "Approved", "Rejected"];
var VOLUNTEER_STATUSES = ["Pending", "Approved", "Rejected"];
var TRUSTEE_STATUSES = ["Active", "Inactive", "Approved", "Pending", "Suspended", "Revoked"];
var OCCUPATIONS = ["Student", "Working", "Retired"];
var ACTIVITY_FIELDS = ["title", "category", "activity_date", "location", "description"];
var MEMBERSHIP_FIELDS = ["name", "email", "mobile", "age", "city", "occupation", "photo_url", "status", "public_display"];
var VOLUNTEER_FIELDS = ["full_name", "email", "mobile", "city", "occupation", "preferred_activities", "message"];
var PERSON_TYPE_META = {
  TRUSTEE: { code: "T", category: "Trustee", table: "trustees" },
  MEMBER: { code: "M", category: "Member", table: "membership_applications" },
  VOLUNTEER: { code: "V", category: "Volunteer", table: "volunteers" }
};
var CARD_STATUSES = /* @__PURE__ */ new Set(["active", "revoked", "inactive", "pending", "suspended", "expired"]);
var encoder = new TextEncoder();
var ADMIN_PUSH_TYPES = /* @__PURE__ */ new Set(["volunteer_submission", "membership_submission", "blood_request_submission", "blood_donor_submission"]);
function validatePushSubscription(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "A JSON object is required." };
  if (typeof body.endpoint !== "string" || body.endpoint.length > 2048) return { error: "A valid push endpoint is required." };
  const p256dhKey = body.p256dh ?? body.keys?.p256dh;
  const authKey = body.auth ?? body.keys?.auth;
  let endpoint;
  try {
    endpoint = new URL(body.endpoint);
  } catch {
    return { error: "A valid push endpoint is required." };
  }
  if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password) return { error: "The push endpoint must be a secure HTTPS URL." };
  if (typeof p256dhKey !== "string" || typeof authKey !== "string") return { error: "Push encryption keys are required." };
  try {
    const p256dh = base64FlexibleDecode(p256dhKey);
    const auth = base64FlexibleDecode(authKey);
    if (p256dh.length !== 65 || p256dh[0] !== 4) return { error: "The p256dh key is invalid." };
    if (auth.length !== 16) return { error: "The auth key is invalid." };
  } catch {
    return { error: "Push encryption keys must be valid Base64URL values." };
  }
  return { data: { endpoint: endpoint.href, p256dh: p256dhKey, auth: authKey } };
}
async function removePushSubscription(env, subscriptionId) {
  try {
    await env.DB.prepare("DELETE FROM admin_push_subscriptions WHERE id = ?").bind(subscriptionId).run();
  } catch (error) {
    console.error("Push subscription cleanup error:", error?.name, error?.message);
  }
}
async function notifySubscribedAdmins(env, notificationType, applicantName) {
  if (!ADMIN_PUSH_TYPES.has(notificationType) || !env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY || !env.VAPID_SUBJECT) {
    console.error("Admin push delivery skipped: VAPID configuration is missing.");
    return;
  }
  let subscriptions;
  try {
    const result = await env.DB.prepare(
      "SELECT id, endpoint, p256dh, auth FROM admin_push_subscriptions ORDER BY created_at, id"
    ).all();
    const unique = /* @__PURE__ */ new Map();
    for (const subscription of result.results) unique.set(subscription.endpoint, subscription);
    subscriptions = [...unique.values()];
  } catch (error) {
    console.error("Admin push subscription lookup failed:", error?.name, error?.message);
    return;
  }
  const safeApplicantName = typeof applicantName === "string" ? applicantName.trim().slice(0, 100) : "";
  const payload = JSON.stringify({ type: notificationType, applicantName: safeApplicantName });
  await Promise.allSettled(subscriptions.map(async (row) => {
    try {
      const result = await send({
        subscription: { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
        payload,
        vapid: {
          subject: env.VAPID_SUBJECT,
          publicKey: env.VAPID_PUBLIC_KEY,
          privateKey: env.VAPID_PRIVATE_KEY
        },
        ttl: 60 * 60,
        urgency: "high"
      });
      if (result.kind === "gone") await removePushSubscription(env, row.id);
    } catch (error) {
      const status = Number(error?.status ?? error?.statusCode ?? 0);
      if (status === 404 || status === 410 || error instanceof InvalidInputError3) {
        await removePushSubscription(env, row.id);
      } else {
        console.error("Admin push delivery failed:", error?.name, status || "unknown");
      }
    }
  }));
}
function scheduleAdminNotification(context, env, notificationType, applicantName) {
  const delivery = notifySubscribedAdmins(env, notificationType, applicantName).catch((error) => {
    console.error("Admin push delivery failed:", error?.name, error?.message);
  });
  if (context?.waitUntil) context.waitUntil(delivery);
  else ;
}
function allowedOrigins(env) {
  const configured = (env.FRONTEND_ORIGINS || "https://anbinum.org,https://www.anbinum.org,https://anbinum-charitable-zeta.vercel.app").split(",").map((value) => value.trim()).filter(Boolean);
  return new Set(configured);
}
function isAllowedOrigin(request, env) {
  const origin = request.headers.get("Origin");
  return !origin || allowedOrigins(env).has(origin);
}
function responseHeaders(request, env, extra = {}) {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "Vary": "Origin",
    ...extra
  });
  const origin = request.headers.get("Origin");
  if (origin && allowedOrigins(env).has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
  }
  headers.set("Access-Control-Allow-Credentials", "true");
  return headers;
}
function json(request, env, data, status = 200, extraHeaders = {}) {
  const headers = responseHeaders(request, env, {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders
  });
  return new Response(JSON.stringify(data), { status, headers });
}
function errorJson(request, env, message, status = 400) {
  return json(request, env, { success: false, message }, status);
}
function base64UrlEncode(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function base64FlexibleDecode(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}
async function verifyPassword(password, storedHash) {
  try {
    if (typeof storedHash !== "string") return false;
    const [algorithm, iterationsText, saltText, expectedText] = storedHash.split("$");
    const iterations = Number(iterationsText);
    if (algorithm !== "pbkdf2" || !Number.isInteger(iterations) || iterations < 1 || iterations > 1e6 || !saltText || !expectedText) {
      return false;
    }
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );
    const derived = new Uint8Array(await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: base64FlexibleDecode(saltText),
        iterations,
        hash: "SHA-256"
      },
      key,
      256
    ));
    const expected = base64FlexibleDecode(expectedText);
    if (derived.length !== expected.length) return false;
    let difference = 0;
    for (let index = 0; index < derived.length; index += 1) {
      difference |= derived[index] ^ expected[index];
    }
    return difference === 0;
  } catch {
    return false;
  }
}
async function signSession(payload, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const encodedPayload = base64UrlEncode(encoder.encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(encodedPayload));
  return `${encodedPayload}.${base64UrlEncode(new Uint8Array(signature))}`;
}
async function verifySession(token, secret) {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      base64FlexibleDecode(parts[1]),
      encoder.encode(parts[0])
    );
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(base64FlexibleDecode(parts[0])));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1e3)) return null;
    return payload;
  } catch {
    return null;
  }
}
function getCookie(request, name) {
  const cookieHeader = request.headers.get("Cookie") || "";
  for (const part of cookieHeader.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return value.join("=");
  }
  return null;
}
function sessionCookie(token) {
  return `admin_session=${token}; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=${SESSION_DURATION}`;
}
function clearSessionCookie() {
  return "admin_session=; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=0";
}
async function getAdmin(request, env) {
  if (!env.SESSION_SECRET) return null;
  const token = getCookie(request, "admin_session");
  if (!token) return null;
  const session = await verifySession(token, env.SESSION_SECRET);
  if (!session?.admin_id) return null;
  const admin = await env.DB.prepare(
    "SELECT admin_id, username, role FROM admins WHERE admin_id = ?"
  ).bind(session.admin_id).first();
  if (!admin || admin.role !== "Admin") return null;
  return admin;
}
async function requireAdmin(request, env) {
  return getAdmin(request, env);
}
async function readJson(request) {
  try {
    const value = await request.json();
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return { error: "A JSON object is required." };
    }
    return { data: value };
  } catch {
    return { error: "Request body must contain valid JSON." };
  }
}
function cleanText(value, field, maxLength, required = false) {
  if (typeof value !== "string") return { error: `${field} must be text.` };
  const cleaned = value.trim();
  if (required && !cleaned) return { error: `${field} is required.` };
  if (cleaned.length > maxLength) return { error: `${field} cannot exceed ${maxLength} characters.` };
  return { value: cleaned };
}
function cleanEmail(value) {
  const result = cleanText(value, "email", 254, true);
  if (result.error) return result;
  const email = result.value.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Please provide a valid email address." };
  }
  return { value: email };
}
function validateMembership(body, partial = false, publicSubmission = false) {
  const data = {};
  if (Object.hasOwn(body, "photo_url")) {
    if (publicSubmission && body.photo_url !== "" && body.photo_url != null) {
      return { error: "Profile photo must be uploaded as an image file." };
    }
  }
  const textLimits = { name: 100, mobile: 20, city: 100, occupation: 20, photo_url: 2048 };
  for (const [field, limit] of Object.entries(textLimits)) {
    if (!Object.hasOwn(body, field)) continue;
    if (publicSubmission && field === "photo_url") continue;
    const result = cleanText(body[field], field, limit, field === "name" || field === "mobile");
    if (result.error) return result;
    data[field] = result.value;
  }
  if (Object.hasOwn(data, "occupation") && !OCCUPATIONS.includes(data.occupation)) {
    return { error: "Occupation must be Student, Working or Retired." };
  }
  if (Object.hasOwn(body, "email")) {
    const result = cleanEmail(body.email);
    if (result.error) return result;
    data.email = result.value;
  }
  if (Object.hasOwn(body, "age")) {
    if (!Number.isInteger(body.age) || body.age < 1 || body.age > 120) {
      return { error: "Age must be a number between 1 and 120." };
    }
    data.age = body.age;
  }
  if (Object.hasOwn(body, "status")) {
    if (publicSubmission) return { error: "Status is managed by admins." };
    if (!MEMBERSHIP_STATUSES.includes(body.status)) {
      return { error: "Status must be Pending Approval, Approved or Rejected." };
    }
    data.status = body.status;
  }
  if (Object.hasOwn(body, "public_display")) {
    if (publicSubmission) return { error: "Public display is managed by admins." };
    if (![0, 1, true, false].includes(body.public_display)) {
      return { error: "public_display must be 0 or 1." };
    }
    data.public_display = body.public_display === true ? 1 : body.public_display === false ? 0 : body.public_display;
  }
  if (!partial) {
    for (const field of ["name", "email", "mobile", "age", "occupation"]) {
      if (data[field] === void 0 || data[field] === "") return { error: `${field} is required.` };
    }
  }
  return { data };
}
function normalizeAvailability(value) {
  if (value === void 0) return { value: void 0 };
  if (!Array.isArray(value) || value.length > 20) {
    return { error: "availability must be an array containing up to 20 values." };
  }
  const values = [];
  for (const item of value) {
    if (typeof item !== "string" || !item.trim() || item.trim().length > 100) {
      return { error: "Each availability value must be text between 1 and 100 characters." };
    }
    const cleaned = item.trim();
    if (!values.includes(cleaned)) values.push(cleaned);
  }
  return { value: values };
}
function validateVolunteer(body, partial = false) {
  const data = {};
  const textLimits = {
    full_name: 100,
    mobile: 20,
    city: 100,
    occupation: 20,
    preferred_activities: 1e3,
    message: 2e3
  };
  for (const [field, limit] of Object.entries(textLimits)) {
    const sourceField = field === "mobile" && !Object.hasOwn(body, "mobile") && Object.hasOwn(body, "mobile_number") ? "mobile_number" : field;
    if (!Object.hasOwn(body, sourceField)) continue;
    const result = cleanText(body[sourceField], field, limit, ["full_name", "mobile"].includes(field));
    if (result.error) return result;
    data[field] = result.value;
  }
  if (Object.hasOwn(data, "occupation") && !OCCUPATIONS.includes(data.occupation)) {
    return { error: "Occupation must be Student, Working or Retired." };
  }
  if (Object.hasOwn(body, "email")) {
    const result = cleanEmail(body.email);
    if (result.error) return result;
    data.email = result.value;
  }
  if (Object.hasOwn(body, "availability")) {
    const result = normalizeAvailability(body.availability);
    if (result.error) return result;
    data.availability = result.value;
  }
  if (Object.hasOwn(body, "status")) {
    if (!VOLUNTEER_STATUSES.includes(body.status)) {
      return { error: "Status must be Pending, Approved or Rejected." };
    }
    data.status = body.status;
  }
  if (!partial) {
    for (const field of ["full_name", "email", "mobile", "occupation"]) {
      if (data[field] === void 0 || data[field] === "") return { error: `${field} is required.` };
    }
    if (data.city === void 0) data.city = "";
    if (data.preferred_activities === void 0) data.preferred_activities = "";
    if (data.message === void 0) data.message = "";
    if (data.availability === void 0) data.availability = [];
  }
  return { data };
}
function validateActivity(body, partial = false) {
  const data = {};
  const limits = { title: 150, category: 80, activity_date: 40, location: 200, description: 1e4 };
  for (const [field, limit] of Object.entries(limits)) {
    if (!Object.hasOwn(body, field)) continue;
    const result = cleanText(body[field], field, limit, ["title", "category", "description"].includes(field));
    if (result.error) return result;
    data[field] = result.value;
  }
  if (!partial) {
    for (const field of ["title", "category", "description"]) {
      if (!data[field]) return { error: `${field} is required.` };
    }
    if (data.activity_date === void 0) data.activity_date = "";
    if (data.location === void 0) data.location = "";
  }
  return { data };
}
async function volunteerWithAvailability(env, volunteer) {
  const rows = await env.DB.prepare(
    "SELECT availability FROM volunteer_availability WHERE volunteer_id = ? ORDER BY availability"
  ).bind(volunteer.id).all();
  return { ...volunteer, availability: rows.results.map((row) => row.availability) };
}
async function listVolunteers(env) {
  const result = await env.DB.prepare(
    "SELECT * FROM volunteers ORDER BY registered_at DESC, id DESC"
  ).all();
  const availability = await env.DB.prepare(
    "SELECT volunteer_id, availability FROM volunteer_availability ORDER BY availability"
  ).all();
  const grouped = /* @__PURE__ */ new Map();
  for (const row of availability.results) {
    if (!grouped.has(row.volunteer_id)) grouped.set(row.volunteer_id, []);
    grouped.get(row.volunteer_id).push(row.availability);
  }
  return result.results.map((row) => ({ ...row, availability: grouped.get(row.id) || [] }));
}
async function activityWithImages(env, activity) {
  const result = await env.DB.prepare(
    "SELECT id, activity_id, image_url, sort_order FROM activity_images WHERE activity_id = ? ORDER BY sort_order, id"
  ).bind(activity.id).all();
  return { ...activity, images: result.results };
}
async function listActivities(env) {
  const activitiesResult = await env.DB.prepare(
    "SELECT * FROM activities ORDER BY activity_date DESC, id DESC"
  ).all();
  const imagesResult = await env.DB.prepare(
    "SELECT id, activity_id, image_url, sort_order FROM activity_images ORDER BY activity_id, sort_order, id"
  ).all();
  const imagesByActivity = /* @__PURE__ */ new Map();
  for (const image of imagesResult.results) {
    if (!imagesByActivity.has(image.activity_id)) imagesByActivity.set(image.activity_id, []);
    imagesByActivity.get(image.activity_id).push(image);
  }
  return activitiesResult.results.map((activity) => ({
    ...activity,
    images: imagesByActivity.get(activity.id) || []
  }));
}
function publicImageBase(env) {
  const configured = (env.PUBLIC_IMAGE_BASE_URL || "https://images.anbinum.org").trim();
  return configured.replace(/\/+$/, "");
}
function objectKeyFromImageUrl(imageUrl, env) {
  if (typeof imageUrl !== "string" || !imageUrl) return null;
  try {
    if (!/^https?:\/\//i.test(imageUrl)) {
      const rawKey = imageUrl.replace(/^\/+/, "");
      return rawKey.startsWith("activities/") ? rawKey : null;
    }
    const expected = new URL(publicImageBase(env));
    const actual = new URL(imageUrl);
    if (actual.origin !== expected.origin) return null;
    const key = decodeURIComponent(actual.pathname.replace(/^\/+/, ""));
    return key.startsWith("activities/") ? key : null;
  } catch {
    return null;
  }
}
async function removeR2Object(env, imageUrl) {
  const key = objectKeyFromImageUrl(imageUrl, env);
  if (key) await env.ACTIVITY_IMAGES.delete(key);
}
function publicMemberImageBase(env) {
  const configured = (env.PUBLIC_MEMBER_IMAGE_BASE_URL || "").trim();
  return configured.replace(/\/+$/, "");
}
function memberImageUrl(request, env, key) {
  const base = publicMemberImageBase(env);
  if (base) return `${base}/${key}`;
  return `${new URL(request.url).origin}/member-images/${key}`;
}
function memberObjectKeyFromUrl(photoUrl, env) {
  if (typeof photoUrl !== "string" || !photoUrl.trim()) return null;
  const trimmed = photoUrl.trim();
  const isAllowedKey = (key) => key.startsWith("members/") || key.startsWith("trustees/");
  try {
    if (!/^https?:\/\//i.test(trimmed)) {
      const rawKey = trimmed.replace(/^\/+/, "");
      return isAllowedKey(rawKey) ? rawKey : null;
    }
    const parsed = new URL(trimmed);
    const decodedPath = decodeURIComponent(parsed.pathname.replace(/^\/+/, ""));
    if (decodedPath.startsWith("member-images/")) {
      const key = decodedPath.slice("member-images/".length);
      return isAllowedKey(key) ? key : null;
    }
    const base = publicMemberImageBase(env);
    if (base) {
      const expected = new URL(base);
      if (parsed.origin === expected.origin && isAllowedKey(decodedPath)) {
        return decodedPath;
      }
    }
    return null;
  } catch {
    return null;
  }
}
async function removeMemberR2Object(env, photoUrl) {
  if (!env.MEMBER_IMAGES) return;
  const key = memberObjectKeyFromUrl(photoUrl, env);
  if (key) await env.MEMBER_IMAGES.delete(key);
}
function publicSiteBase(env) {
  const configured = (env.PUBLIC_SITE_URL || "https://anbinum.org").trim();
  return configured.replace(/\/+$/, "");
}
async function getTableColumns(env, tableName) {
  const allowed = new Set(["trustees", "volunteers", "membership_applications", "id_card", "membership_sequences"]);
  if (!allowed.has(tableName)) throw new Error(`Unsupported table inspection: ${tableName}`);
  const result = await env.DB.prepare(`PRAGMA table_info(${tableName})`).all();
  return new Set((result.results || []).map((col) => String(col.name)));
}
async function ensureUnifiedIdCardTables(env) {
  const seqCols = await getTableColumns(env, "membership_sequences");
  if (!seqCols.size) {
    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS membership_sequences (
        id TEXT PRIMARY KEY,
        last_number INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      )
    `).run();
  }
  const cardCols = await getTableColumns(env, "id_card");
  if (!cardCols.size) {
    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS id_card (
        id TEXT PRIMARY KEY,
        person_id TEXT NOT NULL,
        person_type TEXT NOT NULL,
        membership_number TEXT NOT NULL UNIQUE,
        member_slug TEXT NOT NULL UNIQUE,
        person_name TEXT NOT NULL,
        photo_url TEXT,
        membership_category TEXT NOT NULL,
        member_since TEXT NOT NULL,
        card_issue_date TEXT NOT NULL,
        valid_until TEXT,
        membership_status TEXT NOT NULL DEFAULT 'active',
        card_status TEXT NOT NULL DEFAULT 'active',
        verification_url TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        UNIQUE(person_type, person_id)
      )
    `).run();
  }
}
function normalizePersonType(value) {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toUpperCase();
  return Object.hasOwn(PERSON_TYPE_META, normalized) ? normalized : null;
}
function extractIsoDate(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}
function formatIdCard(card, fallbackPhoto = "", extra = {}) {
  if (!card) return null;
  const photo = String(card.photo_url || fallbackPhoto || "").trim();
  const designation = String(extra?.designation ?? card.designation ?? "").trim();
  return {
    id: String(card.id),
    person_id: String(card.person_id),
    person_type: String(card.person_type).toUpperCase(),
    membership_number: card.membership_number,
    member_slug: card.member_slug,
    person_name: card.person_name || "",
    photo_url: photo,
    membership_category: card.membership_category,
    ...(designation ? { designation } : {}),
    member_since: card.member_since,
    card_issue_date: card.card_issue_date,
    valid_until: card.valid_until || null,
    membership_status: card.membership_status,
    card_status: card.card_status,
    verification_url: card.verification_url,
    created_at: card.created_at || "",
    updated_at: card.updated_at || ""
  };
}
function isApplicationEligibleForApproval(application) {
  if (!application) return false;
  const name = String(application.name || "").trim();
  const email = String(application.email || "").trim();
  const mobile = String(application.mobile || "").trim();
  const age = Number(application.age);
  const occupation = String(application.occupation || "").trim();
  if (occupation && !OCCUPATIONS.includes(occupation)) return false;
  return Boolean(name && email && mobile && Number.isInteger(age) && age >= 1 && age <= 120);
}
function parseTrusteePosition(id) {
  const match = String(id || "").trim().match(/(\d+)$/);
  return match ? Number(match[1]) : null;
}
function sortTrusteesById(a, b) {
  const posA = a.position ?? parseTrusteePosition(a.id);
  const posB = b.position ?? parseTrusteePosition(b.id);
  if (posA !== null && posB !== null && posA !== posB) return posA - posB;
  if (posA !== null && posB === null) return -1;
  if (posA === null && posB !== null) return 1;
  return String(a.id).localeCompare(String(b.id));
}
function normalizeTrusteeRecord(row) {
  const id = String(row.id ?? row.trustee_id ?? "").trim();
  const fullName = String(row.full_name ?? row.name ?? row.trustee_name ?? "").trim();
  const designation = String(row.designation ?? row.role ?? row.position ?? row.category ?? "").trim();
  const email = String(row.email ?? "").trim();
  const mobile = String(row.mobile ?? row.phone ?? row.mobile_number ?? "").trim();
  const city = String(row.city ?? "").trim();
  const occupation = String(row.occupation ?? "").trim();
  const address = String(row.address ?? "").trim();
  const bloodGroup = String(row.blood_group ?? "").trim();
  const dateOfBirth = String(row.date_of_birth ?? "").trim();
  const photoUrl = String(row.photo_url ?? row.image_url ?? row.avatar_url ?? "").trim();
  const rawStatus = row.status ?? row.approval_status ?? "Active";
  const status = String(rawStatus || "Active").trim();
  const appointedAt = row.appointed_at ?? null;
  const createdAt = String(row.created_at ?? "").trim();
  const updatedAt = String(row.updated_at ?? "").trim();
  const memberSince = extractIsoDate(appointedAt ?? row.member_since ?? row.joined_at ?? createdAt) || "";
  const validUntil = extractIsoDate(row.valid_until) || null;
  return {
    id,
    position: parseTrusteePosition(id),
    full_name: fullName,
    designation,
    email,
    mobile,
    city,
    occupation,
    address,
    blood_group: bloodGroup,
    date_of_birth: dateOfBirth,
    photo_url: photoUrl,
    status,
    appointed_at: appointedAt,
    created_at: createdAt,
    updated_at: updatedAt,
    member_since: memberSince,
    valid_until: validUntil
  };
}
function validateTrusteeUpdate(body) {
  const data = {};
  const textLimits = {
    full_name: 120,
    designation: 120,
    city: 100,
    occupation: 100,
    address: 500,
    photo_url: 2048
  };
  for (const [field, limit] of Object.entries(textLimits)) {
    if (!Object.hasOwn(body, field)) continue;
    const raw = body[field] == null ? "" : body[field];
    const result = cleanText(raw, field, limit, field === "full_name");
    if (result.error) return result;
    data[field] = result.value;
  }
  if (Object.hasOwn(body, "email")) {
    const raw = body.email == null ? "" : String(body.email).trim();
    if (!raw) {
      data.email = "";
    } else {
      const result = cleanEmail(raw);
      if (result.error) return result;
      data.email = result.value;
    }
  }
  if (Object.hasOwn(body, "mobile")) {
    const raw = body.mobile == null ? "" : String(body.mobile).trim();
    if (!raw) {
      data.mobile = "";
    } else {
      const result = bloodPhone(raw);
      if (result.error) return result;
      data.mobile = result.value;
    }
  }
  if (Object.hasOwn(body, "blood_group")) {
    const raw = body.blood_group == null ? "" : String(body.blood_group).trim();
    if (!raw) {
      data.blood_group = "";
    } else if (!BLOOD_GROUPS.has(raw)) {
      return { error: "Select a valid blood group." };
    } else {
      data.blood_group = raw;
    }
  }
  if (Object.hasOwn(body, "date_of_birth")) {
    const raw = body.date_of_birth == null ? "" : String(body.date_of_birth).trim();
    if (!raw) {
      data.date_of_birth = "";
    } else {
      const date = bloodDate(raw, "Date of birth", false);
      if (date.error) return date;
      if (date.value > new Date().toISOString().slice(0, 10)) {
        return { error: "Date of birth cannot be in the future." };
      }
      data.date_of_birth = date.value;
    }
  }
  if (Object.hasOwn(body, "appointed_at")) {
    const raw = body.appointed_at == null ? "" : String(body.appointed_at).trim();
    if (!raw) {
      data.appointed_at = null;
    } else {
      const iso = extractIsoDate(raw);
      if (!iso) return { error: "Appointed date must be a valid date (YYYY-MM-DD)." };
      data.appointed_at = iso;
    }
  }
  if (Object.hasOwn(body, "status")) {
    const raw = typeof body.status === "string" ? body.status.trim() : "";
    const matched = TRUSTEE_STATUSES.find((status) => status.toLowerCase() === raw.toLowerCase());
    if (!matched) {
      return { error: `Status must be one of: ${TRUSTEE_STATUSES.join(", ")}.` };
    }
    data.status = matched;
  }
  return { data };
}
async function syncTrusteeIdCard(env, trustee) {
  const existingCard = await env.DB.prepare(
    "SELECT * FROM id_card WHERE person_type = 'TRUSTEE' AND person_id = ? LIMIT 1"
  ).bind(trustee.id).first();
  if (!existingCard) return null;
  const eligible = isTrusteeEligible(trustee);
  let nextCardStatus = existingCard.card_status;
  let nextMembershipStatus = existingCard.membership_status;
  if (!eligible) {
    nextCardStatus = "revoked";
    nextMembershipStatus = "suspended";
  } else if (["inactive", "revoked"].includes(String(existingCard.card_status || "").toLowerCase())) {
    nextCardStatus = "active";
    nextMembershipStatus = "active";
  }
  await env.DB.prepare(`
    UPDATE id_card
    SET person_name = ?,
        photo_url = ?,
        member_since = COALESCE(NULLIF(?, ''), member_since),
        membership_status = ?,
        card_status = ?,
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ?
  `).bind(
    trustee.full_name,
    trustee.photo_url || "",
    trustee.member_since || "",
    nextMembershipStatus,
    nextCardStatus,
    existingCard.id
  ).run();
  const updated = await env.DB.prepare("SELECT * FROM id_card WHERE id = ?").bind(existingCard.id).first();
  return formatIdCard(updated, trustee.photo_url, { designation: trustee.designation });
}
function isTrusteeEligible(trustee) {
  if (!trustee || !trustee.id || !trustee.full_name) return false;
  const lower = String(trustee.status || "approved").trim().toLowerCase();
  return !["pending", "pending approval", "rejected", "inactive", "suspended", "revoked"].includes(lower);
}
async function loadSourcePerson(env, personType, personId) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const oneYearLater = (() => {
    const d = new Date();
    return new Date(Date.UTC(d.getUTCFullYear() + 1, d.getUTCMonth(), d.getUTCDate())).toISOString().slice(0, 10);
  })();
  if (personType === "MEMBER") {
    const row = await env.DB.prepare(
      "SELECT * FROM membership_applications WHERE id = ?"
    ).bind(personId).first();
    if (!row) return { error: "Membership application not found.", status: 404 };
    if (row.status !== "Approved") {
      return { error: "Only approved membership applications can be issued an ID card.", status: 400 };
    }
    if (!isApplicationEligibleForApproval(row)) {
      return { error: "Membership application is incomplete and not eligible for ID card issuance.", status: 400 };
    }
    return {
      person: {
        personId: String(row.id),
        personType: "MEMBER",
        personName: String(row.name).trim(),
        photoUrl: String(row.photo_url || "").trim(),
        membershipCategory: "Member",
        memberSince: extractIsoDate(row.joined_at) || todayIso,
        validUntil: oneYearLater
      }
    };
  }
  if (personType === "VOLUNTEER") {
    const row = await env.DB.prepare(
      "SELECT * FROM volunteers WHERE id = ?"
    ).bind(personId).first();
    if (!row) return { error: "Volunteer record not found.", status: 404 };
    if (row.status !== "Approved") {
      return { error: "Only approved volunteers can be issued an ID card.", status: 400 };
    }
    const fullName = String(row.full_name ?? row.name ?? "").trim();
    if (!fullName) {
      return { error: "Volunteer record is missing a name and cannot be issued an ID card.", status: 400 };
    }
    return {
      person: {
        personId: String(row.id),
        personType: "VOLUNTEER",
        personName: fullName,
        photoUrl: String(row.photo_url || "").trim(),
        membershipCategory: "Volunteer",
        memberSince: extractIsoDate(row.registered_at ?? row.created_at) || todayIso,
        validUntil: oneYearLater
      }
    };
  }
  if (personType === "TRUSTEE") {
    const trusteeCols = await getTableColumns(env, "trustees");
    if (!trusteeCols.size) {
      return { error: "Trustees table is not available in D1.", status: 500 };
    }
    const idCol = trusteeCols.has("id") ? "id" : trusteeCols.has("trustee_id") ? "trustee_id" : null;
    if (!idCol) return { error: "Trustees table does not contain an ID column.", status: 500 };
    const row = await env.DB.prepare(
      `SELECT * FROM trustees WHERE ${idCol} = ? LIMIT 1`
    ).bind(personId).first();
    if (!row) return { error: "Trustee record not found.", status: 404 };
    const normalized = normalizeTrusteeRecord(row);
    if (!isTrusteeEligible(normalized)) {
      return { error: "Trustee record is not active or eligible for ID card issuance.", status: 400 };
    }
    return {
      person: {
        personId: normalized.id,
        personType: "TRUSTEE",
        personName: normalized.full_name,
        photoUrl: normalized.photo_url,
        membershipCategory: "Trustee",
        designation: normalized.designation,
        memberSince: normalized.member_since || todayIso,
        validUntil: normalized.valid_until
      }
    };
  }
  return { error: "Invalid person type. Must be TRUSTEE, MEMBER, or VOLUNTEER.", status: 400 };
}
async function issueIdCard(request, env, rawPersonType, rawPersonId) {
  const personType = normalizePersonType(rawPersonType);
  if (!personType) {
    return errorJson(request, env, "Invalid person type. Must be TRUSTEE, MEMBER, or VOLUNTEER.", 400);
  }
  const personId = typeof rawPersonId === "string" || typeof rawPersonId === "number" ? String(rawPersonId).trim() : "";
  if (!personId || personId.length > 128) {
    return errorJson(request, env, "A valid person ID is required.", 400);
  }
  await ensureUnifiedIdCardTables(env);
  const existingCard = await env.DB.prepare(
    "SELECT * FROM id_card WHERE person_type = ? AND person_id = ? LIMIT 1"
  ).bind(personType, personId).first();
  if (existingCard) {
    return json(request, env, {
      success: false,
      message: `An ID card (${existingCard.membership_number}) has already been issued for this person.`,
      card: formatIdCard(existingCard)
    }, 409);
  }
  const sourceResult = await loadSourcePerson(env, personType, personId);
  if (sourceResult.error) {
    return errorJson(request, env, sourceResult.error, sourceResult.status);
  }
  const person = sourceResult.person;
  const now = new Date();
  const fullYear = String(now.getUTCFullYear());
  const yy = fullYear.slice(-2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const typeCode = PERSON_TYPE_META[personType].code;
  const seqKey = `${fullYear}${mm}_${typeCode}`;
  const idPrefix = `ACT-${yy}${mm}-${typeCode}`;
  await env.DB.prepare(
    "INSERT OR IGNORE INTO membership_sequences (id, last_number) VALUES (?, 0)"
  ).bind(seqKey).run();
  const seqRow = await env.DB.prepare(`
    UPDATE membership_sequences
    SET last_number = MAX(
          last_number,
          COALESCE((
            SELECT MAX(CAST(substr(membership_number, 11) AS INTEGER))
            FROM id_card
            WHERE membership_number LIKE ?
          ), 0)
        ) + 1,
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ?
    RETURNING last_number
  `).bind(`${idPrefix}%`, seqKey).first();
  const seq = Number(seqRow?.last_number);
  if (!Number.isInteger(seq) || seq < 1) {
    return errorJson(request, env, "Unable to allocate a unique monthly ID number.", 500);
  }
  const membershipNumber = `${idPrefix}${String(seq).padStart(3, "0")}`;
  const memberSlug = membershipNumber;
  const cardIssueDate = now.toISOString().slice(0, 10);
  const verificationUrl = `${publicSiteBase(env)}/m/${encodeURIComponent(memberSlug)}`;
  const cardId = crypto.randomUUID();
  const idCardCols = await getTableColumns(env, "id_card");
  const record = {
    id: cardId,
    person_id: person.personId,
    person_type: personType,
    membership_number: membershipNumber,
    member_slug: memberSlug,
    person_name: person.personName,
    photo_url: person.photoUrl || "",
    membership_category: person.membershipCategory,
    member_since: person.memberSince,
    card_issue_date: cardIssueDate,
    valid_until: person.validUntil,
    membership_status: "active",
    card_status: "active",
    verification_url: verificationUrl
  };
  const insertCols = Object.keys(record).filter((col) => idCardCols.has(col));
  const placeholders = insertCols.map(() => "?").join(", ");
  try {
    await env.DB.prepare(
      `INSERT INTO id_card (${insertCols.join(", ")}) VALUES (${placeholders})`
    ).bind(...insertCols.map((col) => record[col])).run();
  } catch (error) {
    const existingAfterRace = await env.DB.prepare(
      "SELECT * FROM id_card WHERE person_type = ? AND person_id = ? LIMIT 1"
    ).bind(personType, personId).first();
    if (existingAfterRace) {
      return json(request, env, {
        success: false,
        message: `An ID card (${existingAfterRace.membership_number}) has already been issued for this person.`,
        card: formatIdCard(existingAfterRace)
      }, 409);
    }
    throw error;
  }
  const insertedCard = await env.DB.prepare(
    "SELECT * FROM id_card WHERE id = ?"
  ).bind(cardId).first();
  const formatted = formatIdCard(insertedCard || record, person.photoUrl, { designation: person.designation || "" });
  return json(request, env, {
    success: true,
    message: `ID card ${formatted.membership_number} issued successfully.`,
    card: formatted
  }, 201);
}
async function approveMembershipApplication(request, env, applicationId, options = {}) {
  await ensureUnifiedIdCardTables(env);
  const existing = await env.DB.prepare(
    "SELECT * FROM membership_applications WHERE id = ?"
  ).bind(applicationId).first();
  if (!existing) return errorJson(request, env, "Membership application not found.", 404);
  if (!isApplicationEligibleForApproval(existing)) {
    return errorJson(request, env, "Membership application is incomplete or not eligible for approval.", 400);
  }
  const publicDisplay = options.publicDisplay !== void 0 ? (options.publicDisplay ? 1 : 0) : 1;
  const extraFields = options.extraFields || {};
  const updateFields = { ...extraFields, status: "Approved", public_display: publicDisplay };
  const updateKeys = MEMBERSHIP_FIELDS.filter((field) => Object.hasOwn(updateFields, field));
  const assignments = updateKeys.map((field) => `${field} = ?`).join(", ");
  await env.DB.prepare(
    `UPDATE membership_applications SET ${assignments}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`
  ).bind(...updateKeys.map((field) => updateFields[field]), applicationId).run();
  const existingCard = await env.DB.prepare(
    "SELECT * FROM id_card WHERE person_type = 'MEMBER' AND person_id = ? LIMIT 1"
  ).bind(applicationId).first();
  if (existingCard && (existingCard.membership_status !== "active" || existingCard.card_status !== "active")) {
    await env.DB.prepare(
      "UPDATE id_card SET membership_status = 'active', card_status = 'active', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
    ).bind(existingCard.id).run();
  }
  const updatedApp = await env.DB.prepare("SELECT * FROM membership_applications WHERE id = ?").bind(applicationId).first();
  const linkedCard = await env.DB.prepare(
    "SELECT * FROM id_card WHERE person_type = 'MEMBER' AND person_id = ? LIMIT 1"
  ).bind(applicationId).first();
  return json(request, env, {
    success: true,
    message: "Membership application approved.",
    application: { ...updatedApp, card: formatIdCard(linkedCard, updatedApp?.photo_url) },
    card: formatIdCard(linkedCard, updatedApp?.photo_url)
  });
}
async function extractValidatedImageFromForm(form) {
  const file = form.get("file") || form.get("image") || form.get("photo");
  if (!file || typeof file.arrayBuffer !== "function") {
    return { error: "Attach an image using the file, image, or photo form field.", status: 400 };
  }
  if (!file.size || file.size > MAX_IMAGE_SIZE) {
    return { error: "Image must be smaller than or equal to 5 MB.", status: 400 };
  }
  const declaredType = file.type === "image/jpg" ? "image/jpeg" : file.type;
  if (!IMAGE_TYPES.has(declaredType)) {
    return { error: "Only JPEG, PNG and WebP images are supported.", status: 400 };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!bytes.length || bytes.length > MAX_IMAGE_SIZE) {
    return { error: "Image must be smaller than or equal to 5 MB.", status: 400 };
  }
  const actualType = detectedImageType(bytes);
  if (!actualType || actualType !== declaredType) {
    return { error: "The uploaded file content does not match its image type.", status: 400 };
  }
  return { actualType, bytes };
}
async function handleMemberPhotoUpload(request, env, applicationId) {
  if (!env.MEMBER_IMAGES) return errorJson(request, env, "R2 binding MEMBER_IMAGES is missing.", 500);
  if (!applicationId || applicationId.length > 128 || applicationId.includes("/") || applicationId.includes("..")) {
    return errorJson(request, env, "Invalid membership application ID.", 400);
  }
  const admin = await requireAdmin(request, env);
  const headerToken = request.headers.get("X-Upload-Token")?.trim() || "";
  if (!admin && !headerToken && request.headers.get("Content-Type")?.includes("multipart/form-data") !== true) {
    return errorJson(request, env, "Unauthorized photo upload.", 401);
  }
  let form;
  try {
    form = await request.formData();
  } catch {
    return errorJson(request, env, "Send the image as multipart/form-data.", 400);
  }
  const uploadToken = headerToken || (typeof form.get("upload_token") === "string" ? form.get("upload_token").trim() : "");
  if (!admin) {
    if (!env.SESSION_SECRET) return errorJson(request, env, "SESSION_SECRET is not configured.", 500);
    if (!uploadToken) return errorJson(request, env, "Unauthorized photo upload.", 401);
    const tokenPayload = await verifySession(uploadToken, env.SESSION_SECRET);
    if (!tokenPayload || tokenPayload.purpose !== "member_photo_upload") {
      return errorJson(request, env, "Invalid or expired upload token.", 401);
    }
    if (String(tokenPayload.application_id) !== applicationId) {
      return errorJson(request, env, "Upload token does not match this application.", 403);
    }
  }
  const existing = await env.DB.prepare(
    "SELECT id, photo_url FROM membership_applications WHERE id = ?"
  ).bind(applicationId).first();
  if (!existing) return errorJson(request, env, "Membership application not found.", 404);
  if (!admin && typeof existing.photo_url === "string" && existing.photo_url.trim()) {
    return errorJson(request, env, "A profile photo has already been uploaded for this application.", 409);
  }
  const image = await extractValidatedImageFromForm(form);
  if (image.error) return errorJson(request, env, image.error, image.status);
  const { actualType, bytes } = image;
  const key = `members/${applicationId}/${crypto.randomUUID()}.${extensionForType(actualType)}`;
  const photoUrl = memberImageUrl(request, env, key);
  try {
    await env.MEMBER_IMAGES.put(key, bytes, {
      httpMetadata: {
        contentType: actualType,
        cacheControl: "public, max-age=31536000, immutable"
      },
      customMetadata: { applicationId }
    });
  } catch (error) {
    console.error("R2 member photo upload error:", error?.name, error?.message);
    return errorJson(request, env, "Unable to upload the profile photo.", 500);
  }
  try {
    const result = await env.DB.prepare(
      "UPDATE membership_applications SET photo_url = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
    ).bind(photoUrl, applicationId).run();
    if (!result.meta?.changes) {
      await env.MEMBER_IMAGES.delete(key);
      return errorJson(request, env, "Membership application not found.", 404);
    }
  } catch (error) {
    try {
      await env.MEMBER_IMAGES.delete(key);
    } catch (cleanupError) {
      console.error("R2 member photo rollback error:", cleanupError?.name, cleanupError?.message);
    }
    console.error("Member photo database update error:", error?.name, error?.message);
    return errorJson(request, env, "Unable to save the profile photo reference.", 500);
  }
  if (admin && existing.photo_url && existing.photo_url !== photoUrl) {
    try {
      await removeMemberR2Object(env, existing.photo_url);
    } catch (cleanupError) {
      console.error("Previous member photo cleanup error:", cleanupError?.name, cleanupError?.message);
    }
  }
  return json(request, env, {
    success: true,
    message: "Profile photo uploaded successfully.",
    key,
    photo_url: photoUrl,
    url: photoUrl
  }, 201);
}
async function handleTrusteePhotoUpload(request, env, trusteeId) {
  if (!env.MEMBER_IMAGES) return errorJson(request, env, "R2 binding MEMBER_IMAGES is missing.", 500);
  if (!trusteeId || trusteeId.length > 128 || trusteeId.includes("/") || trusteeId.includes("..")) {
    return errorJson(request, env, "Invalid trustee ID.", 400);
  }
  const admin = await requireAdmin(request, env);
  if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
  const trusteeCols = await getTableColumns(env, "trustees");
  const idCol = trusteeCols.has("id") ? "id" : trusteeCols.has("trustee_id") ? "trustee_id" : null;
  if (!idCol || !trusteeCols.has("photo_url")) {
    return errorJson(request, env, "Trustees table does not support photo_url updates.", 500);
  }
  const existing = await env.DB.prepare(`SELECT * FROM trustees WHERE ${idCol} = ? LIMIT 1`).bind(trusteeId).first();
  if (!existing) return errorJson(request, env, "Trustee record not found.", 404);
  let form;
  try {
    form = await request.formData();
  } catch {
    return errorJson(request, env, "Send the image as multipart/form-data.", 400);
  }
  const image = await extractValidatedImageFromForm(form);
  if (image.error) return errorJson(request, env, image.error, image.status);
  const { actualType, bytes } = image;
  const key = `trustees/${trusteeId}/${crypto.randomUUID()}.${extensionForType(actualType)}`;
  const photoUrl = memberImageUrl(request, env, key);
  try {
    await env.MEMBER_IMAGES.put(key, bytes, {
      httpMetadata: {
        contentType: actualType,
        cacheControl: "public, max-age=31536000, immutable"
      },
      customMetadata: { trusteeId }
    });
  } catch (error) {
    console.error("R2 trustee photo upload error:", error?.name, error?.message);
    return errorJson(request, env, "Unable to upload the trustee photo.", 500);
  }
  try {
    const sets = ["photo_url = ?"];
    if (trusteeCols.has("updated_at")) sets.push("updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')");
    await env.DB.prepare(`UPDATE trustees SET ${sets.join(", ")} WHERE ${idCol} = ?`).bind(photoUrl, trusteeId).run();
    const updatedRow = await env.DB.prepare(`SELECT * FROM trustees WHERE ${idCol} = ? LIMIT 1`).bind(trusteeId).first();
    const normalized = normalizeTrusteeRecord(updatedRow);
    const card = await syncTrusteeIdCard(env, normalized);
    const previousPhoto = String(existing.photo_url || "").trim();
    if (previousPhoto && previousPhoto !== photoUrl) {
      try {
        await removeMemberR2Object(env, previousPhoto);
      } catch (cleanupError) {
        console.error("Previous trustee photo cleanup error:", cleanupError?.name, cleanupError?.message);
      }
    }
    return json(request, env, {
      success: true,
      message: "Trustee photo uploaded successfully.",
      key,
      photo_url: photoUrl,
      url: photoUrl,
      trustee: { ...normalized, eligible: isTrusteeEligible(normalized), card }
    }, 201);
  } catch (error) {
    try {
      await env.MEMBER_IMAGES.delete(key);
    } catch (cleanupError) {
      console.error("R2 trustee photo rollback error:", cleanupError?.name, cleanupError?.message);
    }
    console.error("Trustee photo database update error:", error?.name, error?.message);
    return errorJson(request, env, "Unable to save the trustee photo reference.", 500);
  }
}
function detectedImageType(bytes) {
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
  if (bytes.length >= 8 && bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71 && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10) return "image/png";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}
function extensionForType(type) {
  if (type === "image/jpeg") return "jpg";
  if (type === "image/png") return "png";
  return "webp";
}
async function handleImageUpload(request, env, activityId) {
  if (!env.ACTIVITY_IMAGES) return errorJson(request, env, "R2 binding ACTIVITY_IMAGES is missing.", 500);
  const activity = await env.DB.prepare("SELECT id FROM activities WHERE id = ?").bind(activityId).first();
  if (!activity) return errorJson(request, env, "Activity not found.", 404);
  const current = await env.DB.prepare(
    "SELECT id, sort_order FROM activity_images WHERE activity_id = ? ORDER BY sort_order"
  ).bind(activityId).all();
  if (current.results.length >= 3) return errorJson(request, env, "An activity can have a maximum of 3 images.", 409);
  let form;
  try {
    form = await request.formData();
  } catch {
    return errorJson(request, env, "Send the image as multipart/form-data.", 400);
  }
  const file = form.get("file") || form.get("image");
  if (!file || typeof file.arrayBuffer !== "function") {
    return errorJson(request, env, "Attach an image using the file or image form field.", 400);
  }
  if (!file.size || file.size > MAX_IMAGE_SIZE) {
    return errorJson(request, env, "Image must be smaller than or equal to 5 MB.", 400);
  }
  if (!IMAGE_TYPES.has(file.type)) {
    return errorJson(request, env, "Only JPEG, PNG and WebP images are supported.", 400);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const actualType = detectedImageType(bytes);
  if (!actualType || actualType !== file.type) {
    return errorJson(request, env, "The uploaded file content does not match its image type.", 400);
  }
  const usedSlots = new Set(current.results.map((row) => row.sort_order));
  const requestedSlot = form.get("sort_order");
  let sortOrder;
  if (requestedSlot === null || requestedSlot === "") {
    sortOrder = [0, 1, 2].find((slot) => !usedSlots.has(slot));
  } else {
    sortOrder = Number(requestedSlot);
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 2) {
      return errorJson(request, env, "sort_order must be 0, 1 or 2.", 400);
    }
    if (usedSlots.has(sortOrder)) return errorJson(request, env, "That image position is already occupied.", 409);
  }
  const key = `activities/${activityId}/${crypto.randomUUID()}.${extensionForType(actualType)}`;
  const imageUrl = `${publicImageBase(env)}/${key}`;
  try {
    await env.ACTIVITY_IMAGES.put(key, bytes, {
      httpMetadata: {
        contentType: actualType,
        cacheControl: "public, max-age=31536000, immutable"
      },
      customMetadata: { activityId: String(activityId) }
    });
    try {
      const result = await env.DB.prepare(
        "INSERT INTO activity_images (activity_id, image_url, sort_order) VALUES (?, ?, ?)"
      ).bind(activityId, imageUrl, sortOrder).run();
      const image = await env.DB.prepare(
        "SELECT id, activity_id, image_url, sort_order FROM activity_images WHERE id = ?"
      ).bind(result.meta.last_row_id).first();
      return json(request, env, {
        success: true,
        message: "Activity image uploaded successfully.",
        image
      }, 201);
    } catch (error) {
      await env.ACTIVITY_IMAGES.delete(key);
      if (error?.message?.includes("UNIQUE constraint failed")) {
        return errorJson(request, env, "That image position is already occupied.", 409);
      }
      throw error;
    }
  } catch (error) {
    console.error("R2 image upload error:", error?.name, error?.message);
    return errorJson(request, env, "Unable to upload the activity image.", 500);
  }
}
async function handleImageDelete(request, env, imageId) {
  const image = await env.DB.prepare(
    "SELECT id, image_url FROM activity_images WHERE id = ?"
  ).bind(imageId).first();
  if (!image) return errorJson(request, env, "Activity image not found.", 404);
  await env.DB.prepare("DELETE FROM activity_images WHERE id = ?").bind(imageId).run();
  try {
    await removeR2Object(env, image.image_url);
  } catch (error) {
    console.error("R2 image delete error:", error?.name, error?.message);
  }
  return json(request, env, { success: true, message: "Activity image deleted successfully." });
}
async function handleActivityDelete(request, env, activityId) {
  const activity = await env.DB.prepare("SELECT id FROM activities WHERE id = ?").bind(activityId).first();
  if (!activity) return errorJson(request, env, "Activity not found.", 404);
  const images = await env.DB.prepare(
    "SELECT image_url FROM activity_images WHERE activity_id = ?"
  ).bind(activityId).all();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM activity_images WHERE activity_id = ?").bind(activityId),
    env.DB.prepare("DELETE FROM activities WHERE id = ?").bind(activityId)
  ]);
  for (const image of images.results) {
    try {
      await removeR2Object(env, image.image_url);
    } catch (error) {
      console.error("R2 activity image cleanup error:", error?.name, error?.message);
    }
  }
  return json(request, env, { success: true, message: "Activity and its image records deleted successfully." });
}
var BLOOD_GROUPS = /* @__PURE__ */ new Set(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]);
var BLOOD_TEXT_LIMITS = { full_name: 100, phone: 20, state: 100, district: 100, locality: 120, hospital_name: 160, patient_name: 100 };
function bloodText(value, field, maxLength, required = true) {
  if (typeof value !== "string") return { error: `${field} must be text.` };
  const cleaned = value.trim().replace(/\s+/g, " ");
  if (required && !cleaned) return { error: `${field} is required.` };
  if (cleaned.length > maxLength) return { error: `${field} cannot exceed ${maxLength} characters.` };
  return { value: cleaned };
}
function bloodPhone(value) {
  const result = bloodText(value, "Phone number", 20);
  if (result.error) return result;
  const digits = result.value.replace(/\D/g, "");
  if (!/^[+\d()\s-]+$/.test(result.value) || digits.length < 7 || digits.length > 15) return { error: "Please provide a valid phone number." };
  return { value: result.value };
}
function bloodEmail(value, required = false) {
  if (value == null || value === "") return required ? { error: "Email is required." } : { value: null };
  const result = bloodText(value, "Email", 254);
  if (result.error) return result;
  const email = result.value.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Please provide a valid email address." };
  return { value: email };
}
function bloodDate(value, field, required) {
  if (value == null || (typeof value === "string" ? value.trim() === "" : value === "")) return required ? { error: `${field} is required.` } : { value: null };
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`)) || new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) !== value) return { error: `${field} must be a valid date.` };
  return { value };
}
function bloodInteger(value, field, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) return { error: `${field} must be a whole number between ${min} and ${max}.` };
  return { value };
}
function bloodPincode(value) {
  if (!Number.isInteger(value) || !/^\d{6}$/.test(String(value))) return { error: "Pincode must be a valid 6-digit Indian pincode." };
  return { value };
}
async function ensureBloodDonorAdminColumns(env) {
  const columns = await env.DB.prepare("PRAGMA table_info(blood_donors)").all();
  const names = new Set((columns.results || []).map(column => column.name));
  if (!names.has("application_status")) await env.DB.prepare("ALTER TABLE blood_donors ADD COLUMN application_status TEXT NOT NULL DEFAULT 'pending'").run();
  if (!names.has("admin_notes")) await env.DB.prepare("ALTER TABLE blood_donors ADD COLUMN admin_notes TEXT").run();
}
function donorAvailabilitySql() {
  return "contact_consent = 1 AND (last_donation_date IS NULL OR trim(last_donation_date) = '' OR date(last_donation_date) <= date('now', '-90 days'))";
}
async function validateBloodLocation(env, state, district) {
  const row = await env.DB.prepare("SELECT district FROM blood_districts WHERE is_active = 1 AND nearby_district IS NULL AND lower(state) = lower(?) AND lower(district) = lower(?) LIMIT 1").bind(state, district).first();
  return Boolean(row);
}
function bloodRequestFields(body, donor = false) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "A JSON object is required." };
  const keys = donor ? ["full_name", "phone", "email", "gender", "age", "blood_group", "state", "district", "locality", "pincode", "last_donation_date", "contact_consent"] : ["patient_name", "requester_phone", "requester_email", "age", "pincode", "blood_group", "units_required", "hospital_name", "state", "district", "locality", "required_date"];
  const extra = Object.keys(body).filter(key => !keys.includes(key));
  if (extra.length) return { error: `Unsupported field: ${extra[0]}.` };
  const data = {};
  const required = donor ? ["full_name", "phone", "blood_group", "state", "district", "locality"] : ["patient_name", "requester_phone", "blood_group", "units_required", "hospital_name", "state", "district", "locality", "required_date"];
  for (const field of (donor ? ["full_name", "state", "district", "locality"] : ["patient_name", "hospital_name", "state", "district", "locality"])) {
    const result = bloodText(body[field], field.replaceAll("_", " "), BLOOD_TEXT_LIMITS[field] || 120, required.includes(field));
    if (result.error) return result;
    data[field] = result.value;
  }
  const phone = bloodPhone(donor ? body.phone : body.requester_phone);
  if (phone.error) return phone;
  data[donor ? "phone" : "requester_phone"] = phone.value;
  const email = bloodEmail(donor ? body.email : body.requester_email);
  if (email.error) return email;
  data[donor ? "email" : "requester_email"] = email.value;
  if (!BLOOD_GROUPS.has(body.blood_group)) return { error: "Select a valid blood group." };
  data.blood_group = body.blood_group;
  if (donor) {
    if (!["Male", "Female", "Other"].includes(body.gender)) return { error: "Select a valid gender." };
    data.gender = body.gender;
    const age = bloodInteger(body.age, "Age", 18, 100);
    if (age.error) return age;
    data.age = age.value;
    const pincode = bloodPincode(body.pincode);
    if (pincode.error) return pincode;
    data.pincode = pincode.value;
    const date = bloodDate(body.last_donation_date, "Last donation date", true);
    if (date.error) return date;
    if (date.value > new Date().toISOString().slice(0, 10)) return { error: "Last donation date cannot be in the future." };
    data.last_donation_date = date.value;
    if (body.contact_consent !== true) return { error: "Explicit consent to be contacted is required." };
    data.contact_consent = 1;
  } else {
    const age = bloodInteger(body.age, "Age", 0, 120);
    if (age.error) return age;
    data.age = age.value;
    const pincode = bloodPincode(body.pincode);
    if (pincode.error) return pincode;
    data.pincode = pincode.value;
    if (!Number.isInteger(body.units_required) || body.units_required < 1 || body.units_required > 20) return { error: "Units required must be a whole number between 1 and 20." };
    data.units_required = body.units_required;
    const date = bloodDate(body.required_date, "Required date", true);
    if (date.error) return date;
    if (date.value < new Date().toISOString().slice(0, 10)) return { error: "Required date cannot be in the past." };
    data.required_date = date.value;
  }
  return { data };
}
async function fetchHandler(request, env, context) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  if (method === "OPTIONS") {
    if (!isAllowedOrigin(request, env)) return new Response(null, { status: 403 });
    return new Response(null, {
      status: 204,
      headers: responseHeaders(request, env, {
        "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Upload-Token",
        "Access-Control-Max-Age": "86400"
      })
    });
  }
  if (!isAllowedOrigin(request, env)) return errorJson(request, env, "Origin is not allowed.", 403);
  if (!env.DB) return errorJson(request, env, "D1 database binding DB is missing.", 500);
  if (path === "/health" && method === "GET") {
    const checks = { worker: "connected", database: "failed", storage: "failed", session_secret: env.SESSION_SECRET ? "configured" : "missing" };
    try {
      await env.DB.prepare("SELECT 1 AS ok").first();
      checks.database = "connected";
    } catch (error) {
      console.error("D1 health check failed:", error?.name, error?.message);
    }
    try {
      if (!env.ACTIVITY_IMAGES) throw new Error("R2 binding missing");
      await env.ACTIVITY_IMAGES.list({ limit: 1 });
      checks.storage = "connected";
    } catch (error) {
      console.error("R2 health check failed:", error?.name, error?.message);
    }
    const healthy = checks.database === "connected" && checks.storage === "connected" && checks.session_secret === "configured";
    return json(request, env, {
      success: healthy,
      message: healthy ? "Anbinum API, D1 and R2 are connected." : "Worker is running, but one or more dependencies need configuration.",
      checks
    }, healthy ? 200 : 503);
  }
  if (path === "/blood/districts" && method === "GET") {
    try {
      const rows = await env.DB.prepare("SELECT state, district FROM blood_districts WHERE is_active = 1 AND nearby_district IS NULL ORDER BY state, district").all();
      const relations = await env.DB.prepare("SELECT state, district, nearby_district FROM blood_districts WHERE is_active = 1 AND nearby_district IS NOT NULL ORDER BY state, district, nearby_district").all();
      const states = [...new Set(rows.results.map(row => row.state))];
      return json(request, env, { success: true, states, districts: rows.results, nearbyDistricts: relations.results });
    } catch (error) {
      console.error("Blood district lookup error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to load blood service districts.", 500);
    }
  }
  if (path === "/blood/availability" && method === "GET") {
    const bloodGroup = url.searchParams.get("blood_group") || "";
    const state = (url.searchParams.get("state") || "").trim();
    const district = (url.searchParams.get("district") || "").trim();
    const locality = (url.searchParams.get("locality") || "").trim().slice(0, 120);
    if (!BLOOD_GROUPS.has(bloodGroup)) return errorJson(request, env, "Select a valid blood group.", 400);
    if (!state || !district || state.length > 100 || district.length > 100) return errorJson(request, env, "Select a valid state and district.", 400);
    try {
      if (!await validateBloodLocation(env, state, district)) return errorJson(request, env, "The selected district is not available.", 400);
      const relationRows = await env.DB.prepare("SELECT nearby_district FROM blood_districts WHERE is_active = 1 AND nearby_district IS NOT NULL AND lower(state) = lower(?) AND lower(district) = lower(?) ORDER BY nearby_district").bind(state, district).all();
      const nearbyNames = [...new Set(relationRows.results.map(row => row.nearby_district).filter(Boolean))];
      const available = `${donorAvailabilitySql()} AND lower(blood_group) = lower(?) AND lower(state) = lower(?)`;
      const scalarCount = async (sql, bindings) => (await env.DB.prepare(sql).bind(...bindings).first())?.count || 0;
      const sameDistrict = await scalarCount(`SELECT COUNT(*) AS count FROM blood_donors WHERE ${available} AND lower(district) = lower(?)`, [bloodGroup, state, district]);
      const sameLocality = locality ? await scalarCount(`SELECT COUNT(*) AS count FROM blood_donors WHERE ${available} AND lower(district) = lower(?) AND lower(locality) = lower(?)`, [bloodGroup, state, district, locality]) : 0;
      const nearby = [];
      for (const nearbyDistrict of nearbyNames) {
        const count = await scalarCount(`SELECT COUNT(*) AS count FROM blood_donors WHERE ${available} AND lower(district) = lower(?)`, [bloodGroup, state, nearbyDistrict]);
        if (count) nearby.push({ district: nearbyDistrict, availableDonors: count });
      }
      return json(request, env, { success: true, bloodGroup, state, district, availableDonors: sameDistrict + nearby.reduce((sum, item) => sum + item.availableDonors, 0), sameDistrictAvailable: sameDistrict, sameLocalityAvailable: sameLocality, nearbyDistricts: nearby, disclaimer: "Availability is not a guarantee of donation or medical compatibility. Confirm eligibility and compatibility with a hospital or licensed blood bank." });
    } catch (error) {
      console.error("Blood availability lookup error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to check donor availability.", 500);
    }
  }
  if (path === "/blood/donors" && method === "POST") {
    const parsed = await readJson(request);
    if (parsed.error) return errorJson(request, env, parsed.error, 400);
    const validation = bloodRequestFields(parsed.data, true);
    if (validation.error) return errorJson(request, env, validation.error, 400);
    const data = validation.data;
    try {
      if (!await validateBloodLocation(env, data.state, data.district)) return errorJson(request, env, "The selected district is not available.", 400);
      await ensureBloodDonorAdminColumns(env);
      await env.DB.prepare(`INSERT INTO blood_donors (full_name, phone, email, gender, age, blood_group, state, district, locality, pincode, last_donation_date, contact_consent, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`).bind(data.full_name, data.phone, data.email, data.gender, data.age, data.blood_group, data.state, data.district, data.locality, data.pincode, data.last_donation_date, data.contact_consent).run();
      scheduleAdminNotification(context, env, "blood_donor_submission", "");
      return json(request, env, { success: true, message: "Thank you. Your donor registration has been received." }, 201);
    } catch (error) {
      console.error("Blood donor registration error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to register as a blood donor.", 500);
    }
  }
  if (path === "/blood/requests" && method === "POST") {
    const parsed = await readJson(request);
    if (parsed.error) return errorJson(request, env, parsed.error, 400);
    const validation = bloodRequestFields(parsed.data, false);
    if (validation.error) return errorJson(request, env, validation.error, 400);
    const data = validation.data;
    try {
      if (!await validateBloodLocation(env, data.state, data.district)) return errorJson(request, env, "The selected district is not available.", 400);
      const inserted = await env.DB.prepare(`INSERT INTO blood_requests (requester_phone, requester_email, patient_name, age, pincode, blood_group, units_required, hospital_name, state, district, locality, required_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`).bind(data.requester_phone, data.requester_email, data.patient_name, data.age, data.pincode, data.blood_group, data.units_required, data.hospital_name, data.state, data.district, data.locality, data.required_date).run();
      scheduleAdminNotification(context, env, "blood_request_submission", "");
      return json(request, env, { success: true, message: "Your blood request has been submitted.", requestId: inserted.meta?.last_row_id ?? null }, 201);
    } catch (error) {
      console.error("Blood request submission error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to submit the blood request.", 500);
    }
  }
  if ((path === "/admin/blood/donors" || path.startsWith("/admin/blood/donors/")) && (method === "GET" || method === "PATCH" || method === "DELETE")) {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    if (method === "GET" && path === "/admin/blood/donors") {
      try {
        await ensureBloodDonorAdminColumns(env);
        const search = (url.searchParams.get("search") || "").trim().slice(0, 100);
        const bloodGroup = (url.searchParams.get("blood_group") || "").trim();
        const daysSinceDonation = (url.searchParams.get("days_since_donation") || "").trim();
        const ageRange = (url.searchParams.get("age_range") || "").trim();
        if (bloodGroup && !BLOOD_GROUPS.has(bloodGroup)) return errorJson(request, env, "Select a valid blood group.", 400);
        if (daysSinceDonation && !["30", "60", "90", "120", "120_plus"].includes(daysSinceDonation)) return errorJson(request, env, "Select a valid donation-age filter.", 400);
        if (ageRange && !["under_18", "18_25", "26_35", "36_45", "46_60", "above_60"].includes(ageRange)) return errorJson(request, env, "Select a valid age filter.", 400);
        const filters = [];
        const params = [];
        if (search) { const term = `%${search}%`; filters.push("(full_name LIKE ? OR phone LIKE ? OR blood_group LIKE ? OR state LIKE ? OR district LIKE ? OR locality LIKE ?)"); params.push(term, term, term, term, term, term); }
        if (bloodGroup) { filters.push("blood_group = ?"); params.push(bloodGroup); }
        if (daysSinceDonation) {
          const days = daysSinceDonation === "120_plus" ? 120 : Number(daysSinceDonation);
          filters.push("last_donation_date IS NOT NULL AND trim(last_donation_date) <> '' AND julianday('now') - julianday(last_donation_date) >= ?"); params.push(days);
        }
        if (ageRange) {
          const ageFilters = { under_18: ["age < ?", 18], "18_25": ["age BETWEEN ? AND ?", 18, 25], "26_35": ["age BETWEEN ? AND ?", 26, 35], "36_45": ["age BETWEEN ? AND ?", 36, 45], "46_60": ["age BETWEEN ? AND ?", 46, 60], above_60: ["age > ?", 60] };
          const selected = ageFilters[ageRange]; filters.push(selected[0]); params.push(...selected.slice(1));
        }
        const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
        const result = await env.DB.prepare(`SELECT id, full_name, phone, email, gender, age, blood_group, state, district, locality, pincode, last_donation_date, contact_consent, application_status, admin_notes, created_at, updated_at FROM blood_donors ${where} ORDER BY created_at DESC`).bind(...params).all();
        return json(request, env, { success: true, total: result.results.length, donors: result.results });
      } catch (error) { console.error("Blood donor list error:", error?.name, error?.message); return errorJson(request, env, "Unable to fetch blood donors.", 500); }
    }
    const donorMatch = path.match(/^\/admin\/blood\/donors\/([^/]+)$/);
    if (method === "PATCH") {
      if (!donorMatch) return errorJson(request, env, "Use a donor ID to update a donor.", 404);
      const parsed = await readJson(request); if (parsed.error) return errorJson(request, env, parsed.error, 400);
      const body = parsed.data || {}; const allowed = ["pending", "approved", "rejected"];
      if (!allowed.includes(body.application_status)) return errorJson(request, env, "Select a valid donor application status.", 400);
      if (body.admin_notes != null && (typeof body.admin_notes !== "string" || body.admin_notes.trim().length > 2000)) return errorJson(request, env, "Admin notes must be text up to 2000 characters.", 400);
      try { await ensureBloodDonorAdminColumns(env); const result = await env.DB.prepare("UPDATE blood_donors SET application_status = ?, admin_notes = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").bind(body.application_status, body.admin_notes?.trim() || null, decodeURIComponent(donorMatch[1])).run(); if (!result.meta?.changes) return errorJson(request, env, "Blood donor not found.", 404); return json(request, env, { success: true, message: "Donor details updated." }); }
      catch (error) { console.error("Blood donor update error:", error?.name, error?.message); return errorJson(request, env, "Unable to update this donor.", 500); }
    }
    if (method !== "DELETE") return errorJson(request, env, "Method not allowed.", 405);
    if (!donorMatch) return errorJson(request, env, "Use a donor ID to delete a donor.", 404);
    const donorId = decodeURIComponent(donorMatch[1]);
    try {
      const result = await env.DB.prepare("DELETE FROM blood_donors WHERE id = ?").bind(donorId).run();
      if (!result.meta?.changes) return errorJson(request, env, "Blood donor not found.", 404);
      return json(request, env, { success: true, message: "Blood donor deleted." });
    } catch (error) { console.error("Blood donor delete error:", error?.name, error?.message); return errorJson(request, env, "Unable to delete this blood donor.", 500); }
  }
  if (path.startsWith("/admin/blood/donors/") && method !== "DELETE") return errorJson(request, env, "Method not allowed.", 405);
  if (path === "/admin/blood/requests" && method === "GET") {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    try {
      const search = (url.searchParams.get("search") || "").trim().slice(0, 100);
      const bloodGroup = (url.searchParams.get("blood_group") || "").trim();
      const district = (url.searchParams.get("district") || "").trim().slice(0, 100);
      const status = (url.searchParams.get("status") || "").trim().toLowerCase();
      const fromDate = (url.searchParams.get("from") || "").trim();
      const toDate = (url.searchParams.get("to") || "").trim();
      if (bloodGroup && !BLOOD_GROUPS.has(bloodGroup)) return errorJson(request, env, "Select a valid blood group.", 400);
       if (status && !["pending", "unable", "completed", "all"].includes(status)) return errorJson(request, env, "Select a valid request status.", 400);
      for (const date of [fromDate, toDate]) if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return errorJson(request, env, "Date filters must use YYYY-MM-DD.", 400);
      const filters = [];
      const params = [];
      if (search) { const term = `%${search}%`; filters.push("(patient_name LIKE ? OR requester_phone LIKE ? OR requester_email LIKE ? OR hospital_name LIKE ? OR district LIKE ? OR locality LIKE ?)"); params.push(term, term, term, term, term, term); }
      if (bloodGroup) { filters.push("blood_group = ?"); params.push(bloodGroup); }
      if (district) { filters.push("lower(district) = lower(?)"); params.push(district); }
       if (status && status !== "all") {
         const statusSql = { pending: "lower(request_status) IN ('open', 'pending')", unable: "lower(request_status) IN ('unable', 'cancelled')", completed: "lower(request_status) IN ('completed', 'fulfilled', 'closed')" };
         filters.push(statusSql[status]);
       }
      if (fromDate) { filters.push("required_date >= ?"); params.push(fromDate); }
      if (toDate) { filters.push("required_date <= ?"); params.push(toDate); }
      const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
       const result = await env.DB.prepare(`SELECT id, requester_phone, requester_email, patient_name, age, pincode, blood_group, units_required, hospital_name, state, district, locality, required_date, request_status, admin_notes, created_at, updated_at FROM blood_requests ${where} ORDER BY created_at DESC`).bind(...params).all();
      return json(request, env, { success: true, total: result.results.length, requests: result.results });
    } catch (error) { console.error("Blood request list error:", error?.name, error?.message); return errorJson(request, env, "Unable to fetch blood requests.", 500); }
  }
  const bloodRequestUpdateMatch = path.match(/^\/admin\/blood\/requests\/([^/]+)$/);
  if (bloodRequestUpdateMatch && method === "PATCH") {
    const admin = await requireAdmin(request, env); if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    const parsed = await readJson(request); if (parsed.error) return errorJson(request, env, parsed.error, 400);
    const body = parsed.data || {}; const statusMap = { pending: "open", unable: "unable", completed: "completed" };
    if (!statusMap[body.request_status]) return errorJson(request, env, "Select Pending, Unable, or Completed.", 400);
    if (body.admin_notes != null && (typeof body.admin_notes !== "string" || body.admin_notes.trim().length > 2000)) return errorJson(request, env, "Admin notes must be text up to 2000 characters.", 400);
    try { const result = await env.DB.prepare("UPDATE blood_requests SET request_status = ?, admin_notes = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").bind(statusMap[body.request_status], body.admin_notes?.trim() || null, decodeURIComponent(bloodRequestUpdateMatch[1])).run(); if (!result.meta?.changes) return errorJson(request, env, "Blood request not found.", 404); return json(request, env, { success: true, message: "Blood request updated." }); }
    catch (error) { console.error("Blood request update error:", error?.name, error?.message); return errorJson(request, env, "Unable to update this blood request.", 500); }
  }
  if (path.startsWith("/admin/blood/requests") && method !== "GET") return errorJson(request, env, "Method not allowed.", 405);
  const bloodMatch = path.match(/^\/admin\/blood\/matches\/([^/]+)$/);
  if (bloodMatch && method === "GET") {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    const requestId = decodeURIComponent(bloodMatch[1]);
    try {
      const bloodRequest = await env.DB.prepare("SELECT id, blood_group, state, district, locality FROM blood_requests WHERE id = ?").bind(requestId).first();
      if (!bloodRequest) return errorJson(request, env, "Blood request not found.", 404);
      const relationRows = await env.DB.prepare("SELECT nearby_district FROM blood_districts WHERE is_active = 1 AND nearby_district IS NOT NULL AND lower(state) = lower(?) AND lower(district) = lower(?) ORDER BY nearby_district").bind(bloodRequest.state, bloodRequest.district).all();
      const nearby = [...new Set(relationRows.results.map(row => row.nearby_district).filter(Boolean))];
       const districtRows = await env.DB.prepare(`SELECT id, full_name, phone, email, gender, age, blood_group, state, district, locality, pincode, last_donation_date, contact_consent, created_at, updated_at FROM blood_donors WHERE ${donorAvailabilitySql()} AND lower(blood_group) = lower(?) AND lower(state) = lower(?) AND lower(district) = lower(?) ORDER BY CASE WHEN lower(locality) = lower(?) THEN 0 ELSE 1 END, created_at DESC`).bind(bloodRequest.blood_group, bloodRequest.state, bloodRequest.district, bloodRequest.locality).all();
      const nearbyDonors = [];
      for (const district of nearby) {
         const rows = await env.DB.prepare(`SELECT id, full_name, phone, email, gender, age, blood_group, state, district, locality, pincode, last_donation_date, contact_consent, created_at, updated_at FROM blood_donors WHERE ${donorAvailabilitySql()} AND lower(blood_group) = lower(?) AND lower(state) = lower(?) AND lower(district) = lower(?) ORDER BY CASE WHEN lower(locality) = lower(?) THEN 0 ELSE 1 END, created_at DESC`).bind(bloodRequest.blood_group, bloodRequest.state, district, bloodRequest.locality).all();
        nearbyDonors.push(...rows.results);
      }
      return json(request, env, { success: true, donors: [...districtRows.results, ...nearbyDonors], disclaimer: "This is an availability match only. A hospital or licensed blood bank must confirm donor eligibility and compatibility." });
    } catch (error) { console.error("Blood donor match error:", error?.name, error?.message); return errorJson(request, env, "Unable to find donor matches.", 500); }
  }
  if (path === "/admin/login" && method === "POST") {
    if (!env.SESSION_SECRET) return errorJson(request, env, "SESSION_SECRET is not configured.", 500);
    const parsed = await readJson(request);
    if (parsed.error) return errorJson(request, env, parsed.error, 400);
    const username = typeof parsed.data.username === "string" ? parsed.data.username.trim() : "";
    const password = parsed.data.password;
    if (!username || typeof password !== "string" || !password) {
      return errorJson(request, env, "Username and password are required.", 400);
    }
    try {
      const admin = await env.DB.prepare(
        "SELECT admin_id, username, password_hash, role FROM admins WHERE lower(username) = lower(?)"
      ).bind(username).first();
      if (!admin || admin.role !== "Admin" || !await verifyPassword(password, admin.password_hash)) {
        return errorJson(request, env, "Invalid username or password.", 401);
      }
      const now = Math.floor(Date.now() / 1e3);
      const token = await signSession({
        admin_id: admin.admin_id,
        username: admin.username,
        role: admin.role,
        iat: now,
        exp: now + SESSION_DURATION
      }, env.SESSION_SECRET);
      return json(request, env, {
        success: true,
        message: "Login successful.",
        admin: { admin_id: admin.admin_id, username: admin.username, role: admin.role }
      }, 200, { "Set-Cookie": sessionCookie(token) });
    } catch (error) {
      console.error("Admin login error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to process login.", 500);
    }
  }
  if (path === "/admin/me" && method === "GET") {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Please log in.", 401);
    return json(request, env, { success: true, admin });
  }
  if (path === "/admin/push-subscriptions" && method === "POST") {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Please log in.", 401);
    const parsed = await readJson(request);
    if (parsed.error) return errorJson(request, env, parsed.error, 400);
    const validation = validatePushSubscription(parsed.data);
    if (validation.error) return errorJson(request, env, validation.error, 400);
    try {
      const id = crypto.randomUUID();
      await env.DB.prepare(`
        INSERT INTO admin_push_subscriptions (id, admin_id, endpoint, p256dh, auth, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        ON CONFLICT(endpoint) DO UPDATE SET
          admin_id = excluded.admin_id,
          p256dh = excluded.p256dh,
          auth = excluded.auth,
          updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      `).bind(id, admin.admin_id, validation.data.endpoint, validation.data.p256dh, validation.data.auth).run();
      return json(request, env, { success: true, message: "This device is registered for admin notifications." }, 201);
    } catch (error) {
      console.error("Admin push subscription save error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to save this push subscription.", 500);
    }
  }
  if (path === "/admin/push-subscriptions" && method === "DELETE") {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Please log in.", 401);
    const parsed = await readJson(request);
    if (parsed.error) return errorJson(request, env, parsed.error, 400);
    if (typeof parsed.data.endpoint !== "string" || parsed.data.endpoint.length > 2048) {
      return errorJson(request, env, "A valid push endpoint is required.", 400);
    }
    try {
      const result = await env.DB.prepare(
        "DELETE FROM admin_push_subscriptions WHERE admin_id = ? AND endpoint = ?"
      ).bind(admin.admin_id, parsed.data.endpoint).run();
      return json(request, env, { success: true, removed: Boolean(result.meta.changes) });
    } catch (error) {
      console.error("Admin push subscription delete error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to remove this push subscription.", 500);
    }
  }
  if (path === "/admin/logout" && method === "POST") {
    return json(request, env, { success: true, message: "Logged out successfully." }, 200, {
      "Set-Cookie": clearSessionCookie()
    });
  }
  if (path === "/volunteers" && method === "POST") {
    const parsed = await readJson(request);
    if (parsed.error) return errorJson(request, env, parsed.error, 400);
    const validation = validateVolunteer(parsed.data);
    if (validation.error) return errorJson(request, env, validation.error, 400);
    const data = validation.data;
    try {
      const duplicate = await env.DB.prepare(
        "SELECT id FROM volunteers WHERE lower(email) = lower(?) LIMIT 1"
      ).bind(data.email).first();
      if (duplicate) return errorJson(request, env, "This email is already registered as a volunteer.", 409);
      const id = crypto.randomUUID();
      const statements = [env.DB.prepare(`
        INSERT INTO volunteers (id, full_name, email, mobile, city, occupation, preferred_activities, message)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(id, data.full_name, data.email, data.mobile, data.city, data.occupation, data.preferred_activities, data.message)];
      for (const value of data.availability) {
        statements.push(env.DB.prepare(
          "INSERT INTO volunteer_availability (volunteer_id, availability) VALUES (?, ?)"
        ).bind(id, value));
      }
      await env.DB.batch(statements);
      scheduleAdminNotification(context, env, "volunteer_submission", data.full_name);
      const volunteer = await env.DB.prepare("SELECT * FROM volunteers WHERE id = ?").bind(id).first();
      return json(request, env, {
        success: true,
        message: "Volunteer registration submitted successfully.",
        volunteer: await volunteerWithAvailability(env, volunteer)
      }, 201);
    } catch (error) {
      console.error("Volunteer registration error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to register volunteer.", 500);
    }
  }
  if (path === "/volunteers" && method === "GET") {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    try {
      await ensureUnifiedIdCardTables(env);
      const [volunteers, cardsResult] = await Promise.all([
        listVolunteers(env),
        env.DB.prepare("SELECT * FROM id_card WHERE person_type = 'VOLUNTEER'").all()
      ]);
      const cardsByPerson = /* @__PURE__ */ new Map();
      for (const card of cardsResult.results || []) {
        cardsByPerson.set(String(card.person_id), formatIdCard(card));
      }
      const enriched = volunteers.map((volunteer) => ({
        ...volunteer,
        card: cardsByPerson.get(String(volunteer.id)) || null
      }));
      return json(request, env, { success: true, total: enriched.length, volunteers: enriched });
    } catch (error) {
      console.error("Volunteer list error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to fetch volunteers.", 500);
    }
  }
  if (path === "/volunteers/count" && method === "GET") {
    try {
      const result = await env.DB.prepare("SELECT COUNT(*) AS total FROM volunteers").first();
      return json(request, env, { success: true, total: Number(result?.total ?? 0) });
    } catch (error) {
      console.error("Public volunteer count error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to fetch the volunteer count.", 500);
    }
  }
  const volunteerCardMatch = path.match(/^\/volunteers\/([^/]+)\/id-card$/);
  if (volunteerCardMatch) {
    if (method !== "POST") return errorJson(request, env, "Method not allowed.", 405);
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    const volunteerId = decodeURIComponent(volunteerCardMatch[1]);
    try {
      return await issueIdCard(request, env, "VOLUNTEER", volunteerId);
    } catch (error) {
      console.error("Volunteer ID card issuance error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to issue volunteer ID card.", 500);
    }
  }
  const volunteerMatch = path.match(/^\/volunteers\/([^/]+)$/);
  if (volunteerMatch) {
    const volunteerId = decodeURIComponent(volunteerMatch[1]);
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    if (method === "GET") {
      await ensureUnifiedIdCardTables(env);
      const volunteer = await env.DB.prepare("SELECT * FROM volunteers WHERE id = ?").bind(volunteerId).first();
      if (!volunteer) return errorJson(request, env, "Volunteer not found.", 404);
      const card = await env.DB.prepare(
        "SELECT * FROM id_card WHERE person_type = 'VOLUNTEER' AND person_id = ? LIMIT 1"
      ).bind(volunteerId).first();
      return json(request, env, { success: true, volunteer: { ...(await volunteerWithAvailability(env, volunteer)), card: formatIdCard(card) } });
    }
    if (method === "PATCH") {
      const parsed = await readJson(request);
      if (parsed.error) return errorJson(request, env, parsed.error, 400);
      const validation = validateVolunteer(parsed.data, true);
      if (validation.error) return errorJson(request, env, validation.error, 400);
      const data = validation.data;
      const fields = VOLUNTEER_FIELDS.filter((field) => Object.hasOwn(data, field));
      if (Object.hasOwn(data, "status")) fields.push("status");
      if (fields.length === 0 && data.availability === void 0) {
        return errorJson(request, env, "No valid fields provided for update.", 400);
      }
      await ensureUnifiedIdCardTables(env);
      const existing = await env.DB.prepare("SELECT id FROM volunteers WHERE id = ?").bind(volunteerId).first();
      if (!existing) return errorJson(request, env, "Volunteer not found.", 404);
      try {
        const statements = [];
        if (fields.length > 0) {
          const assignments = fields.map((field) => `${field} = ?`).join(", ");
          statements.push(env.DB.prepare(`UPDATE volunteers SET ${assignments}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`).bind(...fields.map((field) => data[field]), volunteerId));
        }
        if (data.availability !== void 0) {
          statements.push(env.DB.prepare("DELETE FROM volunteer_availability WHERE volunteer_id = ?").bind(volunteerId));
          for (const value of data.availability) {
            statements.push(env.DB.prepare("INSERT INTO volunteer_availability (volunteer_id, availability) VALUES (?, ?)").bind(volunteerId, value));
          }
        }
        if (statements.length) await env.DB.batch(statements);
        if (data.status === "Rejected" || data.status === "Pending") {
          const nextCardStatus = data.status === "Rejected" ? "revoked" : "inactive";
          const nextMembershipStatus = data.status === "Rejected" ? "suspended" : "pending";
          await env.DB.prepare(
            "UPDATE id_card SET membership_status = ?, card_status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE person_type = 'VOLUNTEER' AND person_id = ?"
          ).bind(nextMembershipStatus, nextCardStatus, volunteerId).run();
        } else if (data.status === "Approved") {
          await env.DB.prepare(
            "UPDATE id_card SET membership_status = 'active', card_status = 'active', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE person_type = 'VOLUNTEER' AND person_id = ? AND card_status IN ('inactive', 'revoked')"
          ).bind(volunteerId).run();
        }
        const updated = await env.DB.prepare("SELECT * FROM volunteers WHERE id = ?").bind(volunteerId).first();
        const card = await env.DB.prepare(
          "SELECT * FROM id_card WHERE person_type = 'VOLUNTEER' AND person_id = ? LIMIT 1"
        ).bind(volunteerId).first();
        return json(request, env, {
          success: true,
          message: "Volunteer updated successfully.",
          volunteer: { ...(await volunteerWithAvailability(env, updated)), card: formatIdCard(card) }
        });
      } catch (error) {
        console.error("Volunteer update error:", error?.name, error?.message);
        return errorJson(request, env, "Unable to update volunteer.", 500);
      }
    }
    if (method === "DELETE") {
      await ensureUnifiedIdCardTables(env);
      const existing = await env.DB.prepare("SELECT id FROM volunteers WHERE id = ?").bind(volunteerId).first();
      if (!existing) return errorJson(request, env, "Volunteer not found.", 404);
      await env.DB.batch([
        env.DB.prepare("DELETE FROM id_card WHERE person_type = 'VOLUNTEER' AND person_id = ?").bind(volunteerId),
        env.DB.prepare("DELETE FROM volunteer_availability WHERE volunteer_id = ?").bind(volunteerId),
        env.DB.prepare("DELETE FROM volunteers WHERE id = ?").bind(volunteerId)
      ]);
      return json(request, env, { success: true, message: "Volunteer deleted successfully." });
    }
    return errorJson(request, env, "Method not allowed.", 405);
  }
  if (path === "/trustees" && method === "GET") {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    try {
      await ensureUnifiedIdCardTables(env);
      const trusteeCols = await getTableColumns(env, "trustees");
      if (!trusteeCols.size) {
        return json(request, env, { success: true, total: 0, trustees: [] });
      }
      const idCol = trusteeCols.has("id") ? "id" : trusteeCols.has("trustee_id") ? "trustee_id" : "rowid";
      const [trusteesResult, cardsResult] = await Promise.all([
        env.DB.prepare(`SELECT * FROM trustees ORDER BY ${idCol} ASC`).all(),
        env.DB.prepare("SELECT * FROM id_card WHERE person_type = 'TRUSTEE'").all()
      ]);
      const cardsByTrustee = /* @__PURE__ */ new Map();
      for (const card of cardsResult.results || []) {
        cardsByTrustee.set(String(card.person_id), card);
      }
      const trustees = (trusteesResult.results || [])
        .map((row) => normalizeTrusteeRecord(row))
        .sort(sortTrusteesById)
        .map((normalized) => ({
          ...normalized,
          eligible: isTrusteeEligible(normalized),
          card: formatIdCard(cardsByTrustee.get(normalized.id) || null, normalized.photo_url, {
            designation: normalized.designation
          })
        }));
      return json(request, env, { success: true, total: trustees.length, trustees });
    } catch (error) {
      console.error("Trustee list error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to fetch trustees.", 500);
    }
  }
  const trusteePhotoMatch = path.match(/^\/trustees\/([^/]+)\/photo$/);
  if (trusteePhotoMatch) {
    if (method !== "POST") return errorJson(request, env, "Method not allowed.", 405);
    const trusteeId = decodeURIComponent(trusteePhotoMatch[1]);
    try {
      return await handleTrusteePhotoUpload(request, env, trusteeId);
    } catch (error) {
      console.error("Trustee photo upload error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to upload trustee photo.", 500);
    }
  }
  const trusteeCardMatch = path.match(/^\/trustees\/([^/]+)\/id-card$/);
  if (trusteeCardMatch) {
    if (method !== "POST") return errorJson(request, env, "Method not allowed.", 405);
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    const trusteeId = decodeURIComponent(trusteeCardMatch[1]);
    try {
      return await issueIdCard(request, env, "TRUSTEE", trusteeId);
    } catch (error) {
      console.error("Trustee ID card issuance error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to issue trustee ID card.", 500);
    }
  }
  const trusteeMatch = path.match(/^\/trustees\/([^/]+)$/);
  if (trusteeMatch) {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    const trusteeId = decodeURIComponent(trusteeMatch[1]);
    await ensureUnifiedIdCardTables(env);
    const trusteeCols = await getTableColumns(env, "trustees");
    const idCol = trusteeCols.has("id") ? "id" : trusteeCols.has("trustee_id") ? "trustee_id" : null;
    if (!idCol) return errorJson(request, env, "Trustees table is not available in D1.", 500);
    if (method === "GET") {
      const row = await env.DB.prepare(`SELECT * FROM trustees WHERE ${idCol} = ? LIMIT 1`).bind(trusteeId).first();
      if (!row) return errorJson(request, env, "Trustee record not found.", 404);
      const normalized = normalizeTrusteeRecord(row);
      const card = await env.DB.prepare(
        "SELECT * FROM id_card WHERE person_type = 'TRUSTEE' AND person_id = ? LIMIT 1"
      ).bind(normalized.id).first();
      return json(request, env, {
        success: true,
        trustee: {
          ...normalized,
          eligible: isTrusteeEligible(normalized),
          card: formatIdCard(card, normalized.photo_url, { designation: normalized.designation })
        }
      });
    }
    if (method === "PATCH") {
      const parsed = await readJson(request);
      if (parsed.error) return errorJson(request, env, parsed.error, 400);
      const validation = validateTrusteeUpdate(parsed.data);
      if (validation.error) return errorJson(request, env, validation.error, 400);
      const data = validation.data;
      const editableFields = Object.keys(data).filter((field) => trusteeCols.has(field));
      if (!editableFields.length) {
        return errorJson(request, env, "No valid editable fields provided for update.", 400);
      }
      const existing = await env.DB.prepare(`SELECT * FROM trustees WHERE ${idCol} = ? LIMIT 1`).bind(trusteeId).first();
      if (!existing) return errorJson(request, env, "Trustee record not found.", 404);
      try {
        const sets = editableFields.map((field) => `${field} = ?`);
        if (trusteeCols.has("updated_at")) {
          sets.push("updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')");
        }
        await env.DB.prepare(
          `UPDATE trustees SET ${sets.join(", ")} WHERE ${idCol} = ?`
        ).bind(...editableFields.map((field) => data[field]), trusteeId).run();
        const updatedRow = await env.DB.prepare(`SELECT * FROM trustees WHERE ${idCol} = ? LIMIT 1`).bind(trusteeId).first();
        const normalized = normalizeTrusteeRecord(updatedRow);
        const card = await syncTrusteeIdCard(env, normalized);
        if (Object.hasOwn(data, "photo_url") && existing.photo_url && existing.photo_url !== normalized.photo_url) {
          try {
            await removeMemberR2Object(env, existing.photo_url);
          } catch (cleanupError) {
            console.error("Previous trustee photo cleanup error:", cleanupError?.name, cleanupError?.message);
          }
        }
        return json(request, env, {
          success: true,
          message: `Trustee details updated for ${normalized.full_name}.`,
          trustee: { ...normalized, eligible: isTrusteeEligible(normalized), card }
        });
      } catch (error) {
        console.error("Trustee update error:", error?.name, error?.message);
        return errorJson(request, env, "Unable to update trustee details.", 500);
      }
    }
    return errorJson(request, env, "Method not allowed.", 405);
  }
  if (path === "/id-cards/issue" && method === "POST") {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    const parsed = await readJson(request);
    if (parsed.error) return errorJson(request, env, parsed.error, 400);
    try {
      return await issueIdCard(request, env, parsed.data.person_type, parsed.data.person_id);
    } catch (error) {
      console.error("ID card issuance error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to issue ID card.", 500);
    }
  }
  if (path === "/id-cards" && method === "GET") {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    try {
      await ensureUnifiedIdCardTables(env);
      const rawType = (url.searchParams.get("person_type") || "").trim();
      const filterType = rawType ? normalizePersonType(rawType) : null;
      if (rawType && !filterType) {
        return errorJson(request, env, "Invalid person_type filter. Use TRUSTEE, MEMBER, or VOLUNTEER.", 400);
      }
      const statusFilter = (url.searchParams.get("status") || "").trim().toLowerCase();
      if (statusFilter && !["active", "revoked", "all"].includes(statusFilter)) {
        return errorJson(request, env, "Invalid status filter.", 400);
      }
      const search = (url.searchParams.get("search") || "").trim().slice(0, 100).toLowerCase();
      const conditions = [];
      const params = [];
      if (filterType) {
        conditions.push("upper(person_type) = ?");
        params.push(filterType);
      }
      if (statusFilter === "active") {
        conditions.push("lower(card_status) = 'active'");
      } else if (statusFilter === "revoked") {
        conditions.push("lower(card_status) <> 'active'");
      }
      if (search) {
        const term = `%${search}%`;
        conditions.push("(lower(person_name) LIKE ? OR lower(membership_number) LIKE ? OR lower(member_slug) LIKE ?)");
        params.push(term, term, term);
      }
      const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
      const [trusteeCols, volunteerCols] = await Promise.all([
        getTableColumns(env, "trustees"),
        getTableColumns(env, "volunteers")
      ]);
      const [cardsResult, memberPhotosResult, trusteesResult, volunteerPhotosResult] = await Promise.all([
        env.DB.prepare(`SELECT * FROM id_card ${where} ORDER BY created_at DESC, id DESC`).bind(...params).all(),
        env.DB.prepare("SELECT id, photo_url FROM membership_applications WHERE photo_url IS NOT NULL AND trim(photo_url) <> ''").all(),
        trusteeCols.size ? env.DB.prepare("SELECT * FROM trustees").all() : Promise.resolve({ results: [] }),
        volunteerCols.has("photo_url") ? env.DB.prepare("SELECT id, photo_url FROM volunteers WHERE photo_url IS NOT NULL AND trim(photo_url) <> ''").all() : Promise.resolve({ results: [] })
      ]);
      const memberPhotos = /* @__PURE__ */ new Map();
      for (const row of memberPhotosResult.results || []) {
        memberPhotos.set(String(row.id), String(row.photo_url));
      }
      const trusteeInfo = /* @__PURE__ */ new Map();
      for (const row of trusteesResult.results || []) {
        const normalized = normalizeTrusteeRecord(row);
        trusteeInfo.set(normalized.id, normalized);
      }
      const volunteerPhotos = /* @__PURE__ */ new Map();
      for (const row of volunteerPhotosResult.results || []) {
        volunteerPhotos.set(String(row.id), String(row.photo_url));
      }
      const cards = (cardsResult.results || []).map((row) => {
        const type = String(row.person_type).toUpperCase();
        const pid = String(row.person_id);
        if (type === "MEMBER") return formatIdCard(row, memberPhotos.get(pid) || "");
        if (type === "VOLUNTEER") return formatIdCard(row, volunteerPhotos.get(pid) || "");
        if (type === "TRUSTEE") {
          const info = trusteeInfo.get(pid);
          return formatIdCard(row, info?.photo_url || "", { designation: info?.designation || "" });
        }
        return formatIdCard(row);
      });
      return json(request, env, { success: true, total: cards.length, cards });
    } catch (error) {
      console.error("ID card list error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to fetch ID cards.", 500);
    }
  }
  const idCardStatusMatch = path.match(/^\/id-cards\/([^/]+)\/status$/);
  const idCardMatch = path.match(/^\/id-cards\/([^/]+)$/);
  if (idCardStatusMatch || idCardMatch) {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    const cardIdentifier = decodeURIComponent((idCardStatusMatch || idCardMatch)[1]);
    await ensureUnifiedIdCardTables(env);
    const loadCardMeta = async (row) => {
      if (!row || String(row.person_type).toUpperCase() !== "TRUSTEE") return formatIdCard(row);
      const trusteeCols = await getTableColumns(env, "trustees");
      const idCol = trusteeCols.has("id") ? "id" : trusteeCols.has("trustee_id") ? "trustee_id" : null;
      if (!idCol) return formatIdCard(row);
      const trusteeRow = await env.DB.prepare(`SELECT * FROM trustees WHERE ${idCol} = ? LIMIT 1`).bind(row.person_id).first();
      if (!trusteeRow) return formatIdCard(row);
      const normalized = normalizeTrusteeRecord(trusteeRow);
      return formatIdCard(row, normalized.photo_url, { designation: normalized.designation });
    };
    if (method === "GET" && idCardMatch) {
      const card = await env.DB.prepare(
        "SELECT * FROM id_card WHERE id = ? OR lower(membership_number) = lower(?) LIMIT 1"
      ).bind(cardIdentifier, cardIdentifier).first();
      if (!card) return errorJson(request, env, "ID card not found.", 404);
      return json(request, env, { success: true, card: await loadCardMeta(card) });
    }
    if (method === "PATCH") {
      const parsed = await readJson(request);
      if (parsed.error) return errorJson(request, env, parsed.error, 400);
      const body = parsed.data || {};
      const nextCardStatus = typeof body.card_status === "string" ? body.card_status.trim().toLowerCase() : "";
      const nextMembershipStatus = typeof body.membership_status === "string" ? body.membership_status.trim().toLowerCase() : "";
      if (!nextCardStatus && !nextMembershipStatus) {
        return errorJson(request, env, "Provide card_status or membership_status.", 400);
      }
      if (nextCardStatus && !CARD_STATUSES.has(nextCardStatus)) {
        return errorJson(request, env, "Invalid card_status value.", 400);
      }
      if (nextMembershipStatus && !CARD_STATUSES.has(nextMembershipStatus)) {
        return errorJson(request, env, "Invalid membership_status value.", 400);
      }
      const existing = await env.DB.prepare(
        "SELECT * FROM id_card WHERE id = ? OR lower(membership_number) = lower(?) LIMIT 1"
      ).bind(cardIdentifier, cardIdentifier).first();
      if (!existing) return errorJson(request, env, "ID card not found.", 404);
      const finalCardStatus = nextCardStatus || existing.card_status;
      const finalMembershipStatus = nextMembershipStatus || (finalCardStatus === "revoked" ? "suspended" : finalCardStatus === "active" ? "active" : existing.membership_status);
      await env.DB.prepare(
        "UPDATE id_card SET card_status = ?, membership_status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?"
      ).bind(finalCardStatus, finalMembershipStatus, existing.id).run();
      const updated = await env.DB.prepare("SELECT * FROM id_card WHERE id = ?").bind(existing.id).first();
      return json(request, env, {
        success: true,
        message: finalCardStatus === "revoked" ? `ID card ${updated.membership_number} revoked.` : `ID card ${updated.membership_number} updated.`,
        card: await loadCardMeta(updated)
      });
    }
    return errorJson(request, env, "Method not allowed.", 405);
  }
  const memberVerifyMatch = path.match(/^\/members\/verify\/([^/]+)$/);
  if (memberVerifyMatch && method === "GET") {
    let slug;
    try {
      slug = decodeURIComponent(memberVerifyMatch[1]).trim();
    } catch {
      return errorJson(request, env, "Invalid verification code.", 400);
    }
    if (!slug || slug.length > 128) {
      return errorJson(request, env, "Membership credential not found.", 404);
    }
    try {
      await ensureUnifiedIdCardTables(env);
      const row = await env.DB.prepare(`
        SELECT *
        FROM id_card
        WHERE lower(member_slug) = lower(?) OR lower(membership_number) = lower(?)
        LIMIT 1
      `).bind(slug, slug).first();
      if (!row) {
        return errorJson(request, env, "Membership credential not found.", 404);
      }
      const personType = normalizePersonType(row.person_type);
      let sourcePhoto = "";
      let sourceDesignation = "";
      let sourceApproved = false;
      if (personType === "MEMBER") {
        const app = await env.DB.prepare("SELECT status, photo_url FROM membership_applications WHERE id = ?").bind(row.person_id).first();
        if (app && app.status === "Approved") {
          sourceApproved = true;
          sourcePhoto = String(app.photo_url || "").trim();
        }
      } else if (personType === "VOLUNTEER") {
        const vol = await env.DB.prepare("SELECT * FROM volunteers WHERE id = ?").bind(row.person_id).first();
        if (vol && vol.status === "Approved") {
          sourceApproved = true;
          sourcePhoto = String(vol.photo_url || "").trim();
        }
      } else if (personType === "TRUSTEE") {
        const trusteeCols = await getTableColumns(env, "trustees");
        const idCol = trusteeCols.has("id") ? "id" : trusteeCols.has("trustee_id") ? "trustee_id" : null;
        if (idCol) {
          const trusteeRow = await env.DB.prepare(`SELECT * FROM trustees WHERE ${idCol} = ? LIMIT 1`).bind(row.person_id).first();
          if (trusteeRow) {
            const normalized = normalizeTrusteeRecord(trusteeRow);
            if (isTrusteeEligible(normalized)) {
              sourceApproved = true;
              sourcePhoto = normalized.photo_url;
              sourceDesignation = normalized.designation;
            }
          }
        }
      }
      if (!sourceApproved) {
        return errorJson(request, env, "Membership credential not found.", 404);
      }
      const todayIso = new Date().toISOString().slice(0, 10);
      const isExpired = Boolean(row.valid_until && row.valid_until < todayIso);
      const isRevoked = String(row.card_status || "").toLowerCase() === "revoked";
      const effectiveMembershipStatus = isRevoked ? "suspended" : isExpired ? "expired" : row.membership_status;
      const isValid = effectiveMembershipStatus === "active" && String(row.card_status || "").toLowerCase() === "active";
      const resolvedPhoto = String(sourcePhoto || row.photo_url || "").trim() || null;
      return json(request, env, {
        success: true,
        valid: isValid,
        verified_at: new Date().toISOString(),
        member: {
          person_type: personType,
          full_name: row.person_name,
          photo_url: resolvedPhoto,
          membership_number: row.membership_number,
          member_slug: row.member_slug,
          membership_category: row.membership_category,
          ...(sourceDesignation ? { designation: sourceDesignation } : {}),
          member_since: row.member_since,
          card_issue_date: row.card_issue_date,
          valid_until: row.valid_until,
          membership_status: effectiveMembershipStatus,
          card_status: row.card_status,
          verification_url: row.verification_url
        }
      });
    } catch (error) {
      console.error("Member verification error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to verify membership credential.", 500);
    }
  }
  if (path === "/members/public" && method === "GET") {
    try {
      const result = await env.DB.prepare(`
        SELECT id, name, city, photo_url, joined_at
        FROM membership_applications
        WHERE status = 'Approved' AND public_display = 1
        ORDER BY joined_at DESC
      `).all();
      return json(request, env, { success: true, total: result.results.length, members: result.results });
    } catch (error) {
      console.error("Public members error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to fetch public members.", 500);
    }
  }
  if (path === "/membership-applications" && method === "POST") {
    const parsed = await readJson(request);
    if (parsed.error) return errorJson(request, env, parsed.error, 400);
    const validation = validateMembership(parsed.data, false, true);
    if (validation.error) return errorJson(request, env, validation.error, 400);
    const data = validation.data;
    try {
      const duplicate = await env.DB.prepare(
        "SELECT id FROM membership_applications WHERE lower(email) = lower(?) LIMIT 1"
      ).bind(data.email).first();
      if (duplicate) return errorJson(request, env, "A membership application already exists for this email.", 409);
      const id = crypto.randomUUID();
      await env.DB.prepare(`
        INSERT INTO membership_applications (id, name, email, mobile, age, city, occupation, photo_url)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(id, data.name, data.email, data.mobile, data.age, data.city || "", data.occupation, data.photo_url || "").run();
      scheduleAdminNotification(context, env, "membership_submission", data.name);
      const uploadToken = env.SESSION_SECRET ? await signSession({
        purpose: "member_photo_upload",
        application_id: id,
        exp: Math.floor(Date.now() / 1e3) + 600
      }, env.SESSION_SECRET) : void 0;
      return json(request, env, {
        success: true,
        message: "Membership application submitted successfully.",
        application_id: id,
        ...(uploadToken ? { upload_token: uploadToken } : {})
      }, 201);
    } catch (error) {
      console.error("Membership submission error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to submit membership application.", 500);
    }
  }
  if (path === "/membership-applications" && method === "GET") {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    try {
      await ensureUnifiedIdCardTables(env);
      const [appsResult, cardsResult] = await Promise.all([
        env.DB.prepare("SELECT * FROM membership_applications ORDER BY joined_at DESC").all(),
        env.DB.prepare("SELECT * FROM id_card WHERE person_type = 'MEMBER'").all()
      ]);
      const cardsByApp = /* @__PURE__ */ new Map();
      for (const card of cardsResult.results || []) {
        cardsByApp.set(String(card.person_id), card);
      }
      const applications = (appsResult.results || []).map((application) => ({
        ...application,
        card: formatIdCard(cardsByApp.get(String(application.id)) || null, application.photo_url)
      }));
      return json(request, env, { success: true, total: applications.length, applications });
    } catch (error) {
      console.error("Membership list error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to fetch membership applications.", 500);
    }
  }
  if (path.startsWith("/member-images/") && method === "GET") {
    if (!env.MEMBER_IMAGES) return errorJson(request, env, "R2 binding MEMBER_IMAGES is missing.", 500);
    let key;
    try {
      key = decodeURIComponent(path.slice("/member-images/".length));
    } catch {
      return errorJson(request, env, "Invalid image path.", 400);
    }
    if (!/^(?:members|trustees)\/[A-Za-z0-9_-]+\/[A-Za-z0-9._-]+$/.test(key) || key.includes("..")) {
      return errorJson(request, env, "Member image not found.", 404);
    }
    try {
      const object = await env.MEMBER_IMAGES.get(key);
      if (!object) return errorJson(request, env, "Member image not found.", 404);
      const headers = responseHeaders(request, env, {
        "Content-Type": object.httpMetadata?.contentType || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff"
      });
      if (object.httpEtag) headers.set("ETag", object.httpEtag);
      return new Response(object.body, { status: 200, headers });
    } catch (error) {
      console.error("R2 member image fetch error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to load member image.", 500);
    }
  }
  const membershipPhotoMatch = path.match(/^\/membership-applications\/([^/]+)\/photo$/);
  if (membershipPhotoMatch) {
    if (method !== "POST") return errorJson(request, env, "Method not allowed.", 405);
    const applicationId = decodeURIComponent(membershipPhotoMatch[1]);
    try {
      return await handleMemberPhotoUpload(request, env, applicationId);
    } catch (error) {
      console.error("Membership photo upload error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to upload member profile photo.", 500);
    }
  }
  const membershipCardMatch = path.match(/^\/membership-applications\/([^/]+)\/id-card$/);
  if (membershipCardMatch) {
    if (method !== "POST") return errorJson(request, env, "Method not allowed.", 405);
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    const applicationId = decodeURIComponent(membershipCardMatch[1]);
    try {
      return await issueIdCard(request, env, "MEMBER", applicationId);
    } catch (error) {
      console.error("Member ID card issuance error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to issue member ID card.", 500);
    }
  }
  const membershipApproveMatch = path.match(/^\/membership-applications\/([^/]+)\/approve$/);
  if (membershipApproveMatch) {
    if (method !== "POST") return errorJson(request, env, "Method not allowed.", 405);
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    const applicationId = decodeURIComponent(membershipApproveMatch[1]);
    try {
      return await approveMembershipApplication(request, env, applicationId);
    } catch (error) {
      console.error("Membership approval error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to approve membership application.", 500);
    }
  }
  const membershipMatch = path.match(/^\/membership-applications\/([^/]+)$/);
  if (membershipMatch) {
    const applicationId = decodeURIComponent(membershipMatch[1]);
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    if (method === "GET") {
      await ensureUnifiedIdCardTables(env);
      const application = await env.DB.prepare(
        "SELECT * FROM membership_applications WHERE id = ?"
      ).bind(applicationId).first();
      if (!application) return errorJson(request, env, "Membership application not found.", 404);
      const card = await env.DB.prepare(
        "SELECT * FROM id_card WHERE person_type = 'MEMBER' AND person_id = ? LIMIT 1"
      ).bind(applicationId).first();
      return json(request, env, { success: true, application: { ...application, card: formatIdCard(card, application.photo_url) } });
    }
    if (method === "PATCH") {
      const parsed = await readJson(request);
      if (parsed.error) return errorJson(request, env, parsed.error, 400);
      const validation = validateMembership(parsed.data, true, false);
      if (validation.error) return errorJson(request, env, validation.error, 400);
      const data = validation.data;
      const fields = MEMBERSHIP_FIELDS.filter((field) => Object.hasOwn(data, field));
      if (!fields.length) return errorJson(request, env, "No valid fields provided for update.", 400);
      if (data.status === "Approved") {
        try {
          return await approveMembershipApplication(request, env, applicationId, {
            publicDisplay: Object.hasOwn(data, "public_display") ? data.public_display : 1,
            extraFields: data
          });
        } catch (error) {
          console.error("Membership approval error:", error?.name, error?.message);
          return errorJson(request, env, "Unable to approve membership application.", 500);
        }
      }
      await ensureUnifiedIdCardTables(env);
      const existing = await env.DB.prepare("SELECT id FROM membership_applications WHERE id = ?").bind(applicationId).first();
      if (!existing) return errorJson(request, env, "Membership application not found.", 404);
      try {
        const assignments = fields.map((field) => `${field} = ?`).join(", ");
        await env.DB.prepare(`UPDATE membership_applications SET ${assignments}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`).bind(...fields.map((field) => data[field]), applicationId).run();
        if (data.status === "Rejected" || data.status === "Pending Approval") {
          const nextCardStatus = data.status === "Rejected" ? "revoked" : "inactive";
          const nextMembershipStatus = data.status === "Rejected" ? "suspended" : "pending";
          await env.DB.prepare(
            "UPDATE id_card SET membership_status = ?, card_status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE person_type = 'MEMBER' AND person_id = ?"
          ).bind(nextMembershipStatus, nextCardStatus, applicationId).run();
        }
        const updated = await env.DB.prepare("SELECT * FROM membership_applications WHERE id = ?").bind(applicationId).first();
        const card = await env.DB.prepare(
          "SELECT * FROM id_card WHERE person_type = 'MEMBER' AND person_id = ? LIMIT 1"
        ).bind(applicationId).first();
        return json(request, env, { success: true, message: "Membership application updated successfully.", application: { ...updated, card: formatIdCard(card, updated?.photo_url) } });
      } catch (error) {
        console.error("Membership update error:", error?.name, error?.message);
        return errorJson(request, env, "Unable to update membership application.", 500);
      }
    }
    if (method === "DELETE") {
      await ensureUnifiedIdCardTables(env);
      const existing = await env.DB.prepare(
        "SELECT id, photo_url FROM membership_applications WHERE id = ?"
      ).bind(applicationId).first();
      if (!existing) return errorJson(request, env, "Membership application not found.", 404);
      await env.DB.prepare("DELETE FROM id_card WHERE person_type = 'MEMBER' AND person_id = ?").bind(applicationId).run();
      const result = await env.DB.prepare("DELETE FROM membership_applications WHERE id = ?").bind(applicationId).run();
      if (!result.meta.changes) return errorJson(request, env, "Membership application not found.", 404);
      if (existing.photo_url) {
        try {
          await removeMemberR2Object(env, existing.photo_url);
        } catch (cleanupError) {
          console.error("R2 member photo delete error:", cleanupError?.name, cleanupError?.message);
        }
      }
      return json(request, env, { success: true, message: "Membership application deleted successfully." });
    }
    return errorJson(request, env, "Method not allowed.", 405);
  }
  if (path === "/activities" && method === "GET") {
    try {
      const activities = await listActivities(env);
      return json(request, env, { success: true, total: activities.length, activities });
    } catch (error) {
      console.error("Activity list error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to fetch activities.", 500);
    }
  }
  if (path === "/activities" && method === "POST") {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    const parsed = await readJson(request);
    if (parsed.error) return errorJson(request, env, parsed.error, 400);
    const validation = validateActivity(parsed.data);
    if (validation.error) return errorJson(request, env, validation.error, 400);
    const data = validation.data;
    try {
      const result = await env.DB.prepare(`
        INSERT INTO activities (title, category, activity_date, location, description)
        VALUES (?, ?, ?, ?, ?)
      `).bind(data.title, data.category, data.activity_date, data.location, data.description).run();
      const activity = await env.DB.prepare("SELECT * FROM activities WHERE id = ?").bind(result.meta.last_row_id).first();
      return json(request, env, { success: true, message: "Activity created successfully.", activity: { ...activity, images: [] } }, 201);
    } catch (error) {
      console.error("Activity create error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to create activity.", 500);
    }
  }
  const activityImagesMatch = path.match(/^\/activities\/(\d+)\/images$/);
  if (activityImagesMatch && method === "POST") {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    const activityId = Number(activityImagesMatch[1]);
    if (!Number.isSafeInteger(activityId) || activityId < 1) return errorJson(request, env, "Invalid activity ID.", 400);
    try {
      return await handleImageUpload(request, env, activityId);
    } catch (error) {
      console.error("Activity image upload error:", error?.name, error?.message);
      return errorJson(request, env, "Unable to upload the activity image.", 500);
    }
  }
  const activityMatch = path.match(/^\/activities\/(\d+)$/);
  if (activityMatch) {
    const activityId = Number(activityMatch[1]);
    if (!Number.isSafeInteger(activityId) || activityId < 1) return errorJson(request, env, "Invalid activity ID.", 400);
    if (method === "GET") {
      const activity = await env.DB.prepare("SELECT * FROM activities WHERE id = ?").bind(activityId).first();
      if (!activity) return errorJson(request, env, "Activity not found.", 404);
      return json(request, env, { success: true, activity: await activityWithImages(env, activity) });
    }
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    if (method === "PATCH") {
      const parsed = await readJson(request);
      if (parsed.error) return errorJson(request, env, parsed.error, 400);
      const validation = validateActivity(parsed.data, true);
      if (validation.error) return errorJson(request, env, validation.error, 400);
      const data = validation.data;
      const fields = ACTIVITY_FIELDS.filter((field) => Object.hasOwn(data, field));
      if (!fields.length) return errorJson(request, env, "No valid fields provided for update.", 400);
      const existing = await env.DB.prepare("SELECT id FROM activities WHERE id = ?").bind(activityId).first();
      if (!existing) return errorJson(request, env, "Activity not found.", 404);
      try {
        const assignments = fields.map((field) => `${field} = ?`).join(", ");
        await env.DB.prepare(`UPDATE activities SET ${assignments}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`).bind(...fields.map((field) => data[field]), activityId).run();
        const updated = await env.DB.prepare("SELECT * FROM activities WHERE id = ?").bind(activityId).first();
        return json(request, env, { success: true, message: "Activity updated successfully.", activity: await activityWithImages(env, updated) });
      } catch (error) {
        console.error("Activity update error:", error?.name, error?.message);
        return errorJson(request, env, "Unable to update activity.", 500);
      }
    }
    if (method === "DELETE") {
      try {
        return await handleActivityDelete(request, env, activityId);
      } catch (error) {
        console.error("Activity delete error:", error?.name, error?.message);
        return errorJson(request, env, "Unable to delete activity.", 500);
      }
    }
    return errorJson(request, env, "Method not allowed.", 405);
  }
  const activityImageMatch = path.match(/^\/activity-images\/(\d+)$/);
  if (activityImageMatch) {
    const admin = await requireAdmin(request, env);
    if (!admin) return errorJson(request, env, "Unauthorized access.", 401);
    const imageId = Number(activityImageMatch[1]);
    if (!Number.isSafeInteger(imageId) || imageId < 1) return errorJson(request, env, "Invalid activity image ID.", 400);
    if (method === "PATCH") {
      const parsed = await readJson(request);
      if (parsed.error) return errorJson(request, env, parsed.error, 400);
      const sortOrder = parsed.data.sort_order;
      if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 2) {
        return errorJson(request, env, "sort_order must be 0, 1 or 2.", 400);
      }
      const image = await env.DB.prepare("SELECT id, activity_id FROM activity_images WHERE id = ?").bind(imageId).first();
      if (!image) return errorJson(request, env, "Activity image not found.", 404);
      try {
        await env.DB.prepare("UPDATE activity_images SET sort_order = ? WHERE id = ?").bind(sortOrder, imageId).run();
        const updated = await env.DB.prepare("SELECT id, activity_id, image_url, sort_order FROM activity_images WHERE id = ?").bind(imageId).first();
        return json(request, env, { success: true, message: "Activity image updated successfully.", image: updated });
      } catch (error) {
        if (error?.message?.includes("UNIQUE constraint failed")) return errorJson(request, env, "That image position is already occupied.", 409);
        console.error("Activity image update error:", error?.name, error?.message);
        return errorJson(request, env, "Unable to update activity image.", 500);
      }
    }
    if (method === "DELETE") {
      try {
        return await handleImageDelete(request, env, imageId);
      } catch (error) {
        console.error("Activity image delete error:", error?.name, error?.message);
        return errorJson(request, env, "Unable to delete activity image.", 500);
      }
    }
    return errorJson(request, env, "Method not allowed.", 405);
  }
  return errorJson(request, env, "API endpoint not found.", 404);
}
var worker_default = {
  async fetch(request, env, context) {
    try {
      return await fetchHandler(request, env, context);
    } catch (error) {
      console.error("Unhandled Worker error:", error?.name, error?.message);
      return json(request, env, { success: false, message: "An unexpected server error occurred." }, 500);
    }
  }
};
export {
  worker_default as default
};
