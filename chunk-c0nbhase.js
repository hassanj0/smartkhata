import {
  eq,
  and,
  inArray,
  desc,
  integer,
  real,
  text,
  sqliteTable,
  datetime,
  double,
  int,
  text2,
  varchar,
  mysqlTable
} from "./chunk-dfqd32fz.js";

// src/server/app.ts
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, stat, unlink, writeFile } from "node:fs/promises";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

// ../ts-spaces/smartkhata/node_modules/zod/v4/core/core.js
var _a;
function $constructor(name, initializer, params) {
  function init(inst, def) {
    if (!inst._zod) {
      Object.defineProperty(inst, "_zod", {
        value: {
          def,
          constr: _,
          traits: new Set
        },
        enumerable: false
      });
    }
    if (inst._zod.traits.has(name)) {
      return;
    }
    inst._zod.traits.add(name);
    initializer(inst, def);
    const proto = _.prototype;
    const keys = Object.keys(proto);
    for (let i = 0;i < keys.length; i++) {
      const k = keys[i];
      if (!(k in inst)) {
        inst[k] = proto[k].bind(inst);
      }
    }
  }
  const Parent = params?.Parent ?? Object;

  class Definition extends Parent {
  }
  Object.defineProperty(Definition, "name", { value: name });
  function _(def) {
    var _a;
    const inst = params?.Parent ? new Definition : this;
    init(inst, def);
    (_a = inst._zod).deferred ?? (_a.deferred = []);
    for (const fn of inst._zod.deferred) {
      fn();
    }
    return inst;
  }
  Object.defineProperty(_, "init", { value: init });
  Object.defineProperty(_, Symbol.hasInstance, {
    value: (inst) => {
      if (params?.Parent && inst instanceof params.Parent)
        return true;
      return inst?._zod?.traits?.has(name);
    }
  });
  Object.defineProperty(_, "name", { value: name });
  return _;
}
var $brand = Symbol("zod_brand");

class $ZodAsyncError extends Error {
  constructor() {
    super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
  }
}

class $ZodEncodeError extends Error {
  constructor(name) {
    super(`Encountered unidirectional transform during encode: ${name}`);
    this.name = "ZodEncodeError";
  }
}
(_a = globalThis).__zod_globalConfig ?? (_a.__zod_globalConfig = {});
var globalConfig = globalThis.__zod_globalConfig;
function config(newConfig) {
  if (newConfig)
    Object.assign(globalConfig, newConfig);
  return globalConfig;
}
// ../ts-spaces/smartkhata/node_modules/zod/v4/core/util.js
function getEnumValues(entries) {
  const numericValues = Object.values(entries).filter((v) => typeof v === "number");
  const values = Object.entries(entries).filter(([k, _]) => numericValues.indexOf(+k) === -1).map(([_, v]) => v);
  return values;
}
function jsonStringifyReplacer(_, value) {
  if (typeof value === "bigint")
    return value.toString();
  return value;
}
function cached(getter) {
  const set = false;
  return {
    get value() {
      if (!set) {
        const value = getter();
        Object.defineProperty(this, "value", { value });
        return value;
      }
      throw new Error("cached value already set");
    }
  };
}
function nullish(input) {
  return input === null || input === undefined;
}
function cleanRegex(source) {
  const start = source.startsWith("^") ? 1 : 0;
  const end = source.endsWith("$") ? source.length - 1 : source.length;
  return source.slice(start, end);
}
function floatSafeRemainder(val, step) {
  const ratio = val / step;
  const roundedRatio = Math.round(ratio);
  const tolerance = Number.EPSILON * Math.max(Math.abs(ratio), 1);
  if (Math.abs(ratio - roundedRatio) < tolerance)
    return 0;
  return ratio - roundedRatio;
}
var EVALUATING = /* @__PURE__ */ Symbol("evaluating");
function defineLazy(object, key, getter) {
  let value = undefined;
  Object.defineProperty(object, key, {
    get() {
      if (value === EVALUATING) {
        return;
      }
      if (value === undefined) {
        value = EVALUATING;
        value = getter();
      }
      return value;
    },
    set(v) {
      Object.defineProperty(object, key, {
        value: v
      });
    },
    configurable: true
  });
}
function assignProp(target, prop, value) {
  Object.defineProperty(target, prop, {
    value,
    writable: true,
    enumerable: true,
    configurable: true
  });
}
function mergeDefs(...defs) {
  const mergedDescriptors = {};
  for (const def of defs) {
    const descriptors = Object.getOwnPropertyDescriptors(def);
    Object.assign(mergedDescriptors, descriptors);
  }
  return Object.defineProperties({}, mergedDescriptors);
}
function esc(str) {
  return JSON.stringify(str);
}
function slugify(input) {
  return input.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}
var captureStackTrace = "captureStackTrace" in Error ? Error.captureStackTrace : (..._args) => {};
function isObject(data) {
  return typeof data === "object" && data !== null && !Array.isArray(data);
}
var allowsEval = /* @__PURE__ */ cached(() => {
  if (globalConfig.jitless) {
    return false;
  }
  if (typeof navigator !== "undefined" && navigator?.userAgent?.includes("Cloudflare")) {
    return false;
  }
  try {
    const F = Function;
    new F("");
    return true;
  } catch (_) {
    return false;
  }
});
function isPlainObject(o) {
  if (isObject(o) === false)
    return false;
  const ctor = o.constructor;
  if (ctor === undefined)
    return true;
  if (typeof ctor !== "function")
    return true;
  const prot = ctor.prototype;
  if (isObject(prot) === false)
    return false;
  if (Object.prototype.hasOwnProperty.call(prot, "isPrototypeOf") === false) {
    return false;
  }
  return true;
}
function shallowClone(o) {
  if (isPlainObject(o))
    return { ...o };
  if (Array.isArray(o))
    return [...o];
  if (o instanceof Map)
    return new Map(o);
  if (o instanceof Set)
    return new Set(o);
  return o;
}
var propertyKeyTypes = /* @__PURE__ */ new Set(["string", "number", "symbol"]);
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function clone(inst, def, params) {
  const cl = new inst._zod.constr(def ?? inst._zod.def);
  if (!def || params?.parent)
    cl._zod.parent = inst;
  return cl;
}
function normalizeParams(_params) {
  const params = _params;
  if (!params)
    return {};
  if (typeof params === "string")
    return { error: () => params };
  if (params?.message !== undefined) {
    if (params?.error !== undefined)
      throw new Error("Cannot specify both `message` and `error` params");
    params.error = params.message;
  }
  delete params.message;
  if (typeof params.error === "string")
    return { ...params, error: () => params.error };
  return params;
}
function optionalKeys(shape) {
  return Object.keys(shape).filter((k) => {
    return shape[k]._zod.optin === "optional" && shape[k]._zod.optout === "optional";
  });
}
var NUMBER_FORMAT_RANGES = {
  safeint: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
  int32: [-2147483648, 2147483647],
  uint32: [0, 4294967295],
  float32: [-340282346638528860000000000000000000000, 340282346638528860000000000000000000000],
  float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
};
function pick(schema, mask) {
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    throw new Error(".pick() cannot be used on object schemas containing refinements");
  }
  const def = mergeDefs(schema._zod.def, {
    get shape() {
      const newShape = {};
      for (const key in mask) {
        if (!(key in currDef.shape)) {
          throw new Error(`Unrecognized key: "${key}"`);
        }
        if (!mask[key])
          continue;
        newShape[key] = currDef.shape[key];
      }
      assignProp(this, "shape", newShape);
      return newShape;
    },
    checks: []
  });
  return clone(schema, def);
}
function omit(schema, mask) {
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    throw new Error(".omit() cannot be used on object schemas containing refinements");
  }
  const def = mergeDefs(schema._zod.def, {
    get shape() {
      const newShape = { ...schema._zod.def.shape };
      for (const key in mask) {
        if (!(key in currDef.shape)) {
          throw new Error(`Unrecognized key: "${key}"`);
        }
        if (!mask[key])
          continue;
        delete newShape[key];
      }
      assignProp(this, "shape", newShape);
      return newShape;
    },
    checks: []
  });
  return clone(schema, def);
}
function extend(schema, shape) {
  if (!isPlainObject(shape)) {
    throw new Error("Invalid input to extend: expected a plain object");
  }
  const checks = schema._zod.def.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    const existingShape = schema._zod.def.shape;
    for (const key in shape) {
      if (Object.getOwnPropertyDescriptor(existingShape, key) !== undefined) {
        throw new Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
      }
    }
  }
  const def = mergeDefs(schema._zod.def, {
    get shape() {
      const _shape = { ...schema._zod.def.shape, ...shape };
      assignProp(this, "shape", _shape);
      return _shape;
    }
  });
  return clone(schema, def);
}
function safeExtend(schema, shape) {
  if (!isPlainObject(shape)) {
    throw new Error("Invalid input to safeExtend: expected a plain object");
  }
  const def = mergeDefs(schema._zod.def, {
    get shape() {
      const _shape = { ...schema._zod.def.shape, ...shape };
      assignProp(this, "shape", _shape);
      return _shape;
    }
  });
  return clone(schema, def);
}
function merge(a, b) {
  if (a._zod.def.checks?.length) {
    throw new Error(".merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.");
  }
  const def = mergeDefs(a._zod.def, {
    get shape() {
      const _shape = { ...a._zod.def.shape, ...b._zod.def.shape };
      assignProp(this, "shape", _shape);
      return _shape;
    },
    get catchall() {
      return b._zod.def.catchall;
    },
    checks: b._zod.def.checks ?? []
  });
  return clone(a, def);
}
function partial(Class, schema, mask) {
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    throw new Error(".partial() cannot be used on object schemas containing refinements");
  }
  const def = mergeDefs(schema._zod.def, {
    get shape() {
      const oldShape = schema._zod.def.shape;
      const shape = { ...oldShape };
      if (mask) {
        for (const key in mask) {
          if (!(key in oldShape)) {
            throw new Error(`Unrecognized key: "${key}"`);
          }
          if (!mask[key])
            continue;
          shape[key] = Class ? new Class({
            type: "optional",
            innerType: oldShape[key]
          }) : oldShape[key];
        }
      } else {
        for (const key in oldShape) {
          shape[key] = Class ? new Class({
            type: "optional",
            innerType: oldShape[key]
          }) : oldShape[key];
        }
      }
      assignProp(this, "shape", shape);
      return shape;
    },
    checks: []
  });
  return clone(schema, def);
}
function required(Class, schema, mask) {
  const def = mergeDefs(schema._zod.def, {
    get shape() {
      const oldShape = schema._zod.def.shape;
      const shape = { ...oldShape };
      if (mask) {
        for (const key in mask) {
          if (!(key in shape)) {
            throw new Error(`Unrecognized key: "${key}"`);
          }
          if (!mask[key])
            continue;
          shape[key] = new Class({
            type: "nonoptional",
            innerType: oldShape[key]
          });
        }
      } else {
        for (const key in oldShape) {
          shape[key] = new Class({
            type: "nonoptional",
            innerType: oldShape[key]
          });
        }
      }
      assignProp(this, "shape", shape);
      return shape;
    }
  });
  return clone(schema, def);
}
function aborted(x, startIndex = 0) {
  if (x.aborted === true)
    return true;
  for (let i = startIndex;i < x.issues.length; i++) {
    if (x.issues[i]?.continue !== true) {
      return true;
    }
  }
  return false;
}
function explicitlyAborted(x, startIndex = 0) {
  if (x.aborted === true)
    return true;
  for (let i = startIndex;i < x.issues.length; i++) {
    if (x.issues[i]?.continue === false) {
      return true;
    }
  }
  return false;
}
function prefixIssues(path, issues) {
  return issues.map((iss) => {
    var _a;
    (_a = iss).path ?? (_a.path = []);
    iss.path.unshift(path);
    return iss;
  });
}
function unwrapMessage(message) {
  return typeof message === "string" ? message : message?.message;
}
function finalizeIssue(iss, ctx, config) {
  const message = iss.message ? iss.message : unwrapMessage(iss.inst?._zod.def?.error?.(iss)) ?? unwrapMessage(ctx?.error?.(iss)) ?? unwrapMessage(config.customError?.(iss)) ?? unwrapMessage(config.localeError?.(iss)) ?? "Invalid input";
  const { inst: _inst, continue: _continue, input: _input, ...rest } = iss;
  rest.path ?? (rest.path = []);
  rest.message = message;
  if (ctx?.reportInput) {
    rest.input = _input;
  }
  return rest;
}
function getLengthableOrigin(input) {
  if (Array.isArray(input))
    return "array";
  if (typeof input === "string")
    return "string";
  return "unknown";
}
function issue(...args) {
  const [iss, input, inst] = args;
  if (typeof iss === "string") {
    return {
      message: iss,
      code: "custom",
      input,
      inst
    };
  }
  return { ...iss };
}

// ../ts-spaces/smartkhata/node_modules/zod/v4/core/errors.js
var initializer = (inst, def) => {
  inst.name = "$ZodError";
  Object.defineProperty(inst, "_zod", {
    value: inst._zod,
    enumerable: false
  });
  Object.defineProperty(inst, "issues", {
    value: def,
    enumerable: false
  });
  inst.message = JSON.stringify(def, jsonStringifyReplacer, 2);
  Object.defineProperty(inst, "toString", {
    value: () => inst.message,
    enumerable: false
  });
};
var $ZodError = $constructor("$ZodError", initializer);
var $ZodRealError = $constructor("$ZodError", initializer, { Parent: Error });
function flattenError(error, mapper = (issue) => issue.message) {
  const fieldErrors = {};
  const formErrors = [];
  for (const sub of error.issues) {
    if (sub.path.length > 0) {
      fieldErrors[sub.path[0]] = fieldErrors[sub.path[0]] || [];
      fieldErrors[sub.path[0]].push(mapper(sub));
    } else {
      formErrors.push(mapper(sub));
    }
  }
  return { formErrors, fieldErrors };
}
function formatError(error, mapper = (issue) => issue.message) {
  const fieldErrors = { _errors: [] };
  const processError = (error, path = []) => {
    for (const issue of error.issues) {
      if (issue.code === "invalid_union" && issue.errors.length) {
        issue.errors.map((issues) => processError({ issues }, [...path, ...issue.path]));
      } else if (issue.code === "invalid_key") {
        processError({ issues: issue.issues }, [...path, ...issue.path]);
      } else if (issue.code === "invalid_element") {
        processError({ issues: issue.issues }, [...path, ...issue.path]);
      } else {
        const fullpath = [...path, ...issue.path];
        if (fullpath.length === 0) {
          fieldErrors._errors.push(mapper(issue));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < fullpath.length) {
            const el = fullpath[i];
            const terminal = i === fullpath.length - 1;
            if (!terminal) {
              curr[el] = curr[el] || { _errors: [] };
            } else {
              curr[el] = curr[el] || { _errors: [] };
              curr[el]._errors.push(mapper(issue));
            }
            curr = curr[el];
            i++;
          }
        }
      }
    }
  };
  processError(error);
  return fieldErrors;
}

// ../ts-spaces/smartkhata/node_modules/zod/v4/core/parse.js
var _parse = (_Err) => (schema, value, _ctx, _params) => {
  const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
  const result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise) {
    throw new $ZodAsyncError;
  }
  if (result.issues.length) {
    const e = new (_params?.Err ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
    captureStackTrace(e, _params?.callee);
    throw e;
  }
  return result.value;
};
var _parseAsync = (_Err) => async (schema, value, _ctx, params) => {
  const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
  let result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise)
    result = await result;
  if (result.issues.length) {
    const e = new (params?.Err ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
    captureStackTrace(e, params?.callee);
    throw e;
  }
  return result.value;
};
var _safeParse = (_Err) => (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
  const result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise) {
    throw new $ZodAsyncError;
  }
  return result.issues.length ? {
    success: false,
    error: new (_Err ?? $ZodError)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
  } : { success: true, data: result.value };
};
var safeParse = /* @__PURE__ */ _safeParse($ZodRealError);
var _safeParseAsync = (_Err) => async (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
  let result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise)
    result = await result;
  return result.issues.length ? {
    success: false,
    error: new _Err(result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
  } : { success: true, data: result.value };
};
var safeParseAsync = /* @__PURE__ */ _safeParseAsync($ZodRealError);
var _encode = (_Err) => (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
  return _parse(_Err)(schema, value, ctx);
};
var _decode = (_Err) => (schema, value, _ctx) => {
  return _parse(_Err)(schema, value, _ctx);
};
var _encodeAsync = (_Err) => async (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
  return _parseAsync(_Err)(schema, value, ctx);
};
var _decodeAsync = (_Err) => async (schema, value, _ctx) => {
  return _parseAsync(_Err)(schema, value, _ctx);
};
var _safeEncode = (_Err) => (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
  return _safeParse(_Err)(schema, value, ctx);
};
var _safeDecode = (_Err) => (schema, value, _ctx) => {
  return _safeParse(_Err)(schema, value, _ctx);
};
var _safeEncodeAsync = (_Err) => async (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
  return _safeParseAsync(_Err)(schema, value, ctx);
};
var _safeDecodeAsync = (_Err) => async (schema, value, _ctx) => {
  return _safeParseAsync(_Err)(schema, value, _ctx);
};
// ../ts-spaces/smartkhata/node_modules/zod/v4/core/regexes.js
var cuid = /^[cC][0-9a-z]{6,}$/;
var cuid2 = /^[0-9a-z]+$/;
var ulid = /^[0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{26}$/;
var xid = /^[0-9a-vA-V]{20}$/;
var ksuid = /^[A-Za-z0-9]{27}$/;
var nanoid = /^[a-zA-Z0-9_-]{21}$/;
var duration = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/;
var guid = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/;
var uuid = (version) => {
  if (!version)
    return /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/;
  return new RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${version}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`);
};
var email = /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-\.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/;
var _emoji = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
function emoji() {
  return new RegExp(_emoji, "u");
}
var ipv4 = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/;
var cidrv4 = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/;
var cidrv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|::|([0-9a-fA-F]{1,4})?::([0-9a-fA-F]{1,4}:?){0,6})\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64 = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/;
var base64url = /^[A-Za-z0-9_-]*$/;
var httpProtocol = /^https?$/;
var e164 = /^\+[1-9]\d{6,14}$/;
var dateSource = `(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))`;
var date = /* @__PURE__ */ new RegExp(`^${dateSource}$`);
function timeSource(args) {
  const hhmm = `(?:[01]\\d|2[0-3]):[0-5]\\d`;
  const regex = typeof args.precision === "number" ? args.precision === -1 ? `${hhmm}` : args.precision === 0 ? `${hhmm}:[0-5]\\d` : `${hhmm}:[0-5]\\d\\.\\d{${args.precision}}` : `${hhmm}(?::[0-5]\\d(?:\\.\\d+)?)?`;
  return regex;
}
function time(args) {
  return new RegExp(`^${timeSource(args)}$`);
}
function datetime2(args) {
  const time = timeSource({ precision: args.precision });
  const opts = ["Z"];
  if (args.local)
    opts.push("");
  if (args.offset)
    opts.push(`([+-](?:[01]\\d|2[0-3]):[0-5]\\d)`);
  const timeRegex = `${time}(?:${opts.join("|")})`;
  return new RegExp(`^${dateSource}T(?:${timeRegex})$`);
}
var string = (params) => {
  const regex = params ? `[\\s\\S]{${params?.minimum ?? 0},${params?.maximum ?? ""}}` : `[\\s\\S]*`;
  return new RegExp(`^${regex}$`);
};
var integer2 = /^-?\d+$/;
var number = /^-?\d+(?:\.\d+)?$/;
var boolean = /^(?:true|false)$/i;
var lowercase = /^[^A-Z]*$/;
var uppercase = /^[^a-z]*$/;

// ../ts-spaces/smartkhata/node_modules/zod/v4/core/checks.js
var $ZodCheck = /* @__PURE__ */ $constructor("$ZodCheck", (inst, def) => {
  var _a;
  inst._zod ?? (inst._zod = {});
  inst._zod.def = def;
  (_a = inst._zod).onattach ?? (_a.onattach = []);
});
var numericOriginMap = {
  number: "number",
  bigint: "bigint",
  object: "date"
};
var $ZodCheckLessThan = /* @__PURE__ */ $constructor("$ZodCheckLessThan", (inst, def) => {
  $ZodCheck.init(inst, def);
  const origin = numericOriginMap[typeof def.value];
  inst._zod.onattach.push((inst) => {
    const bag = inst._zod.bag;
    const curr = (def.inclusive ? bag.maximum : bag.exclusiveMaximum) ?? Number.POSITIVE_INFINITY;
    if (def.value < curr) {
      if (def.inclusive)
        bag.maximum = def.value;
      else
        bag.exclusiveMaximum = def.value;
    }
  });
  inst._zod.check = (payload) => {
    if (def.inclusive ? payload.value <= def.value : payload.value < def.value) {
      return;
    }
    payload.issues.push({
      origin,
      code: "too_big",
      maximum: typeof def.value === "object" ? def.value.getTime() : def.value,
      input: payload.value,
      inclusive: def.inclusive,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckGreaterThan = /* @__PURE__ */ $constructor("$ZodCheckGreaterThan", (inst, def) => {
  $ZodCheck.init(inst, def);
  const origin = numericOriginMap[typeof def.value];
  inst._zod.onattach.push((inst) => {
    const bag = inst._zod.bag;
    const curr = (def.inclusive ? bag.minimum : bag.exclusiveMinimum) ?? Number.NEGATIVE_INFINITY;
    if (def.value > curr) {
      if (def.inclusive)
        bag.minimum = def.value;
      else
        bag.exclusiveMinimum = def.value;
    }
  });
  inst._zod.check = (payload) => {
    if (def.inclusive ? payload.value >= def.value : payload.value > def.value) {
      return;
    }
    payload.issues.push({
      origin,
      code: "too_small",
      minimum: typeof def.value === "object" ? def.value.getTime() : def.value,
      input: payload.value,
      inclusive: def.inclusive,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckMultipleOf = /* @__PURE__ */ $constructor("$ZodCheckMultipleOf", (inst, def) => {
  $ZodCheck.init(inst, def);
  inst._zod.onattach.push((inst) => {
    var _a;
    (_a = inst._zod.bag).multipleOf ?? (_a.multipleOf = def.value);
  });
  inst._zod.check = (payload) => {
    if (typeof payload.value !== typeof def.value)
      throw new Error("Cannot mix number and bigint in multiple_of check.");
    const isMultiple = typeof payload.value === "bigint" ? payload.value % def.value === BigInt(0) : floatSafeRemainder(payload.value, def.value) === 0;
    if (isMultiple)
      return;
    payload.issues.push({
      origin: typeof payload.value,
      code: "not_multiple_of",
      divisor: def.value,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckNumberFormat = /* @__PURE__ */ $constructor("$ZodCheckNumberFormat", (inst, def) => {
  $ZodCheck.init(inst, def);
  def.format = def.format || "float64";
  const isInt = def.format?.includes("int");
  const origin = isInt ? "int" : "number";
  const [minimum, maximum] = NUMBER_FORMAT_RANGES[def.format];
  inst._zod.onattach.push((inst) => {
    const bag = inst._zod.bag;
    bag.format = def.format;
    bag.minimum = minimum;
    bag.maximum = maximum;
    if (isInt)
      bag.pattern = integer2;
  });
  inst._zod.check = (payload) => {
    const input = payload.value;
    if (isInt) {
      if (!Number.isInteger(input)) {
        payload.issues.push({
          expected: origin,
          format: def.format,
          code: "invalid_type",
          continue: false,
          input,
          inst
        });
        return;
      }
      if (!Number.isSafeInteger(input)) {
        if (input > 0) {
          payload.issues.push({
            input,
            code: "too_big",
            maximum: Number.MAX_SAFE_INTEGER,
            note: "Integers must be within the safe integer range.",
            inst,
            origin,
            inclusive: true,
            continue: !def.abort
          });
        } else {
          payload.issues.push({
            input,
            code: "too_small",
            minimum: Number.MIN_SAFE_INTEGER,
            note: "Integers must be within the safe integer range.",
            inst,
            origin,
            inclusive: true,
            continue: !def.abort
          });
        }
        return;
      }
    }
    if (input < minimum) {
      payload.issues.push({
        origin: "number",
        input,
        code: "too_small",
        minimum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
    if (input > maximum) {
      payload.issues.push({
        origin: "number",
        input,
        code: "too_big",
        maximum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodCheckMaxLength = /* @__PURE__ */ $constructor("$ZodCheckMaxLength", (inst, def) => {
  var _a;
  $ZodCheck.init(inst, def);
  (_a = inst._zod.def).when ?? (_a.when = (payload) => {
    const val = payload.value;
    return !nullish(val) && val.length !== undefined;
  });
  inst._zod.onattach.push((inst) => {
    const curr = inst._zod.bag.maximum ?? Number.POSITIVE_INFINITY;
    if (def.maximum < curr)
      inst._zod.bag.maximum = def.maximum;
  });
  inst._zod.check = (payload) => {
    const input = payload.value;
    const length = input.length;
    if (length <= def.maximum)
      return;
    const origin = getLengthableOrigin(input);
    payload.issues.push({
      origin,
      code: "too_big",
      maximum: def.maximum,
      inclusive: true,
      input,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckMinLength = /* @__PURE__ */ $constructor("$ZodCheckMinLength", (inst, def) => {
  var _a;
  $ZodCheck.init(inst, def);
  (_a = inst._zod.def).when ?? (_a.when = (payload) => {
    const val = payload.value;
    return !nullish(val) && val.length !== undefined;
  });
  inst._zod.onattach.push((inst) => {
    const curr = inst._zod.bag.minimum ?? Number.NEGATIVE_INFINITY;
    if (def.minimum > curr)
      inst._zod.bag.minimum = def.minimum;
  });
  inst._zod.check = (payload) => {
    const input = payload.value;
    const length = input.length;
    if (length >= def.minimum)
      return;
    const origin = getLengthableOrigin(input);
    payload.issues.push({
      origin,
      code: "too_small",
      minimum: def.minimum,
      inclusive: true,
      input,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckLengthEquals = /* @__PURE__ */ $constructor("$ZodCheckLengthEquals", (inst, def) => {
  var _a;
  $ZodCheck.init(inst, def);
  (_a = inst._zod.def).when ?? (_a.when = (payload) => {
    const val = payload.value;
    return !nullish(val) && val.length !== undefined;
  });
  inst._zod.onattach.push((inst) => {
    const bag = inst._zod.bag;
    bag.minimum = def.length;
    bag.maximum = def.length;
    bag.length = def.length;
  });
  inst._zod.check = (payload) => {
    const input = payload.value;
    const length = input.length;
    if (length === def.length)
      return;
    const origin = getLengthableOrigin(input);
    const tooBig = length > def.length;
    payload.issues.push({
      origin,
      ...tooBig ? { code: "too_big", maximum: def.length } : { code: "too_small", minimum: def.length },
      inclusive: true,
      exact: true,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckStringFormat = /* @__PURE__ */ $constructor("$ZodCheckStringFormat", (inst, def) => {
  var _a, _b;
  $ZodCheck.init(inst, def);
  inst._zod.onattach.push((inst) => {
    const bag = inst._zod.bag;
    bag.format = def.format;
    if (def.pattern) {
      bag.patterns ?? (bag.patterns = new Set);
      bag.patterns.add(def.pattern);
    }
  });
  if (def.pattern)
    (_a = inst._zod).check ?? (_a.check = (payload) => {
      def.pattern.lastIndex = 0;
      if (def.pattern.test(payload.value))
        return;
      payload.issues.push({
        origin: "string",
        code: "invalid_format",
        format: def.format,
        input: payload.value,
        ...def.pattern ? { pattern: def.pattern.toString() } : {},
        inst,
        continue: !def.abort
      });
    });
  else
    (_b = inst._zod).check ?? (_b.check = () => {});
});
var $ZodCheckRegex = /* @__PURE__ */ $constructor("$ZodCheckRegex", (inst, def) => {
  $ZodCheckStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    def.pattern.lastIndex = 0;
    if (def.pattern.test(payload.value))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "regex",
      input: payload.value,
      pattern: def.pattern.toString(),
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckLowerCase = /* @__PURE__ */ $constructor("$ZodCheckLowerCase", (inst, def) => {
  def.pattern ?? (def.pattern = lowercase);
  $ZodCheckStringFormat.init(inst, def);
});
var $ZodCheckUpperCase = /* @__PURE__ */ $constructor("$ZodCheckUpperCase", (inst, def) => {
  def.pattern ?? (def.pattern = uppercase);
  $ZodCheckStringFormat.init(inst, def);
});
var $ZodCheckIncludes = /* @__PURE__ */ $constructor("$ZodCheckIncludes", (inst, def) => {
  $ZodCheck.init(inst, def);
  const escapedRegex = escapeRegex(def.includes);
  const pattern = new RegExp(typeof def.position === "number" ? `^.{${def.position}}${escapedRegex}` : escapedRegex);
  def.pattern = pattern;
  inst._zod.onattach.push((inst) => {
    const bag = inst._zod.bag;
    bag.patterns ?? (bag.patterns = new Set);
    bag.patterns.add(pattern);
  });
  inst._zod.check = (payload) => {
    if (payload.value.includes(def.includes, def.position))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "includes",
      includes: def.includes,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckStartsWith = /* @__PURE__ */ $constructor("$ZodCheckStartsWith", (inst, def) => {
  $ZodCheck.init(inst, def);
  const pattern = new RegExp(`^${escapeRegex(def.prefix)}.*`);
  def.pattern ?? (def.pattern = pattern);
  inst._zod.onattach.push((inst) => {
    const bag = inst._zod.bag;
    bag.patterns ?? (bag.patterns = new Set);
    bag.patterns.add(pattern);
  });
  inst._zod.check = (payload) => {
    if (payload.value.startsWith(def.prefix))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "starts_with",
      prefix: def.prefix,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckEndsWith = /* @__PURE__ */ $constructor("$ZodCheckEndsWith", (inst, def) => {
  $ZodCheck.init(inst, def);
  const pattern = new RegExp(`.*${escapeRegex(def.suffix)}$`);
  def.pattern ?? (def.pattern = pattern);
  inst._zod.onattach.push((inst) => {
    const bag = inst._zod.bag;
    bag.patterns ?? (bag.patterns = new Set);
    bag.patterns.add(pattern);
  });
  inst._zod.check = (payload) => {
    if (payload.value.endsWith(def.suffix))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "ends_with",
      suffix: def.suffix,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckOverwrite = /* @__PURE__ */ $constructor("$ZodCheckOverwrite", (inst, def) => {
  $ZodCheck.init(inst, def);
  inst._zod.check = (payload) => {
    payload.value = def.tx(payload.value);
  };
});

// ../ts-spaces/smartkhata/node_modules/zod/v4/core/doc.js
class Doc {
  constructor(args = []) {
    this.content = [];
    this.indent = 0;
    if (this)
      this.args = args;
  }
  indented(fn) {
    this.indent += 1;
    fn(this);
    this.indent -= 1;
  }
  write(arg) {
    if (typeof arg === "function") {
      arg(this, { execution: "sync" });
      arg(this, { execution: "async" });
      return;
    }
    const content = arg;
    const lines = content.split(`
`).filter((x) => x);
    const minIndent = Math.min(...lines.map((x) => x.length - x.trimStart().length));
    const dedented = lines.map((x) => x.slice(minIndent)).map((x) => " ".repeat(this.indent * 2) + x);
    for (const line of dedented) {
      this.content.push(line);
    }
  }
  compile() {
    const F = Function;
    const args = this?.args;
    const content = this?.content ?? [``];
    const lines = [...content.map((x) => `  ${x}`)];
    return new F(...args, lines.join(`
`));
  }
}

// ../ts-spaces/smartkhata/node_modules/zod/v4/core/versions.js
var version = {
  major: 4,
  minor: 4,
  patch: 3
};

// ../ts-spaces/smartkhata/node_modules/zod/v4/core/schemas.js
var $ZodType = /* @__PURE__ */ $constructor("$ZodType", (inst, def) => {
  var _a;
  inst ?? (inst = {});
  inst._zod.def = def;
  inst._zod.bag = inst._zod.bag || {};
  inst._zod.version = version;
  const checks = [...inst._zod.def.checks ?? []];
  if (inst._zod.traits.has("$ZodCheck")) {
    checks.unshift(inst);
  }
  for (const ch of checks) {
    for (const fn of ch._zod.onattach) {
      fn(inst);
    }
  }
  if (checks.length === 0) {
    (_a = inst._zod).deferred ?? (_a.deferred = []);
    inst._zod.deferred?.push(() => {
      inst._zod.run = inst._zod.parse;
    });
  } else {
    const runChecks = (payload, checks, ctx) => {
      let isAborted = aborted(payload);
      let asyncResult;
      for (const ch of checks) {
        if (ch._zod.def.when) {
          if (explicitlyAborted(payload))
            continue;
          const shouldRun = ch._zod.def.when(payload);
          if (!shouldRun)
            continue;
        } else if (isAborted) {
          continue;
        }
        const currLen = payload.issues.length;
        const _ = ch._zod.check(payload);
        if (_ instanceof Promise && ctx?.async === false) {
          throw new $ZodAsyncError;
        }
        if (asyncResult || _ instanceof Promise) {
          asyncResult = (asyncResult ?? Promise.resolve()).then(async () => {
            await _;
            const nextLen = payload.issues.length;
            if (nextLen === currLen)
              return;
            if (!isAborted)
              isAborted = aborted(payload, currLen);
          });
        } else {
          const nextLen = payload.issues.length;
          if (nextLen === currLen)
            continue;
          if (!isAborted)
            isAborted = aborted(payload, currLen);
        }
      }
      if (asyncResult) {
        return asyncResult.then(() => {
          return payload;
        });
      }
      return payload;
    };
    const handleCanaryResult = (canary, payload, ctx) => {
      if (aborted(canary)) {
        canary.aborted = true;
        return canary;
      }
      const checkResult = runChecks(payload, checks, ctx);
      if (checkResult instanceof Promise) {
        if (ctx.async === false)
          throw new $ZodAsyncError;
        return checkResult.then((checkResult) => inst._zod.parse(checkResult, ctx));
      }
      return inst._zod.parse(checkResult, ctx);
    };
    inst._zod.run = (payload, ctx) => {
      if (ctx.skipChecks) {
        return inst._zod.parse(payload, ctx);
      }
      if (ctx.direction === "backward") {
        const canary = inst._zod.parse({ value: payload.value, issues: [] }, { ...ctx, skipChecks: true });
        if (canary instanceof Promise) {
          return canary.then((canary) => {
            return handleCanaryResult(canary, payload, ctx);
          });
        }
        return handleCanaryResult(canary, payload, ctx);
      }
      const result = inst._zod.parse(payload, ctx);
      if (result instanceof Promise) {
        if (ctx.async === false)
          throw new $ZodAsyncError;
        return result.then((result) => runChecks(result, checks, ctx));
      }
      return runChecks(result, checks, ctx);
    };
  }
  defineLazy(inst, "~standard", () => ({
    validate: (value) => {
      try {
        const r = safeParse(inst, value);
        return r.success ? { value: r.data } : { issues: r.error?.issues };
      } catch (_) {
        return safeParseAsync(inst, value).then((r) => r.success ? { value: r.data } : { issues: r.error?.issues });
      }
    },
    vendor: "zod",
    version: 1
  }));
});
var $ZodString = /* @__PURE__ */ $constructor("$ZodString", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = [...inst?._zod.bag?.patterns ?? []].pop() ?? string(inst._zod.bag);
  inst._zod.parse = (payload, _) => {
    if (def.coerce)
      try {
        payload.value = String(payload.value);
      } catch (_) {}
    if (typeof payload.value === "string")
      return payload;
    payload.issues.push({
      expected: "string",
      code: "invalid_type",
      input: payload.value,
      inst
    });
    return payload;
  };
});
var $ZodStringFormat = /* @__PURE__ */ $constructor("$ZodStringFormat", (inst, def) => {
  $ZodCheckStringFormat.init(inst, def);
  $ZodString.init(inst, def);
});
var $ZodGUID = /* @__PURE__ */ $constructor("$ZodGUID", (inst, def) => {
  def.pattern ?? (def.pattern = guid);
  $ZodStringFormat.init(inst, def);
});
var $ZodUUID = /* @__PURE__ */ $constructor("$ZodUUID", (inst, def) => {
  if (def.version) {
    const versionMap = {
      v1: 1,
      v2: 2,
      v3: 3,
      v4: 4,
      v5: 5,
      v6: 6,
      v7: 7,
      v8: 8
    };
    const v = versionMap[def.version];
    if (v === undefined)
      throw new Error(`Invalid UUID version: "${def.version}"`);
    def.pattern ?? (def.pattern = uuid(v));
  } else
    def.pattern ?? (def.pattern = uuid());
  $ZodStringFormat.init(inst, def);
});
var $ZodEmail = /* @__PURE__ */ $constructor("$ZodEmail", (inst, def) => {
  def.pattern ?? (def.pattern = email);
  $ZodStringFormat.init(inst, def);
});
var $ZodURL = /* @__PURE__ */ $constructor("$ZodURL", (inst, def) => {
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    try {
      const trimmed = payload.value.trim();
      if (!def.normalize && def.protocol?.source === httpProtocol.source) {
        if (!/^https?:\/\//i.test(trimmed)) {
          payload.issues.push({
            code: "invalid_format",
            format: "url",
            note: "Invalid URL format",
            input: payload.value,
            inst,
            continue: !def.abort
          });
          return;
        }
      }
      const url = new URL(trimmed);
      if (def.hostname) {
        def.hostname.lastIndex = 0;
        if (!def.hostname.test(url.hostname)) {
          payload.issues.push({
            code: "invalid_format",
            format: "url",
            note: "Invalid hostname",
            pattern: def.hostname.source,
            input: payload.value,
            inst,
            continue: !def.abort
          });
        }
      }
      if (def.protocol) {
        def.protocol.lastIndex = 0;
        if (!def.protocol.test(url.protocol.endsWith(":") ? url.protocol.slice(0, -1) : url.protocol)) {
          payload.issues.push({
            code: "invalid_format",
            format: "url",
            note: "Invalid protocol",
            pattern: def.protocol.source,
            input: payload.value,
            inst,
            continue: !def.abort
          });
        }
      }
      if (def.normalize) {
        payload.value = url.href;
      } else {
        payload.value = trimmed;
      }
      return;
    } catch (_) {
      payload.issues.push({
        code: "invalid_format",
        format: "url",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodEmoji = /* @__PURE__ */ $constructor("$ZodEmoji", (inst, def) => {
  def.pattern ?? (def.pattern = emoji());
  $ZodStringFormat.init(inst, def);
});
var $ZodNanoID = /* @__PURE__ */ $constructor("$ZodNanoID", (inst, def) => {
  def.pattern ?? (def.pattern = nanoid);
  $ZodStringFormat.init(inst, def);
});
var $ZodCUID = /* @__PURE__ */ $constructor("$ZodCUID", (inst, def) => {
  def.pattern ?? (def.pattern = cuid);
  $ZodStringFormat.init(inst, def);
});
var $ZodCUID2 = /* @__PURE__ */ $constructor("$ZodCUID2", (inst, def) => {
  def.pattern ?? (def.pattern = cuid2);
  $ZodStringFormat.init(inst, def);
});
var $ZodULID = /* @__PURE__ */ $constructor("$ZodULID", (inst, def) => {
  def.pattern ?? (def.pattern = ulid);
  $ZodStringFormat.init(inst, def);
});
var $ZodXID = /* @__PURE__ */ $constructor("$ZodXID", (inst, def) => {
  def.pattern ?? (def.pattern = xid);
  $ZodStringFormat.init(inst, def);
});
var $ZodKSUID = /* @__PURE__ */ $constructor("$ZodKSUID", (inst, def) => {
  def.pattern ?? (def.pattern = ksuid);
  $ZodStringFormat.init(inst, def);
});
var $ZodISODateTime = /* @__PURE__ */ $constructor("$ZodISODateTime", (inst, def) => {
  def.pattern ?? (def.pattern = datetime2(def));
  $ZodStringFormat.init(inst, def);
});
var $ZodISODate = /* @__PURE__ */ $constructor("$ZodISODate", (inst, def) => {
  def.pattern ?? (def.pattern = date);
  $ZodStringFormat.init(inst, def);
});
var $ZodISOTime = /* @__PURE__ */ $constructor("$ZodISOTime", (inst, def) => {
  def.pattern ?? (def.pattern = time(def));
  $ZodStringFormat.init(inst, def);
});
var $ZodISODuration = /* @__PURE__ */ $constructor("$ZodISODuration", (inst, def) => {
  def.pattern ?? (def.pattern = duration);
  $ZodStringFormat.init(inst, def);
});
var $ZodIPv4 = /* @__PURE__ */ $constructor("$ZodIPv4", (inst, def) => {
  def.pattern ?? (def.pattern = ipv4);
  $ZodStringFormat.init(inst, def);
  inst._zod.bag.format = `ipv4`;
});
var $ZodIPv6 = /* @__PURE__ */ $constructor("$ZodIPv6", (inst, def) => {
  def.pattern ?? (def.pattern = ipv6);
  $ZodStringFormat.init(inst, def);
  inst._zod.bag.format = `ipv6`;
  inst._zod.check = (payload) => {
    try {
      new URL(`http://[${payload.value}]`);
    } catch {
      payload.issues.push({
        code: "invalid_format",
        format: "ipv6",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodCIDRv4 = /* @__PURE__ */ $constructor("$ZodCIDRv4", (inst, def) => {
  def.pattern ?? (def.pattern = cidrv4);
  $ZodStringFormat.init(inst, def);
});
var $ZodCIDRv6 = /* @__PURE__ */ $constructor("$ZodCIDRv6", (inst, def) => {
  def.pattern ?? (def.pattern = cidrv6);
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    const parts = payload.value.split("/");
    try {
      if (parts.length !== 2)
        throw new Error;
      const [address, prefix] = parts;
      if (!prefix)
        throw new Error;
      const prefixNum = Number(prefix);
      if (`${prefixNum}` !== prefix)
        throw new Error;
      if (prefixNum < 0 || prefixNum > 128)
        throw new Error;
      new URL(`http://[${address}]`);
    } catch {
      payload.issues.push({
        code: "invalid_format",
        format: "cidrv6",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    }
  };
});
function isValidBase64(data) {
  if (data === "")
    return true;
  if (/\s/.test(data))
    return false;
  if (data.length % 4 !== 0)
    return false;
  try {
    atob(data);
    return true;
  } catch {
    return false;
  }
}
var $ZodBase64 = /* @__PURE__ */ $constructor("$ZodBase64", (inst, def) => {
  def.pattern ?? (def.pattern = base64);
  $ZodStringFormat.init(inst, def);
  inst._zod.bag.contentEncoding = "base64";
  inst._zod.check = (payload) => {
    if (isValidBase64(payload.value))
      return;
    payload.issues.push({
      code: "invalid_format",
      format: "base64",
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
function isValidBase64URL(data) {
  if (!base64url.test(data))
    return false;
  const base64 = data.replace(/[-_]/g, (c) => c === "-" ? "+" : "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  return isValidBase64(padded);
}
var $ZodBase64URL = /* @__PURE__ */ $constructor("$ZodBase64URL", (inst, def) => {
  def.pattern ?? (def.pattern = base64url);
  $ZodStringFormat.init(inst, def);
  inst._zod.bag.contentEncoding = "base64url";
  inst._zod.check = (payload) => {
    if (isValidBase64URL(payload.value))
      return;
    payload.issues.push({
      code: "invalid_format",
      format: "base64url",
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodE164 = /* @__PURE__ */ $constructor("$ZodE164", (inst, def) => {
  def.pattern ?? (def.pattern = e164);
  $ZodStringFormat.init(inst, def);
});
function isValidJWT(token, algorithm = null) {
  try {
    const tokensParts = token.split(".");
    if (tokensParts.length !== 3)
      return false;
    const [header] = tokensParts;
    if (!header)
      return false;
    const parsedHeader = JSON.parse(atob(header));
    if ("typ" in parsedHeader && parsedHeader?.typ !== "JWT")
      return false;
    if (!parsedHeader.alg)
      return false;
    if (algorithm && (!("alg" in parsedHeader) || parsedHeader.alg !== algorithm))
      return false;
    return true;
  } catch {
    return false;
  }
}
var $ZodJWT = /* @__PURE__ */ $constructor("$ZodJWT", (inst, def) => {
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (isValidJWT(payload.value, def.alg))
      return;
    payload.issues.push({
      code: "invalid_format",
      format: "jwt",
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodNumber = /* @__PURE__ */ $constructor("$ZodNumber", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = inst._zod.bag.pattern ?? number;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = Number(payload.value);
      } catch (_) {}
    const input = payload.value;
    if (typeof input === "number" && !Number.isNaN(input) && Number.isFinite(input)) {
      return payload;
    }
    const received = typeof input === "number" ? Number.isNaN(input) ? "NaN" : !Number.isFinite(input) ? "Infinity" : undefined : undefined;
    payload.issues.push({
      expected: "number",
      code: "invalid_type",
      input,
      inst,
      ...received ? { received } : {}
    });
    return payload;
  };
});
var $ZodNumberFormat = /* @__PURE__ */ $constructor("$ZodNumberFormat", (inst, def) => {
  $ZodCheckNumberFormat.init(inst, def);
  $ZodNumber.init(inst, def);
});
var $ZodBoolean = /* @__PURE__ */ $constructor("$ZodBoolean", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = boolean;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = Boolean(payload.value);
      } catch (_) {}
    const input = payload.value;
    if (typeof input === "boolean")
      return payload;
    payload.issues.push({
      expected: "boolean",
      code: "invalid_type",
      input,
      inst
    });
    return payload;
  };
});
var $ZodUnknown = /* @__PURE__ */ $constructor("$ZodUnknown", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload) => payload;
});
var $ZodNever = /* @__PURE__ */ $constructor("$ZodNever", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _ctx) => {
    payload.issues.push({
      expected: "never",
      code: "invalid_type",
      input: payload.value,
      inst
    });
    return payload;
  };
});
function handleArrayResult(result, final, index) {
  if (result.issues.length) {
    final.issues.push(...prefixIssues(index, result.issues));
  }
  final.value[index] = result.value;
}
var $ZodArray = /* @__PURE__ */ $constructor("$ZodArray", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    if (!Array.isArray(input)) {
      payload.issues.push({
        expected: "array",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    payload.value = Array(input.length);
    const proms = [];
    for (let i = 0;i < input.length; i++) {
      const item = input[i];
      const result = def.element._zod.run({
        value: item,
        issues: []
      }, ctx);
      if (result instanceof Promise) {
        proms.push(result.then((result) => handleArrayResult(result, payload, i)));
      } else {
        handleArrayResult(result, payload, i);
      }
    }
    if (proms.length) {
      return Promise.all(proms).then(() => payload);
    }
    return payload;
  };
});
function handlePropertyResult(result, final, key, input, isOptionalIn, isOptionalOut) {
  const isPresent = key in input;
  if (result.issues.length) {
    if (isOptionalIn && isOptionalOut && !isPresent) {
      return;
    }
    final.issues.push(...prefixIssues(key, result.issues));
  }
  if (!isPresent && !isOptionalIn) {
    if (!result.issues.length) {
      final.issues.push({
        code: "invalid_type",
        expected: "nonoptional",
        input: undefined,
        path: [key]
      });
    }
    return;
  }
  if (result.value === undefined) {
    if (isPresent) {
      final.value[key] = undefined;
    }
  } else {
    final.value[key] = result.value;
  }
}
function normalizeDef(def) {
  const keys = Object.keys(def.shape);
  for (const k of keys) {
    if (!def.shape?.[k]?._zod?.traits?.has("$ZodType")) {
      throw new Error(`Invalid element at key "${k}": expected a Zod schema`);
    }
  }
  const okeys = optionalKeys(def.shape);
  return {
    ...def,
    keys,
    keySet: new Set(keys),
    numKeys: keys.length,
    optionalKeys: new Set(okeys)
  };
}
function handleCatchall(proms, input, payload, ctx, def, inst) {
  const unrecognized = [];
  const keySet = def.keySet;
  const _catchall = def.catchall._zod;
  const t = _catchall.def.type;
  const isOptionalIn = _catchall.optin === "optional";
  const isOptionalOut = _catchall.optout === "optional";
  for (const key in input) {
    if (key === "__proto__")
      continue;
    if (keySet.has(key))
      continue;
    if (t === "never") {
      unrecognized.push(key);
      continue;
    }
    const r = _catchall.run({ value: input[key], issues: [] }, ctx);
    if (r instanceof Promise) {
      proms.push(r.then((r) => handlePropertyResult(r, payload, key, input, isOptionalIn, isOptionalOut)));
    } else {
      handlePropertyResult(r, payload, key, input, isOptionalIn, isOptionalOut);
    }
  }
  if (unrecognized.length) {
    payload.issues.push({
      code: "unrecognized_keys",
      keys: unrecognized,
      input,
      inst
    });
  }
  if (!proms.length)
    return payload;
  return Promise.all(proms).then(() => {
    return payload;
  });
}
var $ZodObject = /* @__PURE__ */ $constructor("$ZodObject", (inst, def) => {
  $ZodType.init(inst, def);
  const desc = Object.getOwnPropertyDescriptor(def, "shape");
  if (!desc?.get) {
    const sh = def.shape;
    Object.defineProperty(def, "shape", {
      get: () => {
        const newSh = { ...sh };
        Object.defineProperty(def, "shape", {
          value: newSh
        });
        return newSh;
      }
    });
  }
  const _normalized = cached(() => normalizeDef(def));
  defineLazy(inst._zod, "propValues", () => {
    const shape = def.shape;
    const propValues = {};
    for (const key in shape) {
      const field = shape[key]._zod;
      if (field.values) {
        propValues[key] ?? (propValues[key] = new Set);
        for (const v of field.values)
          propValues[key].add(v);
      }
    }
    return propValues;
  });
  const isObject2 = isObject;
  const catchall = def.catchall;
  let value;
  inst._zod.parse = (payload, ctx) => {
    value ?? (value = _normalized.value);
    const input = payload.value;
    if (!isObject2(input)) {
      payload.issues.push({
        expected: "object",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    payload.value = {};
    const proms = [];
    const shape = value.shape;
    for (const key of value.keys) {
      const el = shape[key];
      const isOptionalIn = el._zod.optin === "optional";
      const isOptionalOut = el._zod.optout === "optional";
      const r = el._zod.run({ value: input[key], issues: [] }, ctx);
      if (r instanceof Promise) {
        proms.push(r.then((r) => handlePropertyResult(r, payload, key, input, isOptionalIn, isOptionalOut)));
      } else {
        handlePropertyResult(r, payload, key, input, isOptionalIn, isOptionalOut);
      }
    }
    if (!catchall) {
      return proms.length ? Promise.all(proms).then(() => payload) : payload;
    }
    return handleCatchall(proms, input, payload, ctx, _normalized.value, inst);
  };
});
var $ZodObjectJIT = /* @__PURE__ */ $constructor("$ZodObjectJIT", (inst, def) => {
  $ZodObject.init(inst, def);
  const superParse = inst._zod.parse;
  const _normalized = cached(() => normalizeDef(def));
  const generateFastpass = (shape) => {
    const doc = new Doc(["shape", "payload", "ctx"]);
    const normalized = _normalized.value;
    const parseStr = (key) => {
      const k = esc(key);
      return `shape[${k}]._zod.run({ value: input[${k}], issues: [] }, ctx)`;
    };
    doc.write(`const input = payload.value;`);
    const ids = Object.create(null);
    let counter = 0;
    for (const key of normalized.keys) {
      ids[key] = `key_${counter++}`;
    }
    doc.write(`const newResult = {};`);
    for (const key of normalized.keys) {
      const id = ids[key];
      const k = esc(key);
      const schema = shape[key];
      const isOptionalIn = schema?._zod?.optin === "optional";
      const isOptionalOut = schema?._zod?.optout === "optional";
      doc.write(`const ${id} = ${parseStr(key)};`);
      if (isOptionalIn && isOptionalOut) {
        doc.write(`
        if (${id}.issues.length) {
          if (${k} in input) {
            payload.issues = payload.issues.concat(${id}.issues.map(iss => ({
              ...iss,
              path: iss.path ? [${k}, ...iss.path] : [${k}]
            })));
          }
        }
        
        if (${id}.value === undefined) {
          if (${k} in input) {
            newResult[${k}] = undefined;
          }
        } else {
          newResult[${k}] = ${id}.value;
        }
        
      `);
      } else if (!isOptionalIn) {
        doc.write(`
        const ${id}_present = ${k} in input;
        if (${id}.issues.length) {
          payload.issues = payload.issues.concat(${id}.issues.map(iss => ({
            ...iss,
            path: iss.path ? [${k}, ...iss.path] : [${k}]
          })));
        }
        if (!${id}_present && !${id}.issues.length) {
          payload.issues.push({
            code: "invalid_type",
            expected: "nonoptional",
            input: undefined,
            path: [${k}]
          });
        }

        if (${id}_present) {
          if (${id}.value === undefined) {
            newResult[${k}] = undefined;
          } else {
            newResult[${k}] = ${id}.value;
          }
        }

      `);
      } else {
        doc.write(`
        if (${id}.issues.length) {
          payload.issues = payload.issues.concat(${id}.issues.map(iss => ({
            ...iss,
            path: iss.path ? [${k}, ...iss.path] : [${k}]
          })));
        }
        
        if (${id}.value === undefined) {
          if (${k} in input) {
            newResult[${k}] = undefined;
          }
        } else {
          newResult[${k}] = ${id}.value;
        }
        
      `);
      }
    }
    doc.write(`payload.value = newResult;`);
    doc.write(`return payload;`);
    const fn = doc.compile();
    return (payload, ctx) => fn(shape, payload, ctx);
  };
  let fastpass;
  const isObject2 = isObject;
  const jit = !globalConfig.jitless;
  const allowsEval2 = allowsEval;
  const fastEnabled = jit && allowsEval2.value;
  const catchall = def.catchall;
  let value;
  inst._zod.parse = (payload, ctx) => {
    value ?? (value = _normalized.value);
    const input = payload.value;
    if (!isObject2(input)) {
      payload.issues.push({
        expected: "object",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    if (jit && fastEnabled && ctx?.async === false && ctx.jitless !== true) {
      if (!fastpass)
        fastpass = generateFastpass(def.shape);
      payload = fastpass(payload, ctx);
      if (!catchall)
        return payload;
      return handleCatchall([], input, payload, ctx, value, inst);
    }
    return superParse(payload, ctx);
  };
});
function handleUnionResults(results, final, inst, ctx) {
  for (const result of results) {
    if (result.issues.length === 0) {
      final.value = result.value;
      return final;
    }
  }
  const nonaborted = results.filter((r) => !aborted(r));
  if (nonaborted.length === 1) {
    final.value = nonaborted[0].value;
    return nonaborted[0];
  }
  final.issues.push({
    code: "invalid_union",
    input: final.value,
    inst,
    errors: results.map((result) => result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
  });
  return final;
}
var $ZodUnion = /* @__PURE__ */ $constructor("$ZodUnion", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazy(inst._zod, "optin", () => def.options.some((o) => o._zod.optin === "optional") ? "optional" : undefined);
  defineLazy(inst._zod, "optout", () => def.options.some((o) => o._zod.optout === "optional") ? "optional" : undefined);
  defineLazy(inst._zod, "values", () => {
    if (def.options.every((o) => o._zod.values)) {
      return new Set(def.options.flatMap((option) => Array.from(option._zod.values)));
    }
    return;
  });
  defineLazy(inst._zod, "pattern", () => {
    if (def.options.every((o) => o._zod.pattern)) {
      const patterns = def.options.map((o) => o._zod.pattern);
      return new RegExp(`^(${patterns.map((p) => cleanRegex(p.source)).join("|")})$`);
    }
    return;
  });
  const first = def.options.length === 1 ? def.options[0]._zod.run : null;
  inst._zod.parse = (payload, ctx) => {
    if (first) {
      return first(payload, ctx);
    }
    let async = false;
    const results = [];
    for (const option of def.options) {
      const result = option._zod.run({
        value: payload.value,
        issues: []
      }, ctx);
      if (result instanceof Promise) {
        results.push(result);
        async = true;
      } else {
        if (result.issues.length === 0)
          return result;
        results.push(result);
      }
    }
    if (!async)
      return handleUnionResults(results, payload, inst, ctx);
    return Promise.all(results).then((results) => {
      return handleUnionResults(results, payload, inst, ctx);
    });
  };
});
var $ZodIntersection = /* @__PURE__ */ $constructor("$ZodIntersection", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    const left = def.left._zod.run({ value: input, issues: [] }, ctx);
    const right = def.right._zod.run({ value: input, issues: [] }, ctx);
    const async = left instanceof Promise || right instanceof Promise;
    if (async) {
      return Promise.all([left, right]).then(([left, right]) => {
        return handleIntersectionResults(payload, left, right);
      });
    }
    return handleIntersectionResults(payload, left, right);
  };
});
function mergeValues(a, b) {
  if (a === b) {
    return { valid: true, data: a };
  }
  if (a instanceof Date && b instanceof Date && +a === +b) {
    return { valid: true, data: a };
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const bKeys = Object.keys(b);
    const sharedKeys = Object.keys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    for (const key of sharedKeys) {
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return {
          valid: false,
          mergeErrorPath: [key, ...sharedValue.mergeErrorPath]
        };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) {
      return { valid: false, mergeErrorPath: [] };
    }
    const newArray = [];
    for (let index = 0;index < a.length; index++) {
      const itemA = a[index];
      const itemB = b[index];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return {
          valid: false,
          mergeErrorPath: [index, ...sharedValue.mergeErrorPath]
        };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  }
  return { valid: false, mergeErrorPath: [] };
}
function handleIntersectionResults(result, left, right) {
  const unrecKeys = new Map;
  let unrecIssue;
  for (const iss of left.issues) {
    if (iss.code === "unrecognized_keys") {
      unrecIssue ?? (unrecIssue = iss);
      for (const k of iss.keys) {
        if (!unrecKeys.has(k))
          unrecKeys.set(k, {});
        unrecKeys.get(k).l = true;
      }
    } else {
      result.issues.push(iss);
    }
  }
  for (const iss of right.issues) {
    if (iss.code === "unrecognized_keys") {
      for (const k of iss.keys) {
        if (!unrecKeys.has(k))
          unrecKeys.set(k, {});
        unrecKeys.get(k).r = true;
      }
    } else {
      result.issues.push(iss);
    }
  }
  const bothKeys = [...unrecKeys].filter(([, f]) => f.l && f.r).map(([k]) => k);
  if (bothKeys.length && unrecIssue) {
    result.issues.push({ ...unrecIssue, keys: bothKeys });
  }
  if (aborted(result))
    return result;
  const merged = mergeValues(left.value, right.value);
  if (!merged.valid) {
    throw new Error(`Unmergable intersection. Error path: ` + `${JSON.stringify(merged.mergeErrorPath)}`);
  }
  result.value = merged.data;
  return result;
}
var $ZodRecord = /* @__PURE__ */ $constructor("$ZodRecord", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    if (!isPlainObject(input)) {
      payload.issues.push({
        expected: "record",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    const proms = [];
    const values = def.keyType._zod.values;
    if (values) {
      payload.value = {};
      const recordKeys = new Set;
      for (const key of values) {
        if (typeof key === "string" || typeof key === "number" || typeof key === "symbol") {
          recordKeys.add(typeof key === "number" ? key.toString() : key);
          const keyResult = def.keyType._zod.run({ value: key, issues: [] }, ctx);
          if (keyResult instanceof Promise) {
            throw new Error("Async schemas not supported in object keys currently");
          }
          if (keyResult.issues.length) {
            payload.issues.push({
              code: "invalid_key",
              origin: "record",
              issues: keyResult.issues.map((iss) => finalizeIssue(iss, ctx, config())),
              input: key,
              path: [key],
              inst
            });
            continue;
          }
          const outKey = keyResult.value;
          const result = def.valueType._zod.run({ value: input[key], issues: [] }, ctx);
          if (result instanceof Promise) {
            proms.push(result.then((result) => {
              if (result.issues.length) {
                payload.issues.push(...prefixIssues(key, result.issues));
              }
              payload.value[outKey] = result.value;
            }));
          } else {
            if (result.issues.length) {
              payload.issues.push(...prefixIssues(key, result.issues));
            }
            payload.value[outKey] = result.value;
          }
        }
      }
      let unrecognized;
      for (const key in input) {
        if (!recordKeys.has(key)) {
          unrecognized = unrecognized ?? [];
          unrecognized.push(key);
        }
      }
      if (unrecognized && unrecognized.length > 0) {
        payload.issues.push({
          code: "unrecognized_keys",
          input,
          inst,
          keys: unrecognized
        });
      }
    } else {
      payload.value = {};
      for (const key of Reflect.ownKeys(input)) {
        if (key === "__proto__")
          continue;
        if (!Object.prototype.propertyIsEnumerable.call(input, key))
          continue;
        let keyResult = def.keyType._zod.run({ value: key, issues: [] }, ctx);
        if (keyResult instanceof Promise) {
          throw new Error("Async schemas not supported in object keys currently");
        }
        const checkNumericKey = typeof key === "string" && number.test(key) && keyResult.issues.length;
        if (checkNumericKey) {
          const retryResult = def.keyType._zod.run({ value: Number(key), issues: [] }, ctx);
          if (retryResult instanceof Promise) {
            throw new Error("Async schemas not supported in object keys currently");
          }
          if (retryResult.issues.length === 0) {
            keyResult = retryResult;
          }
        }
        if (keyResult.issues.length) {
          if (def.mode === "loose") {
            payload.value[key] = input[key];
          } else {
            payload.issues.push({
              code: "invalid_key",
              origin: "record",
              issues: keyResult.issues.map((iss) => finalizeIssue(iss, ctx, config())),
              input: key,
              path: [key],
              inst
            });
          }
          continue;
        }
        const result = def.valueType._zod.run({ value: input[key], issues: [] }, ctx);
        if (result instanceof Promise) {
          proms.push(result.then((result) => {
            if (result.issues.length) {
              payload.issues.push(...prefixIssues(key, result.issues));
            }
            payload.value[keyResult.value] = result.value;
          }));
        } else {
          if (result.issues.length) {
            payload.issues.push(...prefixIssues(key, result.issues));
          }
          payload.value[keyResult.value] = result.value;
        }
      }
    }
    if (proms.length) {
      return Promise.all(proms).then(() => payload);
    }
    return payload;
  };
});
var $ZodEnum = /* @__PURE__ */ $constructor("$ZodEnum", (inst, def) => {
  $ZodType.init(inst, def);
  const values = getEnumValues(def.entries);
  const valuesSet = new Set(values);
  inst._zod.values = valuesSet;
  inst._zod.pattern = new RegExp(`^(${values.filter((k) => propertyKeyTypes.has(typeof k)).map((o) => typeof o === "string" ? escapeRegex(o) : o.toString()).join("|")})$`);
  inst._zod.parse = (payload, _ctx) => {
    const input = payload.value;
    if (valuesSet.has(input)) {
      return payload;
    }
    payload.issues.push({
      code: "invalid_value",
      values,
      input,
      inst
    });
    return payload;
  };
});
var $ZodLiteral = /* @__PURE__ */ $constructor("$ZodLiteral", (inst, def) => {
  $ZodType.init(inst, def);
  if (def.values.length === 0) {
    throw new Error("Cannot create literal schema with no valid values");
  }
  const values = new Set(def.values);
  inst._zod.values = values;
  inst._zod.pattern = new RegExp(`^(${def.values.map((o) => typeof o === "string" ? escapeRegex(o) : o ? escapeRegex(o.toString()) : String(o)).join("|")})$`);
  inst._zod.parse = (payload, _ctx) => {
    const input = payload.value;
    if (values.has(input)) {
      return payload;
    }
    payload.issues.push({
      code: "invalid_value",
      values: def.values,
      input,
      inst
    });
    return payload;
  };
});
var $ZodTransform = /* @__PURE__ */ $constructor("$ZodTransform", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "optional";
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      throw new $ZodEncodeError(inst.constructor.name);
    }
    const _out = def.transform(payload.value, payload);
    if (ctx.async) {
      const output = _out instanceof Promise ? _out : Promise.resolve(_out);
      return output.then((output) => {
        payload.value = output;
        payload.fallback = true;
        return payload;
      });
    }
    if (_out instanceof Promise) {
      throw new $ZodAsyncError;
    }
    payload.value = _out;
    payload.fallback = true;
    return payload;
  };
});
function handleOptionalResult(result, input) {
  if (input === undefined && (result.issues.length || result.fallback)) {
    return { issues: [], value: undefined };
  }
  return result;
}
var $ZodOptional = /* @__PURE__ */ $constructor("$ZodOptional", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "optional";
  inst._zod.optout = "optional";
  defineLazy(inst._zod, "values", () => {
    return def.innerType._zod.values ? new Set([...def.innerType._zod.values, undefined]) : undefined;
  });
  defineLazy(inst._zod, "pattern", () => {
    const pattern = def.innerType._zod.pattern;
    return pattern ? new RegExp(`^(${cleanRegex(pattern.source)})?$`) : undefined;
  });
  inst._zod.parse = (payload, ctx) => {
    if (def.innerType._zod.optin === "optional") {
      const input = payload.value;
      const result = def.innerType._zod.run(payload, ctx);
      if (result instanceof Promise)
        return result.then((r) => handleOptionalResult(r, input));
      return handleOptionalResult(result, input);
    }
    if (payload.value === undefined) {
      return payload;
    }
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodExactOptional = /* @__PURE__ */ $constructor("$ZodExactOptional", (inst, def) => {
  $ZodOptional.init(inst, def);
  defineLazy(inst._zod, "values", () => def.innerType._zod.values);
  defineLazy(inst._zod, "pattern", () => def.innerType._zod.pattern);
  inst._zod.parse = (payload, ctx) => {
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodNullable = /* @__PURE__ */ $constructor("$ZodNullable", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazy(inst._zod, "optin", () => def.innerType._zod.optin);
  defineLazy(inst._zod, "optout", () => def.innerType._zod.optout);
  defineLazy(inst._zod, "pattern", () => {
    const pattern = def.innerType._zod.pattern;
    return pattern ? new RegExp(`^(${cleanRegex(pattern.source)}|null)$`) : undefined;
  });
  defineLazy(inst._zod, "values", () => {
    return def.innerType._zod.values ? new Set([...def.innerType._zod.values, null]) : undefined;
  });
  inst._zod.parse = (payload, ctx) => {
    if (payload.value === null)
      return payload;
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodDefault = /* @__PURE__ */ $constructor("$ZodDefault", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "optional";
  defineLazy(inst._zod, "values", () => def.innerType._zod.values);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    if (payload.value === undefined) {
      payload.value = def.defaultValue;
      return payload;
    }
    const result = def.innerType._zod.run(payload, ctx);
    if (result instanceof Promise) {
      return result.then((result) => handleDefaultResult(result, def));
    }
    return handleDefaultResult(result, def);
  };
});
function handleDefaultResult(payload, def) {
  if (payload.value === undefined) {
    payload.value = def.defaultValue;
  }
  return payload;
}
var $ZodPrefault = /* @__PURE__ */ $constructor("$ZodPrefault", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "optional";
  defineLazy(inst._zod, "values", () => def.innerType._zod.values);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    if (payload.value === undefined) {
      payload.value = def.defaultValue;
    }
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodNonOptional = /* @__PURE__ */ $constructor("$ZodNonOptional", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazy(inst._zod, "values", () => {
    const v = def.innerType._zod.values;
    return v ? new Set([...v].filter((x) => x !== undefined)) : undefined;
  });
  inst._zod.parse = (payload, ctx) => {
    const result = def.innerType._zod.run(payload, ctx);
    if (result instanceof Promise) {
      return result.then((result) => handleNonOptionalResult(result, inst));
    }
    return handleNonOptionalResult(result, inst);
  };
});
function handleNonOptionalResult(payload, inst) {
  if (!payload.issues.length && payload.value === undefined) {
    payload.issues.push({
      code: "invalid_type",
      expected: "nonoptional",
      input: payload.value,
      inst
    });
  }
  return payload;
}
var $ZodCatch = /* @__PURE__ */ $constructor("$ZodCatch", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "optional";
  defineLazy(inst._zod, "optout", () => def.innerType._zod.optout);
  defineLazy(inst._zod, "values", () => def.innerType._zod.values);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    const result = def.innerType._zod.run(payload, ctx);
    if (result instanceof Promise) {
      return result.then((result) => {
        payload.value = result.value;
        if (result.issues.length) {
          payload.value = def.catchValue({
            ...payload,
            error: {
              issues: result.issues.map((iss) => finalizeIssue(iss, ctx, config()))
            },
            input: payload.value
          });
          payload.issues = [];
          payload.fallback = true;
        }
        return payload;
      });
    }
    payload.value = result.value;
    if (result.issues.length) {
      payload.value = def.catchValue({
        ...payload,
        error: {
          issues: result.issues.map((iss) => finalizeIssue(iss, ctx, config()))
        },
        input: payload.value
      });
      payload.issues = [];
      payload.fallback = true;
    }
    return payload;
  };
});
var $ZodPipe = /* @__PURE__ */ $constructor("$ZodPipe", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazy(inst._zod, "values", () => def.in._zod.values);
  defineLazy(inst._zod, "optin", () => def.in._zod.optin);
  defineLazy(inst._zod, "optout", () => def.out._zod.optout);
  defineLazy(inst._zod, "propValues", () => def.in._zod.propValues);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      const right = def.out._zod.run(payload, ctx);
      if (right instanceof Promise) {
        return right.then((right) => handlePipeResult(right, def.in, ctx));
      }
      return handlePipeResult(right, def.in, ctx);
    }
    const left = def.in._zod.run(payload, ctx);
    if (left instanceof Promise) {
      return left.then((left) => handlePipeResult(left, def.out, ctx));
    }
    return handlePipeResult(left, def.out, ctx);
  };
});
function handlePipeResult(left, next, ctx) {
  if (left.issues.length) {
    left.aborted = true;
    return left;
  }
  return next._zod.run({ value: left.value, issues: left.issues, fallback: left.fallback }, ctx);
}
var $ZodReadonly = /* @__PURE__ */ $constructor("$ZodReadonly", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazy(inst._zod, "propValues", () => def.innerType._zod.propValues);
  defineLazy(inst._zod, "values", () => def.innerType._zod.values);
  defineLazy(inst._zod, "optin", () => def.innerType?._zod?.optin);
  defineLazy(inst._zod, "optout", () => def.innerType?._zod?.optout);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    const result = def.innerType._zod.run(payload, ctx);
    if (result instanceof Promise) {
      return result.then(handleReadonlyResult);
    }
    return handleReadonlyResult(result);
  };
});
function handleReadonlyResult(payload) {
  payload.value = Object.freeze(payload.value);
  return payload;
}
var $ZodCustom = /* @__PURE__ */ $constructor("$ZodCustom", (inst, def) => {
  $ZodCheck.init(inst, def);
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _) => {
    return payload;
  };
  inst._zod.check = (payload) => {
    const input = payload.value;
    const r = def.fn(input);
    if (r instanceof Promise) {
      return r.then((r) => handleRefineResult(r, payload, input, inst));
    }
    handleRefineResult(r, payload, input, inst);
    return;
  };
});
function handleRefineResult(result, payload, input, inst) {
  if (!result) {
    const _iss = {
      code: "custom",
      input,
      inst,
      path: [...inst._zod.def.path ?? []],
      continue: !inst._zod.def.abort
    };
    if (inst._zod.def.params)
      _iss.params = inst._zod.def.params;
    payload.issues.push(issue(_iss));
  }
}
// ../ts-spaces/smartkhata/node_modules/zod/v4/core/registries.js
var _a2;
var $output = Symbol("ZodOutput");
var $input = Symbol("ZodInput");

class $ZodRegistry {
  constructor() {
    this._map = new WeakMap;
    this._idmap = new Map;
  }
  add(schema, ..._meta) {
    const meta = _meta[0];
    this._map.set(schema, meta);
    if (meta && typeof meta === "object" && "id" in meta) {
      this._idmap.set(meta.id, schema);
    }
    return this;
  }
  clear() {
    this._map = new WeakMap;
    this._idmap = new Map;
    return this;
  }
  remove(schema) {
    const meta = this._map.get(schema);
    if (meta && typeof meta === "object" && "id" in meta) {
      this._idmap.delete(meta.id);
    }
    this._map.delete(schema);
    return this;
  }
  get(schema) {
    const p = schema._zod.parent;
    if (p) {
      const pm = { ...this.get(p) ?? {} };
      delete pm.id;
      const f = { ...pm, ...this._map.get(schema) };
      return Object.keys(f).length ? f : undefined;
    }
    return this._map.get(schema);
  }
  has(schema) {
    return this._map.has(schema);
  }
}
function registry() {
  return new $ZodRegistry;
}
(_a2 = globalThis).__zod_globalRegistry ?? (_a2.__zod_globalRegistry = registry());
var globalRegistry = globalThis.__zod_globalRegistry;
// ../ts-spaces/smartkhata/node_modules/zod/v4/core/api.js
function _string(Class, params) {
  return new Class({
    type: "string",
    ...normalizeParams(params)
  });
}
function _email(Class, params) {
  return new Class({
    type: "string",
    format: "email",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _guid(Class, params) {
  return new Class({
    type: "string",
    format: "guid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _uuid(Class, params) {
  return new Class({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _uuidv4(Class, params) {
  return new Class({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    version: "v4",
    ...normalizeParams(params)
  });
}
function _uuidv6(Class, params) {
  return new Class({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    version: "v6",
    ...normalizeParams(params)
  });
}
function _uuidv7(Class, params) {
  return new Class({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    version: "v7",
    ...normalizeParams(params)
  });
}
function _url(Class, params) {
  return new Class({
    type: "string",
    format: "url",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _emoji2(Class, params) {
  return new Class({
    type: "string",
    format: "emoji",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _nanoid(Class, params) {
  return new Class({
    type: "string",
    format: "nanoid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _cuid(Class, params) {
  return new Class({
    type: "string",
    format: "cuid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _cuid2(Class, params) {
  return new Class({
    type: "string",
    format: "cuid2",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _ulid(Class, params) {
  return new Class({
    type: "string",
    format: "ulid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _xid(Class, params) {
  return new Class({
    type: "string",
    format: "xid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _ksuid(Class, params) {
  return new Class({
    type: "string",
    format: "ksuid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _ipv4(Class, params) {
  return new Class({
    type: "string",
    format: "ipv4",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _ipv6(Class, params) {
  return new Class({
    type: "string",
    format: "ipv6",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _cidrv4(Class, params) {
  return new Class({
    type: "string",
    format: "cidrv4",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _cidrv6(Class, params) {
  return new Class({
    type: "string",
    format: "cidrv6",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _base64(Class, params) {
  return new Class({
    type: "string",
    format: "base64",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _base64url(Class, params) {
  return new Class({
    type: "string",
    format: "base64url",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _e164(Class, params) {
  return new Class({
    type: "string",
    format: "e164",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _jwt(Class, params) {
  return new Class({
    type: "string",
    format: "jwt",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
function _isoDateTime(Class, params) {
  return new Class({
    type: "string",
    format: "datetime",
    check: "string_format",
    offset: false,
    local: false,
    precision: null,
    ...normalizeParams(params)
  });
}
function _isoDate(Class, params) {
  return new Class({
    type: "string",
    format: "date",
    check: "string_format",
    ...normalizeParams(params)
  });
}
function _isoTime(Class, params) {
  return new Class({
    type: "string",
    format: "time",
    check: "string_format",
    precision: null,
    ...normalizeParams(params)
  });
}
function _isoDuration(Class, params) {
  return new Class({
    type: "string",
    format: "duration",
    check: "string_format",
    ...normalizeParams(params)
  });
}
function _number(Class, params) {
  return new Class({
    type: "number",
    checks: [],
    ...normalizeParams(params)
  });
}
function _int(Class, params) {
  return new Class({
    type: "number",
    check: "number_format",
    abort: false,
    format: "safeint",
    ...normalizeParams(params)
  });
}
function _boolean(Class, params) {
  return new Class({
    type: "boolean",
    ...normalizeParams(params)
  });
}
function _unknown(Class) {
  return new Class({
    type: "unknown"
  });
}
function _never(Class, params) {
  return new Class({
    type: "never",
    ...normalizeParams(params)
  });
}
function _lt(value, params) {
  return new $ZodCheckLessThan({
    check: "less_than",
    ...normalizeParams(params),
    value,
    inclusive: false
  });
}
function _lte(value, params) {
  return new $ZodCheckLessThan({
    check: "less_than",
    ...normalizeParams(params),
    value,
    inclusive: true
  });
}
function _gt(value, params) {
  return new $ZodCheckGreaterThan({
    check: "greater_than",
    ...normalizeParams(params),
    value,
    inclusive: false
  });
}
function _gte(value, params) {
  return new $ZodCheckGreaterThan({
    check: "greater_than",
    ...normalizeParams(params),
    value,
    inclusive: true
  });
}
function _multipleOf(value, params) {
  return new $ZodCheckMultipleOf({
    check: "multiple_of",
    ...normalizeParams(params),
    value
  });
}
function _maxLength(maximum, params) {
  const ch = new $ZodCheckMaxLength({
    check: "max_length",
    ...normalizeParams(params),
    maximum
  });
  return ch;
}
function _minLength(minimum, params) {
  return new $ZodCheckMinLength({
    check: "min_length",
    ...normalizeParams(params),
    minimum
  });
}
function _length(length, params) {
  return new $ZodCheckLengthEquals({
    check: "length_equals",
    ...normalizeParams(params),
    length
  });
}
function _regex(pattern, params) {
  return new $ZodCheckRegex({
    check: "string_format",
    format: "regex",
    ...normalizeParams(params),
    pattern
  });
}
function _lowercase(params) {
  return new $ZodCheckLowerCase({
    check: "string_format",
    format: "lowercase",
    ...normalizeParams(params)
  });
}
function _uppercase(params) {
  return new $ZodCheckUpperCase({
    check: "string_format",
    format: "uppercase",
    ...normalizeParams(params)
  });
}
function _includes(includes, params) {
  return new $ZodCheckIncludes({
    check: "string_format",
    format: "includes",
    ...normalizeParams(params),
    includes
  });
}
function _startsWith(prefix, params) {
  return new $ZodCheckStartsWith({
    check: "string_format",
    format: "starts_with",
    ...normalizeParams(params),
    prefix
  });
}
function _endsWith(suffix, params) {
  return new $ZodCheckEndsWith({
    check: "string_format",
    format: "ends_with",
    ...normalizeParams(params),
    suffix
  });
}
function _overwrite(tx) {
  return new $ZodCheckOverwrite({
    check: "overwrite",
    tx
  });
}
function _normalize(form) {
  return _overwrite((input) => input.normalize(form));
}
function _trim() {
  return _overwrite((input) => input.trim());
}
function _toLowerCase() {
  return _overwrite((input) => input.toLowerCase());
}
function _toUpperCase() {
  return _overwrite((input) => input.toUpperCase());
}
function _slugify() {
  return _overwrite((input) => slugify(input));
}
function _array(Class, element, params) {
  return new Class({
    type: "array",
    element,
    ...normalizeParams(params)
  });
}
function _refine(Class, fn, _params) {
  const schema = new Class({
    type: "custom",
    check: "custom",
    fn,
    ...normalizeParams(_params)
  });
  return schema;
}
function _superRefine(fn, params) {
  const ch = _check((payload) => {
    payload.addIssue = (issue2) => {
      if (typeof issue2 === "string") {
        payload.issues.push(issue(issue2, payload.value, ch._zod.def));
      } else {
        const _issue = issue2;
        if (_issue.fatal)
          _issue.continue = false;
        _issue.code ?? (_issue.code = "custom");
        _issue.input ?? (_issue.input = payload.value);
        _issue.inst ?? (_issue.inst = ch);
        _issue.continue ?? (_issue.continue = !ch._zod.def.abort);
        payload.issues.push(issue(_issue));
      }
    };
    return fn(payload.value, payload);
  }, params);
  return ch;
}
function _check(fn, params) {
  const ch = new $ZodCheck({
    check: "custom",
    ...normalizeParams(params)
  });
  ch._zod.check = fn;
  return ch;
}
// ../ts-spaces/smartkhata/node_modules/zod/v4/core/to-json-schema.js
function initializeContext(params) {
  let target = params?.target ?? "draft-2020-12";
  if (target === "draft-4")
    target = "draft-04";
  if (target === "draft-7")
    target = "draft-07";
  return {
    processors: params.processors ?? {},
    metadataRegistry: params?.metadata ?? globalRegistry,
    target,
    unrepresentable: params?.unrepresentable ?? "throw",
    override: params?.override ?? (() => {}),
    io: params?.io ?? "output",
    counter: 0,
    seen: new Map,
    cycles: params?.cycles ?? "ref",
    reused: params?.reused ?? "inline",
    external: params?.external ?? undefined
  };
}
function process2(schema, ctx, _params = { path: [], schemaPath: [] }) {
  var _a;
  const def = schema._zod.def;
  const seen = ctx.seen.get(schema);
  if (seen) {
    seen.count++;
    const isCycle = _params.schemaPath.includes(schema);
    if (isCycle) {
      seen.cycle = _params.path;
    }
    return seen.schema;
  }
  const result = { schema: {}, count: 1, cycle: undefined, path: _params.path };
  ctx.seen.set(schema, result);
  const overrideSchema = schema._zod.toJSONSchema?.();
  if (overrideSchema) {
    result.schema = overrideSchema;
  } else {
    const params = {
      ..._params,
      schemaPath: [..._params.schemaPath, schema],
      path: _params.path
    };
    if (schema._zod.processJSONSchema) {
      schema._zod.processJSONSchema(ctx, result.schema, params);
    } else {
      const _json = result.schema;
      const processor = ctx.processors[def.type];
      if (!processor) {
        throw new Error(`[toJSONSchema]: Non-representable type encountered: ${def.type}`);
      }
      processor(schema, ctx, _json, params);
    }
    const parent = schema._zod.parent;
    if (parent) {
      if (!result.ref)
        result.ref = parent;
      process2(parent, ctx, params);
      ctx.seen.get(parent).isParent = true;
    }
  }
  const meta = ctx.metadataRegistry.get(schema);
  if (meta)
    Object.assign(result.schema, meta);
  if (ctx.io === "input" && isTransforming(schema)) {
    delete result.schema.examples;
    delete result.schema.default;
  }
  if (ctx.io === "input" && "_prefault" in result.schema)
    (_a = result.schema).default ?? (_a.default = result.schema._prefault);
  delete result.schema._prefault;
  const _result = ctx.seen.get(schema);
  return _result.schema;
}
function extractDefs(ctx, schema) {
  const root = ctx.seen.get(schema);
  if (!root)
    throw new Error("Unprocessed schema. This is a bug in Zod.");
  const idToSchema = new Map;
  for (const entry of ctx.seen.entries()) {
    const id = ctx.metadataRegistry.get(entry[0])?.id;
    if (id) {
      const existing = idToSchema.get(id);
      if (existing && existing !== entry[0]) {
        throw new Error(`Duplicate schema id "${id}" detected during JSON Schema conversion. Two different schemas cannot share the same id when converted together.`);
      }
      idToSchema.set(id, entry[0]);
    }
  }
  const makeURI = (entry) => {
    const defsSegment = ctx.target === "draft-2020-12" ? "$defs" : "definitions";
    if (ctx.external) {
      const externalId = ctx.external.registry.get(entry[0])?.id;
      const uriGenerator = ctx.external.uri ?? ((id) => id);
      if (externalId) {
        return { ref: uriGenerator(externalId) };
      }
      const id = entry[1].defId ?? entry[1].schema.id ?? `schema${ctx.counter++}`;
      entry[1].defId = id;
      return { defId: id, ref: `${uriGenerator("__shared")}#/${defsSegment}/${id}` };
    }
    if (entry[1] === root) {
      return { ref: "#" };
    }
    const uriPrefix = `#`;
    const defUriPrefix = `${uriPrefix}/${defsSegment}/`;
    const defId = entry[1].schema.id ?? `__schema${ctx.counter++}`;
    return { defId, ref: defUriPrefix + defId };
  };
  const extractToDef = (entry) => {
    if (entry[1].schema.$ref) {
      return;
    }
    const seen = entry[1];
    const { ref, defId } = makeURI(entry);
    seen.def = { ...seen.schema };
    if (defId)
      seen.defId = defId;
    const schema = seen.schema;
    for (const key in schema) {
      delete schema[key];
    }
    schema.$ref = ref;
  };
  if (ctx.cycles === "throw") {
    for (const entry of ctx.seen.entries()) {
      const seen = entry[1];
      if (seen.cycle) {
        throw new Error("Cycle detected: " + `#/${seen.cycle?.join("/")}/<root>` + '\n\nSet the `cycles` parameter to `"ref"` to resolve cyclical schemas with defs.');
      }
    }
  }
  for (const entry of ctx.seen.entries()) {
    const seen = entry[1];
    if (schema === entry[0]) {
      extractToDef(entry);
      continue;
    }
    if (ctx.external) {
      const ext = ctx.external.registry.get(entry[0])?.id;
      if (schema !== entry[0] && ext) {
        extractToDef(entry);
        continue;
      }
    }
    const id = ctx.metadataRegistry.get(entry[0])?.id;
    if (id) {
      extractToDef(entry);
      continue;
    }
    if (seen.cycle) {
      extractToDef(entry);
      continue;
    }
    if (seen.count > 1) {
      if (ctx.reused === "ref") {
        extractToDef(entry);
        continue;
      }
    }
  }
}
function finalize(ctx, schema) {
  const root = ctx.seen.get(schema);
  if (!root)
    throw new Error("Unprocessed schema. This is a bug in Zod.");
  const flattenRef = (zodSchema) => {
    const seen = ctx.seen.get(zodSchema);
    if (seen.ref === null)
      return;
    const schema = seen.def ?? seen.schema;
    const _cached = { ...schema };
    const ref = seen.ref;
    seen.ref = null;
    if (ref) {
      flattenRef(ref);
      const refSeen = ctx.seen.get(ref);
      const refSchema = refSeen.schema;
      if (refSchema.$ref && (ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0")) {
        schema.allOf = schema.allOf ?? [];
        schema.allOf.push(refSchema);
      } else {
        Object.assign(schema, refSchema);
      }
      Object.assign(schema, _cached);
      const isParentRef = zodSchema._zod.parent === ref;
      if (isParentRef) {
        for (const key in schema) {
          if (key === "$ref" || key === "allOf")
            continue;
          if (!(key in _cached)) {
            delete schema[key];
          }
        }
      }
      if (refSchema.$ref && refSeen.def) {
        for (const key in schema) {
          if (key === "$ref" || key === "allOf")
            continue;
          if (key in refSeen.def && JSON.stringify(schema[key]) === JSON.stringify(refSeen.def[key])) {
            delete schema[key];
          }
        }
      }
    }
    const parent = zodSchema._zod.parent;
    if (parent && parent !== ref) {
      flattenRef(parent);
      const parentSeen = ctx.seen.get(parent);
      if (parentSeen?.schema.$ref) {
        schema.$ref = parentSeen.schema.$ref;
        if (parentSeen.def) {
          for (const key in schema) {
            if (key === "$ref" || key === "allOf")
              continue;
            if (key in parentSeen.def && JSON.stringify(schema[key]) === JSON.stringify(parentSeen.def[key])) {
              delete schema[key];
            }
          }
        }
      }
    }
    ctx.override({
      zodSchema,
      jsonSchema: schema,
      path: seen.path ?? []
    });
  };
  for (const entry of [...ctx.seen.entries()].reverse()) {
    flattenRef(entry[0]);
  }
  const result = {};
  if (ctx.target === "draft-2020-12") {
    result.$schema = "https://json-schema.org/draft/2020-12/schema";
  } else if (ctx.target === "draft-07") {
    result.$schema = "http://json-schema.org/draft-07/schema#";
  } else if (ctx.target === "draft-04") {
    result.$schema = "http://json-schema.org/draft-04/schema#";
  } else if (ctx.target === "openapi-3.0") {}
  if (ctx.external?.uri) {
    const id = ctx.external.registry.get(schema)?.id;
    if (!id)
      throw new Error("Schema is missing an `id` property");
    result.$id = ctx.external.uri(id);
  }
  Object.assign(result, root.def ?? root.schema);
  const rootMetaId = ctx.metadataRegistry.get(schema)?.id;
  if (rootMetaId !== undefined && result.id === rootMetaId)
    delete result.id;
  const defs = ctx.external?.defs ?? {};
  for (const entry of ctx.seen.entries()) {
    const seen = entry[1];
    if (seen.def && seen.defId) {
      if (seen.def.id === seen.defId)
        delete seen.def.id;
      defs[seen.defId] = seen.def;
    }
  }
  if (ctx.external) {} else {
    if (Object.keys(defs).length > 0) {
      if (ctx.target === "draft-2020-12") {
        result.$defs = defs;
      } else {
        result.definitions = defs;
      }
    }
  }
  try {
    const finalized = JSON.parse(JSON.stringify(result));
    Object.defineProperty(finalized, "~standard", {
      value: {
        ...schema["~standard"],
        jsonSchema: {
          input: createStandardJSONSchemaMethod(schema, "input", ctx.processors),
          output: createStandardJSONSchemaMethod(schema, "output", ctx.processors)
        }
      },
      enumerable: false,
      writable: false
    });
    return finalized;
  } catch (_err) {
    throw new Error("Error converting schema to JSON.");
  }
}
function isTransforming(_schema, _ctx) {
  const ctx = _ctx ?? { seen: new Set };
  if (ctx.seen.has(_schema))
    return false;
  ctx.seen.add(_schema);
  const def = _schema._zod.def;
  if (def.type === "transform")
    return true;
  if (def.type === "array")
    return isTransforming(def.element, ctx);
  if (def.type === "set")
    return isTransforming(def.valueType, ctx);
  if (def.type === "lazy")
    return isTransforming(def.getter(), ctx);
  if (def.type === "promise" || def.type === "optional" || def.type === "nonoptional" || def.type === "nullable" || def.type === "readonly" || def.type === "default" || def.type === "prefault") {
    return isTransforming(def.innerType, ctx);
  }
  if (def.type === "intersection") {
    return isTransforming(def.left, ctx) || isTransforming(def.right, ctx);
  }
  if (def.type === "record" || def.type === "map") {
    return isTransforming(def.keyType, ctx) || isTransforming(def.valueType, ctx);
  }
  if (def.type === "pipe") {
    if (_schema._zod.traits.has("$ZodCodec"))
      return true;
    return isTransforming(def.in, ctx) || isTransforming(def.out, ctx);
  }
  if (def.type === "object") {
    for (const key in def.shape) {
      if (isTransforming(def.shape[key], ctx))
        return true;
    }
    return false;
  }
  if (def.type === "union") {
    for (const option of def.options) {
      if (isTransforming(option, ctx))
        return true;
    }
    return false;
  }
  if (def.type === "tuple") {
    for (const item of def.items) {
      if (isTransforming(item, ctx))
        return true;
    }
    if (def.rest && isTransforming(def.rest, ctx))
      return true;
    return false;
  }
  return false;
}
var createToJSONSchemaMethod = (schema, processors = {}) => (params) => {
  const ctx = initializeContext({ ...params, processors });
  process2(schema, ctx);
  extractDefs(ctx, schema);
  return finalize(ctx, schema);
};
var createStandardJSONSchemaMethod = (schema, io, processors = {}) => (params) => {
  const { libraryOptions, target } = params ?? {};
  const ctx = initializeContext({ ...libraryOptions ?? {}, target, io, processors });
  process2(schema, ctx);
  extractDefs(ctx, schema);
  return finalize(ctx, schema);
};
// ../ts-spaces/smartkhata/node_modules/zod/v4/core/json-schema-processors.js
var formatMap = {
  guid: "uuid",
  url: "uri",
  datetime: "date-time",
  json_string: "json-string",
  regex: ""
};
var stringProcessor = (schema, ctx, _json, _params) => {
  const json = _json;
  json.type = "string";
  const { minimum, maximum, format, patterns, contentEncoding } = schema._zod.bag;
  if (typeof minimum === "number")
    json.minLength = minimum;
  if (typeof maximum === "number")
    json.maxLength = maximum;
  if (format) {
    json.format = formatMap[format] ?? format;
    if (json.format === "")
      delete json.format;
    if (format === "time") {
      delete json.format;
    }
  }
  if (contentEncoding)
    json.contentEncoding = contentEncoding;
  if (patterns && patterns.size > 0) {
    const regexes = [...patterns];
    if (regexes.length === 1)
      json.pattern = regexes[0].source;
    else if (regexes.length > 1) {
      json.allOf = [
        ...regexes.map((regex) => ({
          ...ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0" ? { type: "string" } : {},
          pattern: regex.source
        }))
      ];
    }
  }
};
var numberProcessor = (schema, ctx, _json, _params) => {
  const json = _json;
  const { minimum, maximum, format, multipleOf, exclusiveMaximum, exclusiveMinimum } = schema._zod.bag;
  if (typeof format === "string" && format.includes("int"))
    json.type = "integer";
  else
    json.type = "number";
  const exMin = typeof exclusiveMinimum === "number" && exclusiveMinimum >= (minimum ?? Number.NEGATIVE_INFINITY);
  const exMax = typeof exclusiveMaximum === "number" && exclusiveMaximum <= (maximum ?? Number.POSITIVE_INFINITY);
  const legacy = ctx.target === "draft-04" || ctx.target === "openapi-3.0";
  if (exMin) {
    if (legacy) {
      json.minimum = exclusiveMinimum;
      json.exclusiveMinimum = true;
    } else {
      json.exclusiveMinimum = exclusiveMinimum;
    }
  } else if (typeof minimum === "number") {
    json.minimum = minimum;
  }
  if (exMax) {
    if (legacy) {
      json.maximum = exclusiveMaximum;
      json.exclusiveMaximum = true;
    } else {
      json.exclusiveMaximum = exclusiveMaximum;
    }
  } else if (typeof maximum === "number") {
    json.maximum = maximum;
  }
  if (typeof multipleOf === "number")
    json.multipleOf = multipleOf;
};
var booleanProcessor = (_schema, _ctx, json, _params) => {
  json.type = "boolean";
};
var neverProcessor = (_schema, _ctx, json, _params) => {
  json.not = {};
};
var unknownProcessor = (_schema, _ctx, _json, _params) => {};
var enumProcessor = (schema, _ctx, json, _params) => {
  const def = schema._zod.def;
  const values = getEnumValues(def.entries);
  if (values.every((v) => typeof v === "number"))
    json.type = "number";
  if (values.every((v) => typeof v === "string"))
    json.type = "string";
  json.enum = values;
};
var literalProcessor = (schema, ctx, json, _params) => {
  const def = schema._zod.def;
  const vals = [];
  for (const val of def.values) {
    if (val === undefined) {
      if (ctx.unrepresentable === "throw") {
        throw new Error("Literal `undefined` cannot be represented in JSON Schema");
      }
    } else if (typeof val === "bigint") {
      if (ctx.unrepresentable === "throw") {
        throw new Error("BigInt literals cannot be represented in JSON Schema");
      } else {
        vals.push(Number(val));
      }
    } else {
      vals.push(val);
    }
  }
  if (vals.length === 0) {} else if (vals.length === 1) {
    const val = vals[0];
    json.type = val === null ? "null" : typeof val;
    if (ctx.target === "draft-04" || ctx.target === "openapi-3.0") {
      json.enum = [val];
    } else {
      json.const = val;
    }
  } else {
    if (vals.every((v) => typeof v === "number"))
      json.type = "number";
    if (vals.every((v) => typeof v === "string"))
      json.type = "string";
    if (vals.every((v) => typeof v === "boolean"))
      json.type = "boolean";
    if (vals.every((v) => v === null))
      json.type = "null";
    json.enum = vals;
  }
};
var customProcessor = (_schema, ctx, _json, _params) => {
  if (ctx.unrepresentable === "throw") {
    throw new Error("Custom types cannot be represented in JSON Schema");
  }
};
var transformProcessor = (_schema, ctx, _json, _params) => {
  if (ctx.unrepresentable === "throw") {
    throw new Error("Transforms cannot be represented in JSON Schema");
  }
};
var arrayProcessor = (schema, ctx, _json, params) => {
  const json = _json;
  const def = schema._zod.def;
  const { minimum, maximum } = schema._zod.bag;
  if (typeof minimum === "number")
    json.minItems = minimum;
  if (typeof maximum === "number")
    json.maxItems = maximum;
  json.type = "array";
  json.items = process2(def.element, ctx, {
    ...params,
    path: [...params.path, "items"]
  });
};
var objectProcessor = (schema, ctx, _json, params) => {
  const json = _json;
  const def = schema._zod.def;
  json.type = "object";
  json.properties = {};
  const shape = def.shape;
  for (const key in shape) {
    json.properties[key] = process2(shape[key], ctx, {
      ...params,
      path: [...params.path, "properties", key]
    });
  }
  const allKeys = new Set(Object.keys(shape));
  const requiredKeys = new Set([...allKeys].filter((key) => {
    const v = def.shape[key]._zod;
    if (ctx.io === "input") {
      return v.optin === undefined;
    } else {
      return v.optout === undefined;
    }
  }));
  if (requiredKeys.size > 0) {
    json.required = Array.from(requiredKeys);
  }
  if (def.catchall?._zod.def.type === "never") {
    json.additionalProperties = false;
  } else if (!def.catchall) {
    if (ctx.io === "output")
      json.additionalProperties = false;
  } else if (def.catchall) {
    json.additionalProperties = process2(def.catchall, ctx, {
      ...params,
      path: [...params.path, "additionalProperties"]
    });
  }
};
var unionProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  const isExclusive = def.inclusive === false;
  const options = def.options.map((x, i) => process2(x, ctx, {
    ...params,
    path: [...params.path, isExclusive ? "oneOf" : "anyOf", i]
  }));
  if (isExclusive) {
    json.oneOf = options;
  } else {
    json.anyOf = options;
  }
};
var intersectionProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  const a = process2(def.left, ctx, {
    ...params,
    path: [...params.path, "allOf", 0]
  });
  const b = process2(def.right, ctx, {
    ...params,
    path: [...params.path, "allOf", 1]
  });
  const isSimpleIntersection = (val) => ("allOf" in val) && Object.keys(val).length === 1;
  const allOf = [
    ...isSimpleIntersection(a) ? a.allOf : [a],
    ...isSimpleIntersection(b) ? b.allOf : [b]
  ];
  json.allOf = allOf;
};
var recordProcessor = (schema, ctx, _json, params) => {
  const json = _json;
  const def = schema._zod.def;
  json.type = "object";
  const keyType = def.keyType;
  const keyBag = keyType._zod.bag;
  const patterns = keyBag?.patterns;
  if (def.mode === "loose" && patterns && patterns.size > 0) {
    const valueSchema = process2(def.valueType, ctx, {
      ...params,
      path: [...params.path, "patternProperties", "*"]
    });
    json.patternProperties = {};
    for (const pattern of patterns) {
      json.patternProperties[pattern.source] = valueSchema;
    }
  } else {
    if (ctx.target === "draft-07" || ctx.target === "draft-2020-12") {
      json.propertyNames = process2(def.keyType, ctx, {
        ...params,
        path: [...params.path, "propertyNames"]
      });
    }
    json.additionalProperties = process2(def.valueType, ctx, {
      ...params,
      path: [...params.path, "additionalProperties"]
    });
  }
  const keyValues = keyType._zod.values;
  if (keyValues) {
    const validKeyValues = [...keyValues].filter((v) => typeof v === "string" || typeof v === "number");
    if (validKeyValues.length > 0) {
      json.required = validKeyValues;
    }
  }
};
var nullableProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  const inner = process2(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  if (ctx.target === "openapi-3.0") {
    seen.ref = def.innerType;
    json.nullable = true;
  } else {
    json.anyOf = [inner, { type: "null" }];
  }
};
var nonoptionalProcessor = (schema, ctx, _json, params) => {
  const def = schema._zod.def;
  process2(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
};
var defaultProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  process2(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  json.default = JSON.parse(JSON.stringify(def.defaultValue));
};
var prefaultProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  process2(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  if (ctx.io === "input")
    json._prefault = JSON.parse(JSON.stringify(def.defaultValue));
};
var catchProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  process2(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  let catchValue;
  try {
    catchValue = def.catchValue(undefined);
  } catch {
    throw new Error("Dynamic catch values are not supported in JSON Schema");
  }
  json.default = catchValue;
};
var pipeProcessor = (schema, ctx, _json, params) => {
  const def = schema._zod.def;
  const inIsTransform = def.in._zod.traits.has("$ZodTransform");
  const innerType = ctx.io === "input" ? inIsTransform ? def.out : def.in : def.out;
  process2(innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = innerType;
};
var readonlyProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  process2(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  json.readOnly = true;
};
var optionalProcessor = (schema, ctx, _json, params) => {
  const def = schema._zod.def;
  process2(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
};
// ../ts-spaces/smartkhata/node_modules/zod/v4/classic/iso.js
var ZodISODateTime = /* @__PURE__ */ $constructor("ZodISODateTime", (inst, def) => {
  $ZodISODateTime.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function datetime3(params) {
  return _isoDateTime(ZodISODateTime, params);
}
var ZodISODate = /* @__PURE__ */ $constructor("ZodISODate", (inst, def) => {
  $ZodISODate.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function date2(params) {
  return _isoDate(ZodISODate, params);
}
var ZodISOTime = /* @__PURE__ */ $constructor("ZodISOTime", (inst, def) => {
  $ZodISOTime.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function time2(params) {
  return _isoTime(ZodISOTime, params);
}
var ZodISODuration = /* @__PURE__ */ $constructor("ZodISODuration", (inst, def) => {
  $ZodISODuration.init(inst, def);
  ZodStringFormat.init(inst, def);
});
function duration2(params) {
  return _isoDuration(ZodISODuration, params);
}

// ../ts-spaces/smartkhata/node_modules/zod/v4/classic/errors.js
var initializer2 = (inst, issues) => {
  $ZodError.init(inst, issues);
  inst.name = "ZodError";
  Object.defineProperties(inst, {
    format: {
      value: (mapper) => formatError(inst, mapper)
    },
    flatten: {
      value: (mapper) => flattenError(inst, mapper)
    },
    addIssue: {
      value: (issue) => {
        inst.issues.push(issue);
        inst.message = JSON.stringify(inst.issues, jsonStringifyReplacer, 2);
      }
    },
    addIssues: {
      value: (issues) => {
        inst.issues.push(...issues);
        inst.message = JSON.stringify(inst.issues, jsonStringifyReplacer, 2);
      }
    },
    isEmpty: {
      get() {
        return inst.issues.length === 0;
      }
    }
  });
};
var ZodRealError = /* @__PURE__ */ $constructor("ZodError", initializer2, {
  Parent: Error
});

// ../ts-spaces/smartkhata/node_modules/zod/v4/classic/parse.js
var parse3 = /* @__PURE__ */ _parse(ZodRealError);
var parseAsync2 = /* @__PURE__ */ _parseAsync(ZodRealError);
var safeParse2 = /* @__PURE__ */ _safeParse(ZodRealError);
var safeParseAsync2 = /* @__PURE__ */ _safeParseAsync(ZodRealError);
var encode = /* @__PURE__ */ _encode(ZodRealError);
var decode = /* @__PURE__ */ _decode(ZodRealError);
var encodeAsync = /* @__PURE__ */ _encodeAsync(ZodRealError);
var decodeAsync = /* @__PURE__ */ _decodeAsync(ZodRealError);
var safeEncode = /* @__PURE__ */ _safeEncode(ZodRealError);
var safeDecode = /* @__PURE__ */ _safeDecode(ZodRealError);
var safeEncodeAsync = /* @__PURE__ */ _safeEncodeAsync(ZodRealError);
var safeDecodeAsync = /* @__PURE__ */ _safeDecodeAsync(ZodRealError);

// ../ts-spaces/smartkhata/node_modules/zod/v4/classic/schemas.js
var _installedGroups = /* @__PURE__ */ new WeakMap;
function _installLazyMethods(inst, group, methods) {
  const proto = Object.getPrototypeOf(inst);
  let installed = _installedGroups.get(proto);
  if (!installed) {
    installed = new Set;
    _installedGroups.set(proto, installed);
  }
  if (installed.has(group))
    return;
  installed.add(group);
  for (const key in methods) {
    const fn = methods[key];
    Object.defineProperty(proto, key, {
      configurable: true,
      enumerable: false,
      get() {
        const bound = fn.bind(this);
        Object.defineProperty(this, key, {
          configurable: true,
          writable: true,
          enumerable: true,
          value: bound
        });
        return bound;
      },
      set(v) {
        Object.defineProperty(this, key, {
          configurable: true,
          writable: true,
          enumerable: true,
          value: v
        });
      }
    });
  }
}
var ZodType = /* @__PURE__ */ $constructor("ZodType", (inst, def) => {
  $ZodType.init(inst, def);
  Object.assign(inst["~standard"], {
    jsonSchema: {
      input: createStandardJSONSchemaMethod(inst, "input"),
      output: createStandardJSONSchemaMethod(inst, "output")
    }
  });
  inst.toJSONSchema = createToJSONSchemaMethod(inst, {});
  inst.def = def;
  inst.type = def.type;
  Object.defineProperty(inst, "_def", { value: def });
  inst.parse = (data, params) => parse3(inst, data, params, { callee: inst.parse });
  inst.safeParse = (data, params) => safeParse2(inst, data, params);
  inst.parseAsync = async (data, params) => parseAsync2(inst, data, params, { callee: inst.parseAsync });
  inst.safeParseAsync = async (data, params) => safeParseAsync2(inst, data, params);
  inst.spa = inst.safeParseAsync;
  inst.encode = (data, params) => encode(inst, data, params);
  inst.decode = (data, params) => decode(inst, data, params);
  inst.encodeAsync = async (data, params) => encodeAsync(inst, data, params);
  inst.decodeAsync = async (data, params) => decodeAsync(inst, data, params);
  inst.safeEncode = (data, params) => safeEncode(inst, data, params);
  inst.safeDecode = (data, params) => safeDecode(inst, data, params);
  inst.safeEncodeAsync = async (data, params) => safeEncodeAsync(inst, data, params);
  inst.safeDecodeAsync = async (data, params) => safeDecodeAsync(inst, data, params);
  _installLazyMethods(inst, "ZodType", {
    check(...chks) {
      const def = this.def;
      return this.clone(mergeDefs(def, {
        checks: [
          ...def.checks ?? [],
          ...chks.map((ch) => typeof ch === "function" ? { _zod: { check: ch, def: { check: "custom" }, onattach: [] } } : ch)
        ]
      }), { parent: true });
    },
    with(...chks) {
      return this.check(...chks);
    },
    clone(def, params) {
      return clone(this, def, params);
    },
    brand() {
      return this;
    },
    register(reg, meta) {
      reg.add(this, meta);
      return this;
    },
    refine(check, params) {
      return this.check(refine(check, params));
    },
    superRefine(refinement, params) {
      return this.check(superRefine(refinement, params));
    },
    overwrite(fn) {
      return this.check(_overwrite(fn));
    },
    optional() {
      return optional(this);
    },
    exactOptional() {
      return exactOptional(this);
    },
    nullable() {
      return nullable(this);
    },
    nullish() {
      return optional(nullable(this));
    },
    nonoptional(params) {
      return nonoptional(this, params);
    },
    array() {
      return array(this);
    },
    or(arg) {
      return union([this, arg]);
    },
    and(arg) {
      return intersection(this, arg);
    },
    transform(tx) {
      return pipe(this, transform(tx));
    },
    default(d) {
      return _default(this, d);
    },
    prefault(d) {
      return prefault(this, d);
    },
    catch(params) {
      return _catch(this, params);
    },
    pipe(target) {
      return pipe(this, target);
    },
    readonly() {
      return readonly(this);
    },
    describe(description) {
      const cl = this.clone();
      globalRegistry.add(cl, { description });
      return cl;
    },
    meta(...args) {
      if (args.length === 0)
        return globalRegistry.get(this);
      const cl = this.clone();
      globalRegistry.add(cl, args[0]);
      return cl;
    },
    isOptional() {
      return this.safeParse(undefined).success;
    },
    isNullable() {
      return this.safeParse(null).success;
    },
    apply(fn) {
      return fn(this);
    }
  });
  Object.defineProperty(inst, "description", {
    get() {
      return globalRegistry.get(inst)?.description;
    },
    configurable: true
  });
  return inst;
});
var _ZodString = /* @__PURE__ */ $constructor("_ZodString", (inst, def) => {
  $ZodString.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => stringProcessor(inst, ctx, json, params);
  const bag = inst._zod.bag;
  inst.format = bag.format ?? null;
  inst.minLength = bag.minimum ?? null;
  inst.maxLength = bag.maximum ?? null;
  _installLazyMethods(inst, "_ZodString", {
    regex(...args) {
      return this.check(_regex(...args));
    },
    includes(...args) {
      return this.check(_includes(...args));
    },
    startsWith(...args) {
      return this.check(_startsWith(...args));
    },
    endsWith(...args) {
      return this.check(_endsWith(...args));
    },
    min(...args) {
      return this.check(_minLength(...args));
    },
    max(...args) {
      return this.check(_maxLength(...args));
    },
    length(...args) {
      return this.check(_length(...args));
    },
    nonempty(...args) {
      return this.check(_minLength(1, ...args));
    },
    lowercase(params) {
      return this.check(_lowercase(params));
    },
    uppercase(params) {
      return this.check(_uppercase(params));
    },
    trim() {
      return this.check(_trim());
    },
    normalize(...args) {
      return this.check(_normalize(...args));
    },
    toLowerCase() {
      return this.check(_toLowerCase());
    },
    toUpperCase() {
      return this.check(_toUpperCase());
    },
    slugify() {
      return this.check(_slugify());
    }
  });
});
var ZodString = /* @__PURE__ */ $constructor("ZodString", (inst, def) => {
  $ZodString.init(inst, def);
  _ZodString.init(inst, def);
  inst.email = (params) => inst.check(_email(ZodEmail, params));
  inst.url = (params) => inst.check(_url(ZodURL, params));
  inst.jwt = (params) => inst.check(_jwt(ZodJWT, params));
  inst.emoji = (params) => inst.check(_emoji2(ZodEmoji, params));
  inst.guid = (params) => inst.check(_guid(ZodGUID, params));
  inst.uuid = (params) => inst.check(_uuid(ZodUUID, params));
  inst.uuidv4 = (params) => inst.check(_uuidv4(ZodUUID, params));
  inst.uuidv6 = (params) => inst.check(_uuidv6(ZodUUID, params));
  inst.uuidv7 = (params) => inst.check(_uuidv7(ZodUUID, params));
  inst.nanoid = (params) => inst.check(_nanoid(ZodNanoID, params));
  inst.guid = (params) => inst.check(_guid(ZodGUID, params));
  inst.cuid = (params) => inst.check(_cuid(ZodCUID, params));
  inst.cuid2 = (params) => inst.check(_cuid2(ZodCUID2, params));
  inst.ulid = (params) => inst.check(_ulid(ZodULID, params));
  inst.base64 = (params) => inst.check(_base64(ZodBase64, params));
  inst.base64url = (params) => inst.check(_base64url(ZodBase64URL, params));
  inst.xid = (params) => inst.check(_xid(ZodXID, params));
  inst.ksuid = (params) => inst.check(_ksuid(ZodKSUID, params));
  inst.ipv4 = (params) => inst.check(_ipv4(ZodIPv4, params));
  inst.ipv6 = (params) => inst.check(_ipv6(ZodIPv6, params));
  inst.cidrv4 = (params) => inst.check(_cidrv4(ZodCIDRv4, params));
  inst.cidrv6 = (params) => inst.check(_cidrv6(ZodCIDRv6, params));
  inst.e164 = (params) => inst.check(_e164(ZodE164, params));
  inst.datetime = (params) => inst.check(datetime3(params));
  inst.date = (params) => inst.check(date2(params));
  inst.time = (params) => inst.check(time2(params));
  inst.duration = (params) => inst.check(duration2(params));
});
function string2(params) {
  return _string(ZodString, params);
}
var ZodStringFormat = /* @__PURE__ */ $constructor("ZodStringFormat", (inst, def) => {
  $ZodStringFormat.init(inst, def);
  _ZodString.init(inst, def);
});
var ZodEmail = /* @__PURE__ */ $constructor("ZodEmail", (inst, def) => {
  $ZodEmail.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodGUID = /* @__PURE__ */ $constructor("ZodGUID", (inst, def) => {
  $ZodGUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodUUID = /* @__PURE__ */ $constructor("ZodUUID", (inst, def) => {
  $ZodUUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodURL = /* @__PURE__ */ $constructor("ZodURL", (inst, def) => {
  $ZodURL.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodEmoji = /* @__PURE__ */ $constructor("ZodEmoji", (inst, def) => {
  $ZodEmoji.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodNanoID = /* @__PURE__ */ $constructor("ZodNanoID", (inst, def) => {
  $ZodNanoID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodCUID = /* @__PURE__ */ $constructor("ZodCUID", (inst, def) => {
  $ZodCUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodCUID2 = /* @__PURE__ */ $constructor("ZodCUID2", (inst, def) => {
  $ZodCUID2.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodULID = /* @__PURE__ */ $constructor("ZodULID", (inst, def) => {
  $ZodULID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodXID = /* @__PURE__ */ $constructor("ZodXID", (inst, def) => {
  $ZodXID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodKSUID = /* @__PURE__ */ $constructor("ZodKSUID", (inst, def) => {
  $ZodKSUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodIPv4 = /* @__PURE__ */ $constructor("ZodIPv4", (inst, def) => {
  $ZodIPv4.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodIPv6 = /* @__PURE__ */ $constructor("ZodIPv6", (inst, def) => {
  $ZodIPv6.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodCIDRv4 = /* @__PURE__ */ $constructor("ZodCIDRv4", (inst, def) => {
  $ZodCIDRv4.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodCIDRv6 = /* @__PURE__ */ $constructor("ZodCIDRv6", (inst, def) => {
  $ZodCIDRv6.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodBase64 = /* @__PURE__ */ $constructor("ZodBase64", (inst, def) => {
  $ZodBase64.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodBase64URL = /* @__PURE__ */ $constructor("ZodBase64URL", (inst, def) => {
  $ZodBase64URL.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodE164 = /* @__PURE__ */ $constructor("ZodE164", (inst, def) => {
  $ZodE164.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodJWT = /* @__PURE__ */ $constructor("ZodJWT", (inst, def) => {
  $ZodJWT.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodNumber = /* @__PURE__ */ $constructor("ZodNumber", (inst, def) => {
  $ZodNumber.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => numberProcessor(inst, ctx, json, params);
  _installLazyMethods(inst, "ZodNumber", {
    gt(value, params) {
      return this.check(_gt(value, params));
    },
    gte(value, params) {
      return this.check(_gte(value, params));
    },
    min(value, params) {
      return this.check(_gte(value, params));
    },
    lt(value, params) {
      return this.check(_lt(value, params));
    },
    lte(value, params) {
      return this.check(_lte(value, params));
    },
    max(value, params) {
      return this.check(_lte(value, params));
    },
    int(params) {
      return this.check(int2(params));
    },
    safe(params) {
      return this.check(int2(params));
    },
    positive(params) {
      return this.check(_gt(0, params));
    },
    nonnegative(params) {
      return this.check(_gte(0, params));
    },
    negative(params) {
      return this.check(_lt(0, params));
    },
    nonpositive(params) {
      return this.check(_lte(0, params));
    },
    multipleOf(value, params) {
      return this.check(_multipleOf(value, params));
    },
    step(value, params) {
      return this.check(_multipleOf(value, params));
    },
    finite() {
      return this;
    }
  });
  const bag = inst._zod.bag;
  inst.minValue = Math.max(bag.minimum ?? Number.NEGATIVE_INFINITY, bag.exclusiveMinimum ?? Number.NEGATIVE_INFINITY) ?? null;
  inst.maxValue = Math.min(bag.maximum ?? Number.POSITIVE_INFINITY, bag.exclusiveMaximum ?? Number.POSITIVE_INFINITY) ?? null;
  inst.isInt = (bag.format ?? "").includes("int") || Number.isSafeInteger(bag.multipleOf ?? 0.5);
  inst.isFinite = true;
  inst.format = bag.format ?? null;
});
function number2(params) {
  return _number(ZodNumber, params);
}
var ZodNumberFormat = /* @__PURE__ */ $constructor("ZodNumberFormat", (inst, def) => {
  $ZodNumberFormat.init(inst, def);
  ZodNumber.init(inst, def);
});
function int2(params) {
  return _int(ZodNumberFormat, params);
}
var ZodBoolean = /* @__PURE__ */ $constructor("ZodBoolean", (inst, def) => {
  $ZodBoolean.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => booleanProcessor(inst, ctx, json, params);
});
function boolean2(params) {
  return _boolean(ZodBoolean, params);
}
var ZodUnknown = /* @__PURE__ */ $constructor("ZodUnknown", (inst, def) => {
  $ZodUnknown.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => unknownProcessor(inst, ctx, json, params);
});
function unknown() {
  return _unknown(ZodUnknown);
}
var ZodNever = /* @__PURE__ */ $constructor("ZodNever", (inst, def) => {
  $ZodNever.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => neverProcessor(inst, ctx, json, params);
});
function never(params) {
  return _never(ZodNever, params);
}
var ZodArray = /* @__PURE__ */ $constructor("ZodArray", (inst, def) => {
  $ZodArray.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => arrayProcessor(inst, ctx, json, params);
  inst.element = def.element;
  _installLazyMethods(inst, "ZodArray", {
    min(n, params) {
      return this.check(_minLength(n, params));
    },
    nonempty(params) {
      return this.check(_minLength(1, params));
    },
    max(n, params) {
      return this.check(_maxLength(n, params));
    },
    length(n, params) {
      return this.check(_length(n, params));
    },
    unwrap() {
      return this.element;
    }
  });
});
function array(element, params) {
  return _array(ZodArray, element, params);
}
var ZodObject = /* @__PURE__ */ $constructor("ZodObject", (inst, def) => {
  $ZodObjectJIT.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => objectProcessor(inst, ctx, json, params);
  defineLazy(inst, "shape", () => {
    return def.shape;
  });
  _installLazyMethods(inst, "ZodObject", {
    keyof() {
      return _enum(Object.keys(this._zod.def.shape));
    },
    catchall(catchall) {
      return this.clone({ ...this._zod.def, catchall });
    },
    passthrough() {
      return this.clone({ ...this._zod.def, catchall: unknown() });
    },
    loose() {
      return this.clone({ ...this._zod.def, catchall: unknown() });
    },
    strict() {
      return this.clone({ ...this._zod.def, catchall: never() });
    },
    strip() {
      return this.clone({ ...this._zod.def, catchall: undefined });
    },
    extend(incoming) {
      return extend(this, incoming);
    },
    safeExtend(incoming) {
      return safeExtend(this, incoming);
    },
    merge(other) {
      return merge(this, other);
    },
    pick(mask) {
      return pick(this, mask);
    },
    omit(mask) {
      return omit(this, mask);
    },
    partial(...args) {
      return partial(ZodOptional, this, args[0]);
    },
    required(...args) {
      return required(ZodNonOptional, this, args[0]);
    }
  });
});
function object(shape, params) {
  const def = {
    type: "object",
    shape: shape ?? {},
    ...normalizeParams(params)
  };
  return new ZodObject(def);
}
var ZodUnion = /* @__PURE__ */ $constructor("ZodUnion", (inst, def) => {
  $ZodUnion.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => unionProcessor(inst, ctx, json, params);
  inst.options = def.options;
});
function union(options, params) {
  return new ZodUnion({
    type: "union",
    options,
    ...normalizeParams(params)
  });
}
var ZodIntersection = /* @__PURE__ */ $constructor("ZodIntersection", (inst, def) => {
  $ZodIntersection.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => intersectionProcessor(inst, ctx, json, params);
});
function intersection(left, right) {
  return new ZodIntersection({
    type: "intersection",
    left,
    right
  });
}
var ZodRecord = /* @__PURE__ */ $constructor("ZodRecord", (inst, def) => {
  $ZodRecord.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => recordProcessor(inst, ctx, json, params);
  inst.keyType = def.keyType;
  inst.valueType = def.valueType;
});
function record(keyType, valueType, params) {
  if (!valueType || !valueType._zod) {
    return new ZodRecord({
      type: "record",
      keyType: string2(),
      valueType: keyType,
      ...normalizeParams(valueType)
    });
  }
  return new ZodRecord({
    type: "record",
    keyType,
    valueType,
    ...normalizeParams(params)
  });
}
var ZodEnum = /* @__PURE__ */ $constructor("ZodEnum", (inst, def) => {
  $ZodEnum.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => enumProcessor(inst, ctx, json, params);
  inst.enum = def.entries;
  inst.options = Object.values(def.entries);
  const keys = new Set(Object.keys(def.entries));
  inst.extract = (values, params) => {
    const newEntries = {};
    for (const value of values) {
      if (keys.has(value)) {
        newEntries[value] = def.entries[value];
      } else
        throw new Error(`Key ${value} not found in enum`);
    }
    return new ZodEnum({
      ...def,
      checks: [],
      ...normalizeParams(params),
      entries: newEntries
    });
  };
  inst.exclude = (values, params) => {
    const newEntries = { ...def.entries };
    for (const value of values) {
      if (keys.has(value)) {
        delete newEntries[value];
      } else
        throw new Error(`Key ${value} not found in enum`);
    }
    return new ZodEnum({
      ...def,
      checks: [],
      ...normalizeParams(params),
      entries: newEntries
    });
  };
});
function _enum(values, params) {
  const entries = Array.isArray(values) ? Object.fromEntries(values.map((v) => [v, v])) : values;
  return new ZodEnum({
    type: "enum",
    entries,
    ...normalizeParams(params)
  });
}
var ZodLiteral = /* @__PURE__ */ $constructor("ZodLiteral", (inst, def) => {
  $ZodLiteral.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => literalProcessor(inst, ctx, json, params);
  inst.values = new Set(def.values);
  Object.defineProperty(inst, "value", {
    get() {
      if (def.values.length > 1) {
        throw new Error("This schema contains multiple valid literal values. Use `.values` instead.");
      }
      return def.values[0];
    }
  });
});
function literal(value, params) {
  return new ZodLiteral({
    type: "literal",
    values: Array.isArray(value) ? value : [value],
    ...normalizeParams(params)
  });
}
var ZodTransform = /* @__PURE__ */ $constructor("ZodTransform", (inst, def) => {
  $ZodTransform.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => transformProcessor(inst, ctx, json, params);
  inst._zod.parse = (payload, _ctx) => {
    if (_ctx.direction === "backward") {
      throw new $ZodEncodeError(inst.constructor.name);
    }
    payload.addIssue = (issue2) => {
      if (typeof issue2 === "string") {
        payload.issues.push(issue(issue2, payload.value, def));
      } else {
        const _issue = issue2;
        if (_issue.fatal)
          _issue.continue = false;
        _issue.code ?? (_issue.code = "custom");
        _issue.input ?? (_issue.input = payload.value);
        _issue.inst ?? (_issue.inst = inst);
        payload.issues.push(issue(_issue));
      }
    };
    const output = def.transform(payload.value, payload);
    if (output instanceof Promise) {
      return output.then((output) => {
        payload.value = output;
        payload.fallback = true;
        return payload;
      });
    }
    payload.value = output;
    payload.fallback = true;
    return payload;
  };
});
function transform(fn) {
  return new ZodTransform({
    type: "transform",
    transform: fn
  });
}
var ZodOptional = /* @__PURE__ */ $constructor("ZodOptional", (inst, def) => {
  $ZodOptional.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function optional(innerType) {
  return new ZodOptional({
    type: "optional",
    innerType
  });
}
var ZodExactOptional = /* @__PURE__ */ $constructor("ZodExactOptional", (inst, def) => {
  $ZodExactOptional.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function exactOptional(innerType) {
  return new ZodExactOptional({
    type: "optional",
    innerType
  });
}
var ZodNullable = /* @__PURE__ */ $constructor("ZodNullable", (inst, def) => {
  $ZodNullable.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => nullableProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function nullable(innerType) {
  return new ZodNullable({
    type: "nullable",
    innerType
  });
}
var ZodDefault = /* @__PURE__ */ $constructor("ZodDefault", (inst, def) => {
  $ZodDefault.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => defaultProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
  inst.removeDefault = inst.unwrap;
});
function _default(innerType, defaultValue) {
  return new ZodDefault({
    type: "default",
    innerType,
    get defaultValue() {
      return typeof defaultValue === "function" ? defaultValue() : shallowClone(defaultValue);
    }
  });
}
var ZodPrefault = /* @__PURE__ */ $constructor("ZodPrefault", (inst, def) => {
  $ZodPrefault.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => prefaultProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function prefault(innerType, defaultValue) {
  return new ZodPrefault({
    type: "prefault",
    innerType,
    get defaultValue() {
      return typeof defaultValue === "function" ? defaultValue() : shallowClone(defaultValue);
    }
  });
}
var ZodNonOptional = /* @__PURE__ */ $constructor("ZodNonOptional", (inst, def) => {
  $ZodNonOptional.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => nonoptionalProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function nonoptional(innerType, params) {
  return new ZodNonOptional({
    type: "nonoptional",
    innerType,
    ...normalizeParams(params)
  });
}
var ZodCatch = /* @__PURE__ */ $constructor("ZodCatch", (inst, def) => {
  $ZodCatch.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => catchProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
  inst.removeCatch = inst.unwrap;
});
function _catch(innerType, catchValue) {
  return new ZodCatch({
    type: "catch",
    innerType,
    catchValue: typeof catchValue === "function" ? catchValue : () => catchValue
  });
}
var ZodPipe = /* @__PURE__ */ $constructor("ZodPipe", (inst, def) => {
  $ZodPipe.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => pipeProcessor(inst, ctx, json, params);
  inst.in = def.in;
  inst.out = def.out;
});
function pipe(in_, out) {
  return new ZodPipe({
    type: "pipe",
    in: in_,
    out
  });
}
var ZodReadonly = /* @__PURE__ */ $constructor("ZodReadonly", (inst, def) => {
  $ZodReadonly.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => readonlyProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function readonly(innerType) {
  return new ZodReadonly({
    type: "readonly",
    innerType
  });
}
var ZodCustom = /* @__PURE__ */ $constructor("ZodCustom", (inst, def) => {
  $ZodCustom.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => customProcessor(inst, ctx, json, params);
});
function refine(fn, _params = {}) {
  return _refine(ZodCustom, fn, _params);
}
function superRefine(fn, params) {
  return _superRefine(fn, params);
}
// src/server/shim.ts
function defineAction(config) {
  return config;
}

// src/server/schema.ts
var TABLE_SPECS = {
  accounts: ["accounts", [
    ["id", "id", "id"],
    ["name", "name", "varchar:255"],
    ["email", "email", "varchar:255"],
    ["phone", "phone", "varchar:50"],
    ["passwordHash", "password_hash", "varchar:255"],
    ["salt", "salt", "varchar:255"],
    ["shopName", "shop_name", "varchar:255"],
    ["businessType", "business_type", "varchar:50"],
    ["businessDetail", "business_detail", "varchar:500", ""],
    ["purpose", "purpose", "varchar:500", ""],
    ["city", "city", "varchar:255", ""],
    ["businessAddress", "business_address", "varchar:500", ""],
    ["country", "country", "varchar:10", "PK"],
    ["language", "language", "varchar:20", "en"],
    ["currency", "currency", "varchar:10", "PKR"],
    ["taxRate", "tax_rate", "real", 0],
    ["taxNumber", "tax_number", "varchar:100", ""],
    ["bankName", "bank_name", "varchar:255", ""],
    ["iban", "iban", "varchar:100", ""],
    ["accountTitle", "account_title", "varchar:255", ""],
    ["showHijri", "show_hijri", "int", 0],
    ["geminiKey", "gemini_key", "varchar:500", ""],
    ["isOwner", "is_owner", "int", 0],
    ["easypaisa", "easypaisa", "varchar:100", ""],
    ["jazzcash", "jazzcash", "varchar:100", ""],
    ["bankDetails", "bank_details", "varchar:1000", ""],
    ["appearance", "appearance", "varchar:20", "system"],
    ["cardTheme", "card_theme", "varchar:50", "emerald-gold"],
    ["bigFont", "big_font", "int", 0],
    ["appPinHash", "app_pin_hash", "varchar:255", ""],
    ["appPinSalt", "app_pin_salt", "varchar:255", ""],
    ["isDemo", "is_demo", "int", 0],
    ["isTest", "is_test", "int", 0],
    ["guideSeen", "guide_seen", "int", 0],
    ["googleSub", "google_sub", "varchar:255", ""],
    ["profileComplete", "profile_complete", "int", 1],
    ["createdAt", "created_at", "ts"]
  ]],
  sessions: ["sessions", [
    ["id", "id", "id"],
    ["accountId", "account_id", "int"],
    ["token", "token", "varchar:255"],
    ["createdAt", "created_at", "ts"]
  ]],
  parties: ["parties", [
    ["id", "id", "id"],
    ["accountId", "account_id", "int"],
    ["shopId", "shop_id", "int", 0],
    ["shareCode", "share_code", "varchar:100", ""],
    ["name", "name", "varchar:255"],
    ["phone", "phone", "varchar:50", ""],
    ["kind", "kind", "varchar:20"],
    ["address", "address", "varchar:500", ""],
    ["note", "note", "varchar:1000", ""],
    ["photoBlobKey", "photo_blob_key", "varchar:500", ""],
    ["deletedAt", "deleted_at", "tsNull"],
    ["createdAt", "created_at", "ts"]
  ]],
  khataEntries: ["khata_entries", [
    ["id", "id", "id"],
    ["accountId", "account_id", "int"],
    ["partyId", "party_id", "int"],
    ["direction", "direction", "varchar:20"],
    ["amount", "amount", "real"],
    ["detail", "detail", "varchar:1000", ""],
    ["dueDate", "due_date", "varchar:20", ""],
    ["date", "date", "varchar:20"],
    ["deletedAt", "deleted_at", "tsNull"],
    ["createdAt", "created_at", "ts"]
  ]],
  invoices: ["invoices", [
    ["id", "id", "id"],
    ["accountId", "account_id", "int"],
    ["shopId", "shop_id", "int", 0],
    ["number", "number", "int"],
    ["partyId", "party_id", "int", 0],
    ["customerName", "customer_name", "varchar:255"],
    ["customerPhone", "customer_phone", "varchar:50", ""],
    ["date", "date", "varchar:20"],
    ["theme", "theme", "varchar:50"],
    ["itemsJson", "items_json", "text"],
    ["subtotal", "subtotal", "real"],
    ["discount", "discount", "real", 0],
    ["taxPercent", "tax_percent", "real", 0],
    ["total", "total", "real"],
    ["paid", "paid", "real", 0],
    ["note", "note", "varchar:1000", ""],
    ["deletedAt", "deleted_at", "tsNull"],
    ["createdAt", "created_at", "ts"]
  ]],
  shops: ["shops", [
    ["id", "id", "id"],
    ["accountId", "account_id", "int"],
    ["name", "name", "varchar:255"],
    ["city", "city", "varchar:255", ""],
    ["createdAt", "created_at", "ts"]
  ]],
  stockItems: ["stock_items", [
    ["id", "id", "id"],
    ["accountId", "account_id", "int"],
    ["shopId", "shop_id", "int", 0],
    ["name", "name", "varchar:255"],
    ["qty", "qty", "real", 0],
    ["unit", "unit", "varchar:100", "qty"],
    ["costPrice", "cost_price", "real", 0],
    ["salePrice", "sale_price", "real", 0],
    ["lowStockAt", "low_stock_at", "real", 5],
    ["barcode", "barcode", "varchar:255", ""],
    ["isFavorite", "is_favorite", "int", 0],
    ["createdAt", "created_at", "ts"]
  ]],
  cashEntries: ["cash_entries", [
    ["id", "id", "id"],
    ["accountId", "account_id", "int"],
    ["shopId", "shop_id", "int", 0],
    ["direction", "direction", "varchar:20"],
    ["amount", "amount", "real"],
    ["detail", "detail", "varchar:1000", ""],
    ["date", "date", "varchar:20"],
    ["createdAt", "created_at", "ts"]
  ]],
  staffMembers: ["staff_members", [
    ["id", "id", "id"],
    ["accountId", "account_id", "int"],
    ["shopId", "shop_id", "int", 0],
    ["name", "name", "varchar:255"],
    ["phone", "phone", "varchar:50", ""],
    ["role", "role", "varchar:255", ""],
    ["salary", "salary", "real", 0],
    ["createdAt", "created_at", "ts"]
  ]],
  staffRecords: ["staff_records", [
    ["id", "id", "id"],
    ["accountId", "account_id", "int"],
    ["staffId", "staff_id", "int"],
    ["type", "type", "varchar:50"],
    ["status", "status", "varchar:100", ""],
    ["amount", "amount", "real", 0],
    ["note", "note", "varchar:1000", ""],
    ["date", "date", "varchar:20"],
    ["createdAt", "created_at", "ts"]
  ]],
  quotations: ["quotations", [
    ["id", "id", "id"],
    ["accountId", "account_id", "int"],
    ["shopId", "shop_id", "int", 0],
    ["number", "number", "int"],
    ["customerName", "customer_name", "varchar:255"],
    ["customerPhone", "customer_phone", "varchar:50", ""],
    ["date", "date", "varchar:20"],
    ["theme", "theme", "varchar:50", "green"],
    ["itemsJson", "items_json", "text"],
    ["subtotal", "subtotal", "real"],
    ["discount", "discount", "real", 0],
    ["taxPercent", "tax_percent", "real", 0],
    ["total", "total", "real"],
    ["note", "note", "varchar:1000", ""],
    ["convertedInvoiceId", "converted_invoice_id", "int", 0],
    ["createdAt", "created_at", "ts"]
  ]],
  paymentRequests: ["payment_requests", [
    ["id", "id", "id"],
    ["accountId", "account_id", "int"],
    ["shopId", "shop_id", "int", 0],
    ["partyId", "party_id", "int", 0],
    ["customerName", "customer_name", "varchar:255"],
    ["customerPhone", "customer_phone", "varchar:50", ""],
    ["amount", "amount", "real"],
    ["method", "method", "varchar:100", "Easypaisa"],
    ["note", "note", "varchar:1000", ""],
    ["status", "status", "varchar:50", "pending"],
    ["date", "date", "varchar:20"],
    ["createdAt", "created_at", "ts"]
  ]],
  staffAccess: ["staff_access", [
    ["id", "id", "id"],
    ["accountId", "account_id", "int"],
    ["name", "name", "varchar:255"],
    ["pinHash", "pin_hash", "varchar:255"],
    ["salt", "salt", "varchar:255"],
    ["permissionsJson", "permissions_json", "varchar:2000", "{}"],
    ["createdAt", "created_at", "ts"]
  ]],
  customUnits: ["custom_units", [
    ["id", "id", "id"],
    ["accountId", "account_id", "int"],
    ["name", "name", "varchar:255"],
    ["code", "code", "varchar:100"],
    ["createdAt", "created_at", "ts"]
  ]],
  appSettings: ["app_settings", [
    ["id", "id", "id"],
    ["settingKey", "setting_key", "varchar:255"],
    ["settingValue", "setting_value", "varchar:2000", ""]
  ]],
  aiUsage: ["ai_usage", [
    ["id", "id", "id"],
    ["accountId", "account_id", "int"],
    ["day", "day", "varchar:20"],
    ["count", "count", "int", 0]
  ]],
  financeApplications: ["finance_applications", [
    ["id", "id", "id"],
    ["accountId", "account_id", "int"],
    ["kind", "kind", "varchar:50"],
    ["businessName", "business_name", "varchar:255", ""],
    ["amount", "amount", "real", 0],
    ["purpose", "purpose", "varchar:1000", ""],
    ["billType", "bill_type", "varchar:255", ""],
    ["status", "status", "varchar:50", "applied"],
    ["createdAt", "created_at", "ts"]
  ]]
};
function sqliteColumn([, name, kind, def]) {
  let col;
  if (kind === "id")
    return integer(name).primaryKey({ autoIncrement: true });
  if (kind === "int")
    col = integer(name);
  else if (kind === "real")
    col = real(name);
  else if (kind === "ts")
    return integer(name, { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date);
  else if (kind === "tsNull")
    return integer(name, { mode: "timestamp_ms" });
  else
    col = text(name);
  col = col.notNull();
  if (def !== undefined)
    col = col.default(def);
  return col;
}
function mysqlColumn([, name, kind, def]) {
  let col;
  if (kind === "id")
    return int(name).primaryKey().autoincrement();
  if (kind === "int")
    col = int(name);
  else if (kind === "real")
    col = double(name);
  else if (kind === "ts")
    return datetime(name, { fsp: 3 }).notNull().$defaultFn(() => new Date);
  else if (kind === "tsNull")
    return datetime(name, { fsp: 3 });
  else if (kind === "text")
    col = text2(name);
  else
    col = varchar(name, { length: Number(kind.split(":")[1] || 255) });
  col = col.notNull();
  if (def !== undefined)
    col = col.default(def);
  return col;
}
function buildTables(tableFn, columnFn) {
  const out = {};
  for (const [key, [tableName, columns]] of Object.entries(TABLE_SPECS)) {
    const cols = {};
    for (const spec of columns)
      cols[spec[0]] = columnFn(spec);
    out[key] = tableFn(tableName, cols);
  }
  return out;
}
var useMysql = Boolean(process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER);
var tables = useMysql ? buildTables(mysqlTable, mysqlColumn) : buildTables(sqliteTable, sqliteColumn);
var accounts = tables.accounts;
var sessions = tables.sessions;
var parties = tables.parties;
var khataEntries = tables.khataEntries;
var invoices = tables.invoices;
var shops = tables.shops;
var stockItems = tables.stockItems;
var cashEntries = tables.cashEntries;
var staffMembers = tables.staffMembers;
var staffRecords = tables.staffRecords;
var quotations = tables.quotations;
var paymentRequests = tables.paymentRequests;
var staffAccess = tables.staffAccess;
var customUnits = tables.customUnits;
var appSettings = tables.appSettings;
var aiUsage = tables.aiUsage;
var financeApplications = tables.financeApplications;

// src/server/actions.ts
var businessType = _enum([
  "shopkeeper",
  "wholesaler",
  "trader",
  "manufacturer",
  "other"
]);
var theme = _enum(["classic", "green", "royal", "minimal", "sunset", "teal", "rose", "gold"]);
var BUILTIN_UNITS = [
  { value: "qty", name: "Quantity", code: "qty" },
  { value: "piece", name: "Pieces", code: "pcs" },
  { value: "bag", name: "Bags", code: "bags" },
  { value: "bundle", name: "Bundle", code: "bdl" },
  { value: "kg", name: "Kilogram", code: "kg" },
  { value: "gram", name: "Gram", code: "gm" },
  { value: "milligram", name: "Milligram", code: "mg" },
  { value: "liter", name: "Litre", code: "ltr" },
  { value: "ml", name: "Milliliter", code: "ml" },
  { value: "meter", name: "Meter", code: "m" },
  { value: "tola", name: "Tola", code: "tola" },
  { value: "feet", name: "Foot", code: "ft" },
  { value: "sqft", name: "Sq. Feet", code: "sqft" },
  { value: "box", name: "Box", code: "box" },
  { value: "packet", name: "Packet", code: "pkt" },
  { value: "carton", name: "Carton", code: "ctn" },
  { value: "dozen", name: "Dozen", code: "dzn" },
  { value: "rim", name: "Rim", code: "rim" },
  { value: "bottles", name: "Bottles", code: "btl" },
  { value: "pound", name: "Pound", code: "lbs" },
  { value: "roll", name: "Roll", code: "roll" },
  { value: "gallon", name: "Gallon", code: "gln" },
  { value: "quarter", name: "Quarter", code: "qtr" },
  { value: "can", name: "Can", code: "can" },
  { value: "than", name: "Than", code: "than" },
  { value: "mann", name: "Mann", code: "mann" },
  { value: "ton", name: "Ton", code: "ton" },
  { value: "crate", name: "Crate", code: "crt" },
  { value: "yards", name: "Yards", code: "yd" },
  { value: "hours", name: "Hours", code: "hrs" },
  { value: "quintal", name: "Quintal", code: "qtl" }
];
var unit = string2().trim().min(1).max(60);
var customUnitValue = (name, code) => `${name} (${code})`;
async function assertValidUnits(ctx, accountId, units) {
  const allowed = new Set(BUILTIN_UNITS.map((u) => u.value));
  if (units.some((u) => !allowed.has(u))) {
    const db = ctx.db();
    const rows = await db.select().from(customUnits).where(eq(customUnits.accountId, accountId));
    for (const r of rows)
      allowed.add(customUnitValue(r.name, r.code));
  }
  for (const u of units) {
    if (!allowed.has(u))
      throw new Error("Unknown unit. Please pick a unit from the list.");
  }
}
var languageEnum = _enum(["en", "roman-ur", "ur", "ar", "hi", "bn", "pa", "ps", "sd", "fa", "tr", "ms", "id", "fr", "es", "pt", "zh", "ru", "de"]);
var cardThemeEnum = _enum([
  "emerald-gold",
  "royal-blue",
  "sunset-orange",
  "rose-pink",
  "teal",
  "classic-white",
  "black-gold",
  "purple",
  "red",
  "green-gradient",
  "dark-navy",
  "maroon",
  "turquoise",
  "brown-leather",
  "silver-grey",
  "yellow",
  "indigo",
  "peach",
  "mint",
  "charcoal"
]);
var countryEnum = _enum(["PK", "AE", "SA", "QA", "KW", "OM", "BH", "IN", "BD", "AF", "TR", "MY", "ID"]);
var COUNTRY_DEFAULTS = {
  PK: { currency: "PKR", taxRate: 0, name: "Pakistan" },
  AE: { currency: "AED", taxRate: 5, name: "United Arab Emirates (Dubai)" },
  SA: { currency: "SAR", taxRate: 15, name: "Saudi Arabia" },
  QA: { currency: "QAR", taxRate: 0, name: "Qatar" },
  KW: { currency: "KWD", taxRate: 0, name: "Kuwait" },
  OM: { currency: "OMR", taxRate: 5, name: "Oman" },
  BH: { currency: "BHD", taxRate: 10, name: "Bahrain" },
  IN: { currency: "INR", taxRate: 0, name: "India" },
  BD: { currency: "BDT", taxRate: 0, name: "Bangladesh" },
  AF: { currency: "AFN", taxRate: 0, name: "Afghanistan" },
  TR: { currency: "TRY", taxRate: 0, name: "Türkiye" },
  MY: { currency: "MYR", taxRate: 0, name: "Malaysia" },
  ID: { currency: "IDR", taxRate: 0, name: "Indonesia" }
};
var LANG_NAMES = { en: "English", "roman-ur": "Roman Urdu (Urdu in Latin script)", ur: "Urdu script", ar: "Arabic", hi: "Hindi", bn: "Bengali", pa: "Punjabi", ps: "Pashto", sd: "Sindhi", fa: "Persian (Farsi)", tr: "Turkish", ms: "Malay", id: "Indonesian", fr: "French", es: "Spanish", pt: "Portuguese", zh: "Chinese", ru: "Russian", de: "German" };
async function geminiGenerate(key, prompt, image) {
  const parts = [{ text: prompt }];
  if (image)
    parts.push({ inline_data: { mime_type: image.mimeType, data: image.dataBase64 } });
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ contents: [{ parts }] })
  });
  if (!res.ok)
    throw new Error(`Gemini request failed (${res.status})`);
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.map((x) => x.text ?? "").join("") ?? "";
  if (!text.trim())
    throw new Error("Gemini returned no text");
  return text.trim();
}
function extractJson(text) {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end < start)
    throw new Error("No JSON in AI response");
  return JSON.parse(cleaned.slice(start, end + 1));
}
var accountShape = object({
  id: number2(),
  name: string2(),
  email: string2(),
  phone: string2(),
  shopName: string2(),
  businessType,
  businessDetail: string2(),
  purpose: string2(),
  city: string2(),
  businessAddress: string2(),
  country: countryEnum,
  language: languageEnum,
  currency: string2(),
  taxRate: number2(),
  taxNumber: string2(),
  bankName: string2(),
  iban: string2(),
  accountTitle: string2(),
  showHijri: boolean2(),
  hasGeminiKey: boolean2(),
  isOwner: boolean2(),
  easypaisa: string2(),
  jazzcash: string2(),
  bankDetails: string2(),
  appearance: _enum(["system", "light", "dark"]),
  cardTheme: cardThemeEnum,
  bigFont: boolean2(),
  hasAppPin: boolean2(),
  isDemo: boolean2(),
  isTest: boolean2(),
  profileComplete: boolean2(),
  googleLinked: boolean2(),
  guideSeen: boolean2()
});
var invoiceItem = object({
  name: string2().trim().min(1).max(120),
  qty: number2().positive().max(1e6),
  unit,
  rate: number2().min(0).max(1e8)
});
var invoiceShape = object({
  id: number2(),
  shopId: number2(),
  number: number2(),
  partyId: number2(),
  customerName: string2(),
  customerPhone: string2(),
  date: string2(),
  theme,
  items: array(invoiceItem),
  subtotal: number2(),
  discount: number2(),
  taxPercent: number2(),
  total: number2(),
  paid: number2(),
  note: string2()
});
function publicAccount(a, ownerKeySaved) {
  return {
    id: a.id,
    name: a.name,
    email: a.email,
    phone: a.phone,
    shopName: a.shopName,
    businessType: a.businessType,
    businessDetail: a.businessDetail,
    purpose: a.purpose,
    city: a.city,
    businessAddress: a.businessAddress ?? "",
    country: countryEnum.safeParse(a.country).success ? a.country : "PK",
    language: languageEnum.safeParse(a.language).success ? a.language : "en",
    currency: a.currency || "PKR",
    taxRate: a.taxRate ?? 0,
    taxNumber: a.taxNumber ?? "",
    bankName: a.bankName ?? "",
    iban: a.iban ?? "",
    accountTitle: a.accountTitle ?? "",
    showHijri: Boolean(a.showHijri),
    hasGeminiKey: ownerKeySaved,
    isOwner: Boolean(a.isOwner),
    easypaisa: a.easypaisa,
    jazzcash: a.jazzcash,
    bankDetails: a.bankDetails,
    appearance: a.appearance ?? "system",
    cardTheme: cardThemeEnum.safeParse(a.cardTheme).success ? a.cardTheme : "emerald-gold",
    bigFont: Boolean(a.bigFont),
    hasAppPin: Boolean(a.appPinHash),
    isDemo: Boolean(a.isDemo),
    isTest: Boolean(a.isTest),
    profileComplete: a.profileComplete === undefined || a.profileComplete === null ? true : Boolean(a.profileComplete),
    googleLinked: Boolean(a.googleSub),
    guideSeen: Boolean(a.guideSeen)
  };
}
var GEMINI_SETTING_KEY = "gemini_api_key";
async function appGeminiKey(ctx) {
  const db = ctx.db();
  const rows = await db.select().from(appSettings).where(eq(appSettings.settingKey, GEMINI_SETTING_KEY)).limit(1);
  return rows[0]?.settingValue || process.env.GEMINI_API_KEY || "";
}
var GOOGLE_CLIENT_SETTING_KEY = "google_client_id";
async function appGoogleClientId(ctx) {
  const db = ctx.db();
  const rows = await db.select().from(appSettings).where(eq(appSettings.settingKey, GOOGLE_CLIENT_SETTING_KEY)).limit(1);
  return (rows[0]?.settingValue ?? "").trim() || (process.env.GOOGLE_CLIENT_ID || "").trim();
}
async function verifyGoogleIdToken(credential, clientId) {
  let data;
  try {
    const res = await fetch("https://oauth2.googleapis.com/tokeninfo", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ id_token: credential }).toString()
    });
    if (!res.ok)
      throw new Error("bad token");
    data = await res.json();
  } catch {
    throw new Error("Google login could not be verified. Please try again.");
  }
  const aud = String(data.aud ?? "");
  const iss = String(data.iss ?? "");
  const email = String(data.email ?? "").trim().toLowerCase();
  const sub = String(data.sub ?? "");
  const emailVerified = data.email_verified === true || data.email_verified === "true";
  const exp = Number(data.exp ?? 0);
  if (aud !== clientId || !(iss === "accounts.google.com" || iss === "https://accounts.google.com") || !sub || !email || !emailVerified || !(exp * 1000 > Date.now())) {
    throw new Error("Google login could not be verified. Please try again.");
  }
  const name = String(data.name ?? "").trim() || email.split("@")[0] || "SmartKhata User";
  return { sub, email, name: name.slice(0, 80) };
}
function isTestSignup(args) {
  const email = args.email.trim().toLowerCase();
  const [local = "", domain = ""] = email.split("@");
  if (/^(test|demo)([.+_-].*)?$/.test(local))
    return true;
  if (domain.split(".").some((part) => ["test", "demo", "example"].includes(part)))
    return true;
  const hasTestWord = (value) => /(^|[\s-])(test|demo)(?=$|[\s-])/.test(value.trim().toLowerCase());
  const marker = (value) => {
    const v = value.trim().toLowerCase();
    return v === "test" || v === "demo" || v.includes("(test)") || v.includes("(demo)");
  };
  return hasTestWord(args.name) || hasTestWord(args.shopName) || marker(args.businessDetail) || marker(args.purpose);
}
async function accountOut(ctx, a) {
  return publicAccount(a, Boolean(await appGeminiKey(ctx)));
}
var AI_DAILY_LIMIT = 50;
var AI_OWNER_DAILY_LIMIT = 500;
var AI_LIMIT_MSG = {
  en: "You have used today's AI limit (50 requests). Please try again tomorrow — your khata and invoices keep working as normal.",
  "roman-ur": "Aaj ki AI limit (50 requests) poori ho gayi hai. Kal dobara try karein — khata aur invoice hamesha ki tarah chalte rahenge.",
  ur: "آج کی AI حد (50 درخواستیں) پوری ہو گئی ہے۔ کل دوبارہ کوشش کریں — کھاتہ اور انوائس معمول کے مطابق چلتے رہیں گے۔",
  ar: "لقد استخدمت حد الذكاء الاصطناعي لليوم (50 طلباً). حاول مرة أخرى غداً — دفترك وفواتيرك يعملان كالمعتاد."
};
var AI_SETUP_MSG = {
  en: "AI is being set up. Please try again shortly.",
  "roman-ur": "AI abhi set up ho raha hai. Thodi der baad dobara try karein.",
  ur: "AI ابھی سیٹ اپ ہو رہا ہے۔ تھوڑی دیر بعد دوبارہ کوشش کریں۔",
  ar: "يتم إعداد الذكاء الاصطناعي الآن. حاول مرة أخرى بعد قليل."
};
var aiMsg = (map, language) => map[language] ?? map.en ?? "";
async function aiGate(ctx, account) {
  if (account.isDemo)
    return { key: "", reason: "demo" };
  const key = await appGeminiKey(ctx);
  if (!key)
    return { key: "", reason: "no-key" };
  const limit = account.isOwner ? AI_OWNER_DAILY_LIMIT : AI_DAILY_LIMIT;
  const day = new Date().toISOString().slice(0, 10);
  const db = ctx.db();
  const rows = await db.select().from(aiUsage).where(and(eq(aiUsage.accountId, account.id), eq(aiUsage.day, day))).limit(1);
  const row = rows[0];
  if (row && row.count >= limit)
    return { key: "", reason: "limit" };
  if (row) {
    await db.update(aiUsage).set({ count: row.count + 1 }).where(eq(aiUsage.id, row.id));
  } else {
    await db.insert(aiUsage).values({ accountId: account.id, day, count: 1 });
  }
  return { key, reason: null };
}
async function partyPhotoUrl(ctx, key) {
  if (!key)
    return "";
  try {
    return await ctx.blobs.getUrl(key);
  } catch {
    return "";
  }
}
async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function requireAccount(ctx, token) {
  const db = ctx.db();
  const rows = await db.select().from(sessions).where(eq(sessions.token, token)).limit(1);
  const session = rows[0];
  if (!session)
    throw new Error("Session expired, please log in again.");
  const acc = await db.select().from(accounts).where(eq(accounts.id, session.accountId)).limit(1);
  const account = acc[0];
  if (!account)
    throw new Error("Account not found, please log in again.");
  return account;
}
async function newSession(ctx, accountId) {
  const db = ctx.db();
  const token = `${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll("-", "");
  await db.insert(sessions).values({ accountId, token });
  return token;
}
function parseItems(json) {
  try {
    const parsed = JSON.parse(json);
    const result = array(invoiceItem).safeParse(parsed);
    return result.success ? result.data : [];
  } catch {
    return [];
  }
}
function invoiceOut(row) {
  return {
    id: row.id,
    shopId: row.shopId,
    number: row.number,
    partyId: row.partyId ?? 0,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    date: row.date,
    theme: row.theme,
    items: parseItems(row.itemsJson),
    subtotal: row.subtotal,
    discount: row.discount,
    taxPercent: row.taxPercent,
    total: row.total,
    paid: row.paid,
    note: row.note
  };
}
async function partyBalances(ctx, accountId, shopId) {
  const db = ctx.db();
  const allParties = (await db.select().from(parties).where(eq(parties.accountId, accountId))).filter((x) => !x.deletedAt);
  const parties2 = shopId === undefined ? allParties : allParties.filter((x) => x.shopId === shopId);
  const entries = (await db.select().from(khataEntries).where(eq(khataEntries.accountId, accountId)).orderBy(desc(khataEntries.id))).filter((x) => !x.deletedAt);
  const balance = new Map;
  const lastDate = new Map;
  const entryCount = new Map;
  const lastEntryId = new Map;
  for (const e of entries) {
    const delta = e.direction === "diya" ? e.amount : -e.amount;
    balance.set(e.partyId, (balance.get(e.partyId) ?? 0) + delta);
    entryCount.set(e.partyId, (entryCount.get(e.partyId) ?? 0) + 1);
    if (!lastDate.has(e.partyId)) {
      lastDate.set(e.partyId, e.date);
      lastEntryId.set(e.partyId, e.id);
    }
  }
  return { parties: parties2, entries, balance, lastDate, entryCount, lastEntryId };
}
var tokenField = string2().min(10).max(200);
var dateField = string2().regex(/^\d{4}-\d{2}-\d{2}$/);
var Actions = {
  signup: defineAction({
    description: "Create a SmartKhata account with Gmail, mobile number and business details and start a session. SmartKhata is totally free for everyone forever — no registration fee and no monthly subscription; all features are unlocked.",
    request: object({
      name: string2().trim().min(2).max(80),
      email: string2().trim().toLowerCase().email().max(120),
      phone: string2().trim().min(7).max(20),
      password: string2().min(6).max(72),
      shopName: string2().trim().min(2).max(100),
      businessType,
      businessDetail: string2().trim().max(200).default(""),
      purpose: string2().trim().max(200).default(""),
      city: string2().trim().max(60).default(""),
      country: countryEnum.default("PK"),
      language: languageEnum.default("en")
    }),
    response: object({ token: string2(), account: accountShape }),
    async handler(ctx, args) {
      const db = ctx.db();
      const existing = await db.select().from(accounts).where(eq(accounts.email, args.email)).limit(1);
      if (existing[0]) {
        throw new Error("An account already exists for this Gmail. Please log in.");
      }
      const ownerRows = await db.select().from(accounts).where(eq(accounts.isOwner, 1)).limit(1);
      const salt = crypto.randomUUID();
      const passwordHash = await sha256(`${salt}:${args.password}`);
      const testAccount = isTestSignup(args);
      const inserted = await db.insert(accounts).values({
        name: args.name,
        email: args.email,
        phone: args.phone,
        passwordHash,
        salt,
        shopName: args.shopName,
        businessType: args.businessType,
        businessDetail: args.businessDetail,
        purpose: args.purpose,
        city: args.city,
        country: args.country,
        currency: COUNTRY_DEFAULTS[args.country]?.currency ?? "PKR",
        taxRate: COUNTRY_DEFAULTS[args.country]?.taxRate ?? 0,
        showHijri: ["AE", "SA", "QA", "KW", "OM", "BH"].includes(args.country) ? 1 : 0,
        language: args.language,
        isOwner: !testAccount && !ownerRows[0] ? 1 : 0,
        isTest: testAccount ? 1 : 0
      }).returning();
      const account = inserted[0];
      if (!account)
        throw new Error("Could not create account, please try again.");
      const token = await newSession(ctx, account.id);
      ctx.invalidateQueries();
      return { token, account: await accountOut(ctx, account) };
    }
  }),
  login: defineAction({
    description: "Log in to an existing SmartKhata account with email and password.",
    request: object({
      email: string2().trim().toLowerCase().email().max(120),
      password: string2().min(1).max(72)
    }),
    response: object({ token: string2(), account: accountShape }),
    async handler(ctx, args) {
      const db = ctx.db();
      const rows = await db.select().from(accounts).where(eq(accounts.email, args.email)).limit(1);
      const account = rows[0];
      if (!account)
        throw new Error("No account found for this Gmail. Please sign up first.");
      const hash = await sha256(`${account.salt}:${args.password}`);
      if (hash !== account.passwordHash)
        throw new Error("Wrong password.");
      const token = await newSession(ctx, account.id);
      return { token, account: await accountOut(ctx, account) };
    }
  }),
  getGoogleConfig: defineAction({
    description: "Public Google (Gmail) sign-in config for the login screen: the owner's OAuth Client ID when configured, so the Continue with Google button can start; configured=false shows a setup note instead.",
    request: object({}),
    response: object({ configured: boolean2(), clientId: string2() }),
    async handler(ctx) {
      const clientId = await appGoogleClientId(ctx);
      return { configured: Boolean(clientId), clientId };
    }
  }),
  googleLogin: defineAction({
    description: "Sign up or log in directly with a Google (Gmail) ID token, verified server-side with Google. An existing account with the same Gmail is linked and reused (no duplicate); a new Google user is created and goes straight into the app — mobile number is optional and shop/business name can be added later in Profile (defaults come from the Google name). SmartKhata is totally free for everyone forever — no registration fee and no monthly subscription.",
    request: object({
      credential: string2().trim().min(20).max(4000),
      country: countryEnum.default("PK"),
      language: languageEnum.default("en")
    }),
    response: object({ token: string2(), account: accountShape, isNew: boolean2() }),
    async handler(ctx, args) {
      const clientId = await appGoogleClientId(ctx);
      if (!clientId)
        throw new Error("Google login is not set up yet. Please use email and password, or ask the owner to add the Google Client ID.");
      const profile = await verifyGoogleIdToken(args.credential, clientId);
      const db = ctx.db();
      let account = (await db.select().from(accounts).where(eq(accounts.googleSub, profile.sub)).limit(1))[0];
      if (!account) {
        const byEmail = (await db.select().from(accounts).where(eq(accounts.email, profile.email)).limit(1))[0];
        if (byEmail) {
          if (byEmail.googleSub && byEmail.googleSub !== profile.sub) {
            throw new Error("This Gmail is already linked to a different Google account. Please log in with email and password.");
          }
          const updated = await db.update(accounts).set({ googleSub: profile.sub }).where(eq(accounts.id, byEmail.id)).returning();
          account = updated[0] ?? { ...byEmail, googleSub: profile.sub };
        }
      }
      let isNew = false;
      if (!account) {
        isNew = true;
        const ownerRows = await db.select().from(accounts).where(eq(accounts.isOwner, 1)).limit(1);
        const testAccount = isTestSignup({ name: profile.name, email: profile.email, shopName: "", businessDetail: "", purpose: "" });
        const salt = crypto.randomUUID();
        const passwordHash = await sha256(`${salt}:${crypto.randomUUID()}${crypto.randomUUID()}`);
        try {
          const inserted = await db.insert(accounts).values({
            name: profile.name,
            email: profile.email,
            phone: "",
            passwordHash,
            salt,
            shopName: profile.name,
            businessType: "shopkeeper",
            country: args.country,
            currency: COUNTRY_DEFAULTS[args.country]?.currency ?? "PKR",
            taxRate: COUNTRY_DEFAULTS[args.country]?.taxRate ?? 0,
            showHijri: ["AE", "SA", "QA", "KW", "OM", "BH"].includes(args.country) ? 1 : 0,
            language: args.language,
            isOwner: !testAccount && !ownerRows[0] ? 1 : 0,
            isTest: testAccount ? 1 : 0,
            googleSub: profile.sub,
            profileComplete: 1
          }).returning();
          account = inserted[0];
        } catch (e) {
          const raced = (await db.select().from(accounts).where(eq(accounts.email, profile.email)).limit(1))[0];
          if (raced) {
            account = raced;
            isNew = false;
          } else
            throw e;
        }
      }
      if (!account)
        throw new Error("Could not sign in with Google, please try again.");
      if (!account.profileComplete || !account.shopName) {
        const fixed = await db.update(accounts).set({ profileComplete: 1, shopName: account.shopName || account.name }).where(eq(accounts.id, account.id)).returning();
        account = fixed[0] ?? { ...account, profileComplete: 1, shopName: account.shopName || account.name };
      }
      const token = await newSession(ctx, account.id);
      ctx.invalidateQueries();
      return { token, account: await accountOut(ctx, account), isNew };
    }
  }),
  completeProfile: defineAction({
    description: "Optionally save shop name, mobile number, business type and country after a Google signup. Both shop name and mobile are optional — Google users go straight into the app and can add these anytime in Profile.",
    request: object({
      token: tokenField,
      phone: string2().trim().max(20).refine((v) => v === "" || v.replace(/\D/g, "").length >= 7, "Mobile number looks too short.").default(""),
      shopName: string2().trim().max(100).default(""),
      businessType,
      businessDetail: string2().trim().max(200).default(""),
      city: string2().trim().max(60).default(""),
      country: countryEnum.default("PK")
    }),
    response: object({ account: accountShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const updated = await db.update(accounts).set({
        phone: args.phone || account.phone,
        shopName: args.shopName || account.shopName || account.name,
        businessType: args.businessType,
        businessDetail: args.businessDetail || account.businessDetail,
        city: args.city || account.city,
        country: args.country,
        currency: COUNTRY_DEFAULTS[args.country]?.currency ?? account.currency,
        taxRate: COUNTRY_DEFAULTS[args.country]?.taxRate ?? account.taxRate,
        showHijri: ["AE", "SA", "QA", "KW", "OM", "BH"].includes(args.country) ? 1 : account.showHijri,
        profileComplete: 1
      }).where(eq(accounts.id, account.id)).returning();
      const row = updated[0];
      if (!row)
        throw new Error("Could not save your business details.");
      ctx.invalidateQueries();
      return { account: await accountOut(ctx, row) };
    }
  }),
  setOwnerGoogleClientId: defineAction({
    description: "Owner only: save, replace or remove (empty) the Google OAuth Client ID that enables Continue with Google (Gmail) signup and login for all users. The owner creates it in Google Cloud Console and enters it himself; it is a public identifier, not a secret.",
    request: object({ token: tokenField, clientId: string2().trim().max(200) }),
    response: object({ account: accountShape, configured: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      if (!account.isOwner)
        throw new Error("Only the app owner can change the Google Client ID.");
      if (args.clientId && !/^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(args.clientId)) {
        throw new Error("That does not look like a Google OAuth Client ID (it should end with .apps.googleusercontent.com).");
      }
      const db = ctx.db();
      const existing = await db.select().from(appSettings).where(eq(appSettings.settingKey, GOOGLE_CLIENT_SETTING_KEY)).limit(1);
      if (existing[0]) {
        await db.update(appSettings).set({ settingValue: args.clientId }).where(eq(appSettings.id, existing[0].id));
      } else {
        await db.insert(appSettings).values({ settingKey: GOOGLE_CLIENT_SETTING_KEY, settingValue: args.clientId });
      }
      ctx.invalidateQueries();
      return { account: await accountOut(ctx, account), configured: Boolean(await appGoogleClientId(ctx)) };
    }
  }),
  me: defineAction({
    description: "Return the account for a saved session token, or null if signed out.",
    request: object({ token: tokenField }),
    response: object({ account: accountShape.nullable() }),
    async handler(ctx, args) {
      try {
        const account = await requireAccount(ctx, args.token);
        return { account: await accountOut(ctx, account) };
      } catch {
        return { account: null };
      }
    }
  }),
  logout: defineAction({
    description: "End the current session.",
    request: object({ token: tokenField }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const db = ctx.db();
      await db.delete(sessions).where(eq(sessions.token, args.token));
      return { ok: true };
    }
  }),
  updateProfile: defineAction({
    description: "Update shop and business details on the account. Mobile number and shop name are optional (Google signups add them here later); an empty shop name falls back to the account name.",
    request: object({
      token: tokenField,
      name: string2().trim().min(2).max(80),
      phone: string2().trim().max(20).refine((v) => v === "" || v.replace(/\D/g, "").length >= 7, "Mobile number looks too short."),
      shopName: string2().trim().max(100),
      businessType,
      businessDetail: string2().trim().max(200),
      purpose: string2().trim().max(200),
      city: string2().trim().max(60),
      businessAddress: string2().trim().max(300).optional(),
      country: countryEnum.optional(),
      language: languageEnum.optional(),
      currency: string2().trim().max(10).optional(),
      taxRate: number2().min(0).max(100).optional(),
      taxNumber: string2().trim().max(40).optional(),
      bankName: string2().trim().max(80).optional(),
      iban: string2().trim().max(42).optional(),
      accountTitle: string2().trim().max(100).optional(),
      showHijri: boolean2().optional(),
      easypaisa: string2().trim().max(40).optional(),
      jazzcash: string2().trim().max(40).optional(),
      bankDetails: string2().trim().max(500).optional()
    }),
    response: object({ account: accountShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const updated = await db.update(accounts).set({
        name: args.name,
        phone: args.phone,
        shopName: args.shopName || args.name,
        businessType: args.businessType,
        businessDetail: args.businessDetail,
        purpose: args.purpose,
        city: args.city,
        businessAddress: args.businessAddress ?? account.businessAddress,
        country: args.country ?? account.country,
        language: args.language ?? account.language,
        currency: args.currency ?? account.currency,
        taxRate: args.taxRate ?? account.taxRate,
        taxNumber: args.taxNumber ?? account.taxNumber,
        bankName: args.bankName ?? account.bankName,
        iban: args.iban ?? account.iban,
        accountTitle: args.accountTitle ?? account.accountTitle,
        showHijri: args.showHijri === undefined ? account.showHijri : args.showHijri ? 1 : 0,
        easypaisa: args.easypaisa ?? account.easypaisa,
        jazzcash: args.jazzcash ?? account.jazzcash,
        bankDetails: args.bankDetails ?? account.bankDetails,
        profileComplete: 1
      }).where(eq(accounts.id, account.id)).returning();
      const row = updated[0];
      if (!row)
        throw new Error("Could not update profile.");
      ctx.invalidateQueries();
      return { account: await accountOut(ctx, row) };
    }
  }),
  getDashboard: defineAction({
    description: "Totals for the home screen: lena hai, dena hai, today's and this month's invoice sales, top debtors and recent khata entries.",
    request: object({ token: tokenField, today: dateField, shopId: number2().int().min(0).optional() }),
    response: object({
      lena: number2(),
      dena: number2(),
      todaySale: number2(),
      todayReceived: number2(),
      todayUdhaar: number2(),
      monthSale: number2(),
      partyCount: number2(),
      invoiceCount: number2(),
      unpaidInvoiceTotal: number2(),
      customerCount: number2(),
      supplierCount: number2(),
      pendingInvoiceCount: number2(),
      todayCashIn: number2(),
      todayCashOut: number2(),
      cashBalance: number2(),
      lowStockCount: number2(),
      lowStockItems: array(object({ id: number2(), name: string2(), qty: number2(), unit: string2() })),
      duesCount: number2(),
      overdueCount: number2(),
      last7Days: array(object({ date: string2(), sale: number2(), cashIn: number2(), cashOut: number2() })),
      topDebtors: array(object({ partyId: number2(), name: string2(), balance: number2(), photoUrl: string2() })),
      frequentParties: array(object({ partyId: number2(), name: string2(), kind: _enum(["customer", "supplier"]), balance: number2(), photoUrl: string2(), entryCount: number2() })),
      recent: array(object({
        id: number2(),
        partyId: number2(),
        partyName: string2(),
        direction: _enum(["diya", "liya"]),
        amount: number2(),
        detail: string2(),
        date: string2()
      }))
    }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const { parties: parties2, entries, balance, entryCount, lastEntryId } = await partyBalances(ctx, account.id, args.shopId);
      let lena = 0;
      let dena = 0;
      const debtors = [];
      for (const p of parties2) {
        const b = balance.get(p.id) ?? 0;
        if (b > 0) {
          lena += b;
          debtors.push({ partyId: p.id, name: p.name, balance: b, photoUrl: await partyPhotoUrl(ctx, p.photoBlobKey) });
        } else if (b < 0) {
          dena += -b;
        }
      }
      const frequent = [...parties2].sort((a, b) => (entryCount.get(b.id) ?? 0) - (entryCount.get(a.id) ?? 0) || (lastEntryId.get(b.id) ?? 0) - (lastEntryId.get(a.id) ?? 0)).slice(0, 6);
      const frequentParties = await Promise.all(frequent.map(async (p) => ({
        partyId: p.id,
        name: p.name,
        kind: p.kind,
        balance: balance.get(p.id) ?? 0,
        photoUrl: await partyPhotoUrl(ctx, p.photoBlobKey),
        entryCount: entryCount.get(p.id) ?? 0
      })));
      const partyIds = new Set(parties2.map((p) => p.id));
      const todayEntries = entries.filter((e) => e.date === args.today && partyIds.has(e.partyId));
      const todayReceived = todayEntries.filter((e) => e.direction === "liya").reduce((s, e) => s + e.amount, 0);
      const todayUdhaar = todayEntries.filter((e) => e.direction === "diya").reduce((s, e) => s + e.amount, 0);
      debtors.sort((a, b) => b.balance - a.balance);
      const allInvoices = (await db.select().from(invoices).where(eq(invoices.accountId, account.id))).filter((x) => !x.deletedAt);
      const invoices2 = args.shopId === undefined ? allInvoices : allInvoices.filter((x) => x.shopId === args.shopId);
      const monthPrefix = args.today.slice(0, 7);
      let todaySale = 0;
      let monthSale = 0;
      let unpaid = 0;
      for (const inv of invoices2) {
        if (inv.date === args.today)
          todaySale += inv.total;
        if (inv.date.startsWith(monthPrefix))
          monthSale += inv.total;
        unpaid += Math.max(0, inv.total - inv.paid);
      }
      const nameById = new Map(parties2.map((p) => [p.id, p.name]));
      const allCash = await db.select().from(cashEntries).where(eq(cashEntries.accountId, account.id));
      const cashRows = args.shopId === undefined ? allCash : allCash.filter((x) => x.shopId === args.shopId);
      const todayCashIn = cashRows.filter((x) => x.date === args.today && x.direction === "in").reduce((sum, x) => sum + x.amount, 0);
      const todayCashOut = cashRows.filter((x) => x.date === args.today && x.direction === "out").reduce((sum, x) => sum + x.amount, 0);
      const cashBalance = cashRows.reduce((sum, x) => sum + (x.direction === "in" ? x.amount : -x.amount), 0);
      const allStock = await db.select().from(stockItems).where(eq(stockItems.accountId, account.id));
      const stockRows = args.shopId === undefined ? allStock : allStock.filter((x) => x.shopId === args.shopId);
      const lowStock = stockRows.filter((x) => x.qty <= x.lowStockAt);
      const dueEntries = entries.filter((e) => e.direction === "diya" && e.dueDate && partyIds.has(e.partyId));
      const last7Days = [];
      for (let i = 6;i >= 0; i--) {
        const d = new Date(`${args.today}T00:00:00Z`);
        d.setUTCDate(d.getUTCDate() - i);
        const date = d.toISOString().slice(0, 10);
        last7Days.push({
          date,
          sale: invoices2.filter((x) => x.date === date).reduce((sum, x) => sum + x.total, 0),
          cashIn: cashRows.filter((x) => x.date === date && x.direction === "in").reduce((sum, x) => sum + x.amount, 0),
          cashOut: cashRows.filter((x) => x.date === date && x.direction === "out").reduce((sum, x) => sum + x.amount, 0)
        });
      }
      return {
        customerCount: parties2.filter((x) => x.kind === "customer").length,
        supplierCount: parties2.filter((x) => x.kind === "supplier").length,
        pendingInvoiceCount: invoices2.filter((x) => x.total - x.paid > 0).length,
        todayCashIn,
        todayCashOut,
        cashBalance,
        lowStockCount: lowStock.length,
        lowStockItems: lowStock.slice(0, 5).map((x) => ({ id: x.id, name: x.name, qty: x.qty, unit: x.unit })),
        duesCount: dueEntries.length,
        overdueCount: dueEntries.filter((x) => x.dueDate < args.today).length,
        last7Days,
        lena,
        dena,
        todaySale,
        todayReceived,
        todayUdhaar,
        monthSale,
        partyCount: parties2.length,
        invoiceCount: invoices2.length,
        unpaidInvoiceTotal: unpaid,
        topDebtors: debtors.slice(0, 5),
        frequentParties,
        recent: entries.filter((e) => partyIds.has(e.partyId)).slice(0, 8).map((e) => ({
          id: e.id,
          partyId: e.partyId,
          partyName: nameById.get(e.partyId) ?? "—",
          direction: e.direction,
          amount: e.amount,
          detail: e.detail,
          date: e.date
        }))
      };
    }
  }),
  listParties: defineAction({
    description: "List all customers and suppliers with their khata balance.",
    request: object({ token: tokenField, shopId: number2().int().min(0).optional() }),
    response: object({
      parties: array(object({
        id: number2(),
        shopId: number2(),
        shareCode: string2(),
        name: string2(),
        phone: string2(),
        kind: _enum(["customer", "supplier"]),
        address: string2(),
        note: string2(),
        balance: number2(),
        lastDate: string2().nullable(),
        photoUrl: string2(),
        entryCount: number2(),
        lastEntryId: number2()
      }))
    }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const { parties: parties2, balance, lastDate, entryCount, lastEntryId } = await partyBalances(ctx, account.id, args.shopId);
      const out = await Promise.all(parties2.map(async (p) => ({
        id: p.id,
        shopId: p.shopId,
        shareCode: p.shareCode,
        name: p.name,
        phone: p.phone,
        kind: p.kind,
        address: p.address ?? "",
        note: p.note,
        balance: balance.get(p.id) ?? 0,
        lastDate: lastDate.get(p.id) ?? null,
        photoUrl: await partyPhotoUrl(ctx, p.photoBlobKey),
        entryCount: entryCount.get(p.id) ?? 0,
        lastEntryId: lastEntryId.get(p.id) ?? 0
      })));
      out.sort((a, b) => b.entryCount - a.entryCount || b.lastEntryId - a.lastEntryId || Math.abs(b.balance) - Math.abs(a.balance));
      return { parties: out };
    }
  }),
  addParty: defineAction({
    description: "Add a customer or supplier to the khata, optionally with an opening balance.",
    request: object({
      token: tokenField,
      name: string2().trim().min(1).max(100),
      phone: string2().trim().max(20).default(""),
      kind: _enum(["customer", "supplier"]),
      address: string2().trim().max(300).default(""),
      note: string2().trim().max(200).default(""),
      openingBalance: number2().min(0).max(1e9).default(0),
      openingDirection: _enum(["diya", "liya"]).default("diya"),
      date: dateField,
      shopId: number2().int().min(0).default(0)
    }),
    response: object({ id: number2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const inserted = await db.insert(parties).values({
        accountId: account.id,
        shopId: args.shopId,
        name: args.name,
        phone: args.phone,
        kind: args.kind,
        address: args.address,
        note: args.note
      }).returning();
      const party = inserted[0];
      if (!party)
        throw new Error("Could not add party.");
      if (args.openingBalance > 0) {
        await db.insert(khataEntries).values({
          accountId: account.id,
          partyId: party.id,
          direction: args.openingDirection,
          amount: args.openingBalance,
          detail: "Opening balance",
          date: args.date
        });
      }
      ctx.invalidateQueries();
      return { id: party.id };
    }
  }),
  updateParty: defineAction({
    description: "Edit a customer or supplier's name, phone and note.",
    request: object({
      token: tokenField,
      partyId: number2().int().positive(),
      name: string2().trim().min(1).max(100),
      phone: string2().trim().max(20),
      address: string2().trim().max(300).default(""),
      note: string2().trim().max(200)
    }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      await db.update(parties).set({ name: args.name, phone: args.phone, address: args.address, note: args.note }).where(and(eq(parties.id, args.partyId), eq(parties.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  deleteParty: defineAction({
    description: "Move a customer or supplier (with their khata entries) to the Recycle Bin; restore or permanently delete from there.",
    request: object({
      token: tokenField,
      partyId: number2().int().positive()
    }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      await db.update(parties).set({ deletedAt: new Date }).where(and(eq(parties.id, args.partyId), eq(parties.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  getParty: defineAction({
    description: "One customer/supplier with their own separate data: khata history with running balance, invoices made for them, and credit score from this account's khata history.",
    request: object({
      token: tokenField,
      partyId: number2().int().positive()
    }),
    response: object({
      party: object({
        id: number2(),
        name: string2(),
        phone: string2(),
        kind: _enum(["customer", "supplier"]),
        address: string2(),
        note: string2(),
        balance: number2(),
        shareCode: string2(),
        shopId: number2(),
        photoUrl: string2()
      }),
      invoices: array(invoiceShape),
      credit: object({
        score: number2(),
        grade: string2(),
        totalCredit: number2(),
        totalRepaid: number2(),
        overdueCount: number2(),
        overdueAmount: number2(),
        dueCount: number2()
      }),
      entries: array(object({
        id: number2(),
        direction: _enum(["diya", "liya"]),
        amount: number2(),
        detail: string2(),
        date: string2(),
        dueDate: string2(),
        runningBalance: number2()
      }))
    }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(parties).where(and(eq(parties.id, args.partyId), eq(parties.accountId, account.id))).limit(1);
      const party = rows[0];
      if (!party || party.deletedAt)
        throw new Error("Party not found.");
      const entries = (await db.select().from(khataEntries).where(and(eq(khataEntries.partyId, args.partyId), eq(khataEntries.accountId, account.id))).orderBy(khataEntries.date, khataEntries.id)).filter((x) => !x.deletedAt);
      let running = 0;
      const withRunning = entries.map((e) => {
        running += e.direction === "diya" ? e.amount : -e.amount;
        return {
          id: e.id,
          direction: e.direction,
          amount: e.amount,
          detail: e.detail,
          date: e.date,
          dueDate: e.dueDate,
          runningBalance: running
        };
      });
      const partyInvoices = (await db.select().from(invoices).where(and(eq(invoices.accountId, account.id), eq(invoices.partyId, party.id))).orderBy(desc(invoices.id))).filter((x) => !x.deletedAt);
      const today = new Date().toISOString().slice(0, 10);
      const totalCredit = entries.filter((e) => e.direction === "diya").reduce((sum, e) => sum + e.amount, 0);
      const totalRepaid = entries.filter((e) => e.direction === "liya").reduce((sum, e) => sum + e.amount, 0);
      const dues = entries.filter((e) => e.direction === "diya" && e.dueDate);
      const overdue = dues.filter((e) => e.dueDate < today && running > 0);
      let score;
      if (totalCredit <= 0)
        score = 50;
      else {
        const repaidRatio = Math.min(1, totalRepaid / totalCredit);
        score = Math.round(35 + repaidRatio * 60);
        score -= Math.min(25, overdue.length * 8);
        if (running > 0 && overdue.length > 0)
          score -= 10;
        score = Math.max(5, Math.min(98, score));
      }
      const grade = totalCredit <= 0 ? "new" : score >= 80 ? "excellent" : score >= 60 ? "good" : score >= 40 ? "average" : "risky";
      return {
        party: {
          id: party.id,
          name: party.name,
          phone: party.phone,
          kind: party.kind,
          address: party.address ?? "",
          note: party.note,
          balance: running,
          shareCode: party.shareCode,
          shopId: party.shopId,
          photoUrl: await partyPhotoUrl(ctx, party.photoBlobKey)
        },
        entries: withRunning.reverse(),
        invoices: partyInvoices.map(invoiceOut),
        credit: {
          score,
          grade,
          totalCredit,
          totalRepaid,
          overdueCount: overdue.length,
          overdueAmount: overdue.reduce((sum, e) => sum + e.amount, 0),
          dueCount: dues.length
        }
      };
    }
  }),
  addEntry: defineAction({
    description: "Add a khata entry: diya (gave goods/money) or liya (received payment).",
    request: object({
      token: tokenField,
      partyId: number2().int().positive(),
      direction: _enum(["diya", "liya"]),
      amount: number2().positive().max(1e9),
      detail: string2().trim().max(300).default(""),
      date: dateField,
      dueDate: string2().regex(/^\d{4}-\d{2}-\d{2}$/).or(literal("")).default("")
    }),
    response: object({ id: number2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(parties).where(and(eq(parties.id, args.partyId), eq(parties.accountId, account.id))).limit(1);
      if (!rows[0])
        throw new Error("Party not found.");
      const inserted = await db.insert(khataEntries).values({
        accountId: account.id,
        partyId: args.partyId,
        direction: args.direction,
        amount: args.amount,
        detail: args.detail,
        dueDate: args.dueDate,
        date: args.date
      }).returning();
      const row = inserted[0];
      if (!row)
        throw new Error("Could not save entry.");
      ctx.invalidateQueries();
      return { id: row.id };
    }
  }),
  deleteEntry: defineAction({
    description: "Move one khata entry to the Recycle Bin; restore or permanently delete from there.",
    request: object({
      token: tokenField,
      entryId: number2().int().positive()
    }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      await db.update(khataEntries).set({ deletedAt: new Date }).where(and(eq(khataEntries.id, args.entryId), eq(khataEntries.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  listInvoices: defineAction({
    description: "List all invoices for the account, newest first.",
    request: object({ token: tokenField, shopId: number2().int().min(0).optional() }),
    response: object({ invoices: array(invoiceShape) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(invoices).where(eq(invoices.accountId, account.id)).orderBy(desc(invoices.id));
      const alive = rows.filter((x) => !x.deletedAt);
      const filtered = args.shopId === undefined ? alive : alive.filter((x) => x.shopId === args.shopId);
      return { invoices: filtered.map(invoiceOut) };
    }
  }),
  createInvoice: defineAction({
    description: "Create an invoice for a chosen saved customer (partyId), a manually written name, or a walk-in customer; items in any unit, a chosen theme, and optionally add the unpaid amount (baqaya) to that customer's khata.",
    request: object({
      token: tokenField,
      partyId: number2().int().min(0).default(0),
      customerName: string2().trim().min(1).max(100),
      customerPhone: string2().trim().max(20).default(""),
      date: dateField,
      theme,
      items: array(invoiceItem).min(1).max(100),
      discount: number2().min(0).max(1e9).default(0),
      taxPercent: number2().min(0).max(100).default(0),
      paid: number2().min(0).max(1e9).default(0),
      note: string2().trim().max(300).default(""),
      khataPartyId: number2().int().positive().nullable().default(null),
      shopId: number2().int().min(0).default(0)
    }),
    response: object({ invoice: invoiceShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      await assertValidUnits(ctx, account.id, args.items.map((i) => i.unit));
      const db = ctx.db();
      const subtotal = args.items.reduce((s, i) => s + i.qty * i.rate, 0);
      const afterDiscount = Math.max(0, subtotal - args.discount);
      const total = afterDiscount + afterDiscount * args.taxPercent / 100;
      let customerName = args.customerName;
      let customerPhone = args.customerPhone;
      if (args.partyId > 0) {
        const partyRows = await db.select().from(parties).where(and(eq(parties.id, args.partyId), eq(parties.accountId, account.id))).limit(1);
        const party = partyRows[0];
        if (!party || party.deletedAt)
          throw new Error("Customer not found.");
        customerName = party.name;
        customerPhone = party.phone;
      }
      const existing = await db.select().from(invoices).where(eq(invoices.accountId, account.id)).orderBy(desc(invoices.number)).limit(1);
      const number = (existing[0]?.number ?? 0) + 1;
      const inserted = await db.insert(invoices).values({
        accountId: account.id,
        shopId: args.shopId,
        number,
        partyId: args.partyId,
        customerName,
        customerPhone,
        date: args.date,
        theme: args.theme,
        itemsJson: JSON.stringify(args.items),
        subtotal,
        discount: args.discount,
        taxPercent: args.taxPercent,
        total,
        paid: Math.min(args.paid, total),
        note: args.note
      }).returning();
      const row = inserted[0];
      if (!row)
        throw new Error("Could not save invoice.");
      const due = total - Math.min(args.paid, total);
      if (args.khataPartyId && due > 0) {
        const partyRows = await db.select().from(parties).where(and(eq(parties.id, args.khataPartyId), eq(parties.accountId, account.id))).limit(1);
        if (partyRows[0]) {
          await db.insert(khataEntries).values({
            accountId: account.id,
            partyId: args.khataPartyId,
            direction: "diya",
            amount: due,
            detail: `Invoice #${number} due amount`,
            date: args.date
          });
        }
      }
      ctx.invalidateQueries();
      return { invoice: invoiceOut(row) };
    }
  }),
  updateInvoicePaid: defineAction({
    description: "Record how much of an invoice has been paid.",
    request: object({
      token: tokenField,
      invoiceId: number2().int().positive(),
      paid: number2().min(0).max(1e9)
    }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(invoices).where(and(eq(invoices.id, args.invoiceId), eq(invoices.accountId, account.id))).limit(1);
      const inv = rows[0];
      if (!inv)
        throw new Error("Invoice not found.");
      await db.update(invoices).set({ paid: Math.min(args.paid, inv.total) }).where(eq(invoices.id, inv.id));
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  deleteInvoice: defineAction({
    description: "Move an invoice to the Recycle Bin; restore or permanently delete from there.",
    request: object({
      token: tokenField,
      invoiceId: number2().int().positive()
    }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      await db.update(invoices).set({ deletedAt: new Date }).where(and(eq(invoices.id, args.invoiceId), eq(invoices.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  askAssistant: defineAction({
    description: "Ask the AI assistant a question answered from this account's real khata and invoice data.",
    request: object({
      token: tokenField,
      question: string2().trim().min(1).max(1000),
      today: dateField,
      language: languageEnum.default("en")
    }),
    response: object({ answer: string2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const { parties: parties2, entries, balance } = await partyBalances(ctx, account.id);
      const invoices2 = (await db.select().from(invoices).where(eq(invoices.accountId, account.id)).orderBy(desc(invoices.id)).limit(60)).filter((x) => !x.deletedAt).slice(0, 30);
      const nameById = new Map(parties2.map((p) => [p.id, p.name]));
      const partyLines = parties2.map((p) => {
        const b = balance.get(p.id) ?? 0;
        const label = b > 0 ? `lena hai ${account.currency} ${Math.round(b)}` : b < 0 ? `dena hai ${account.currency} ${Math.round(-b)}` : "balance zero";
        return `- ${p.name} (${p.kind}): ${label}`;
      }).join(`
`);
      const entryLines = entries.slice(0, 25).map((e) => `- ${e.date} ${nameById.get(e.partyId) ?? "?"} ${e.direction} ${account.currency} ${Math.round(e.amount)} ${e.detail}`).join(`
`);
      const invoiceLines = invoices2.map((i) => `- Invoice #${i.number} ${i.date} ${i.customerName}: total ${account.currency} ${Math.round(i.total)}, paid ${account.currency} ${Math.round(i.paid)}, baqaya ${account.currency} ${Math.round(i.total - i.paid)}`).join(`
`);
      const prompt = [
        `You are the AI assistant inside SmartKhata, a khata (ledger) and invoice app for a business in ${COUNTRY_DEFAULTS[account.country]?.name ?? "Pakistan"}.`,
        `Business: ${account.shopName} (${account.businessType}${account.businessDetail ? `, ${account.businessDetail}` : ""})${account.city ? `, ${account.city}` : ""}. Today is ${args.today}. Currency is ${account.currency}.`,
        `Answer the owner's question using ONLY the data below. If the data does not contain the answer, say so plainly. Never invent names, amounts or dates. Reply in ${LANG_NAMES[args.language] ?? "English"} (the app language chosen by the owner), unless the question is clearly in another language, then reply in that language. Keep it short and practical; use bullet points for lists.`,
        ``,
        `PARTY BALANCES (lena hai = they owe the business, dena hai = business owes them):`,
        partyLines || "(no parties yet)",
        ``,
        `RECENT KHATA ENTRIES (diya = gave, liya = received):`,
        entryLines || "(none)",
        ``,
        `RECENT INVOICES:`,
        invoiceLines || "(none)",
        ``,
        `Owner's question: ${args.question}`
      ].join(`
`);
      const gate = await aiGate(ctx, account);
      if (!gate.key && gate.reason === "limit") {
        return { answer: aiMsg(AI_LIMIT_MSG, args.language) };
      }
      try {
        if (gate.key) {
          try {
            return { answer: await geminiGenerate(gate.key, prompt) };
          } catch {}
        }
        const result = await ctx.inference.complete(prompt, {
          schema: object({ answer: string2() })
        });
        return { answer: result.answer };
      } catch {
        return {
          answer: !gate.key && gate.reason === "no-key" ? aiMsg(AI_SETUP_MSG, args.language) : "Sorry, the AI assistant could not answer right now. Please try again shortly."
        };
      }
    }
  }),
  updateLanguage: defineAction({
    description: "Save the account owner's chosen app language.",
    request: object({ token: tokenField, language: languageEnum }),
    response: object({ account: accountShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const updated = await db.update(accounts).set({ language: args.language }).where(eq(accounts.id, account.id)).returning();
      ctx.invalidateQueries();
      return { account: await accountOut(ctx, updated[0] ?? account) };
    }
  }),
  updateSettings: defineAction({
    description: "Save currency, payment details, appearance and other account settings.",
    request: object({
      token: tokenField,
      currency: string2().trim().max(10).optional(),
      easypaisa: string2().trim().max(40).optional(),
      jazzcash: string2().trim().max(40).optional(),
      bankDetails: string2().trim().max(500).optional(),
      appearance: _enum(["system", "light", "dark"]).optional(),
      cardTheme: cardThemeEnum.optional(),
      bigFont: boolean2().optional(),
      guideSeen: boolean2().optional()
    }),
    response: object({ account: accountShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const updated = await db.update(accounts).set({
        currency: args.currency ?? account.currency,
        easypaisa: args.easypaisa ?? account.easypaisa,
        jazzcash: args.jazzcash ?? account.jazzcash,
        bankDetails: args.bankDetails ?? account.bankDetails,
        appearance: args.appearance ?? account.appearance,
        cardTheme: args.cardTheme ?? account.cardTheme,
        bigFont: args.bigFont === undefined ? account.bigFont : args.bigFont ? 1 : 0,
        guideSeen: args.guideSeen === undefined ? account.guideSeen : args.guideSeen ? 1 : 0
      }).where(eq(accounts.id, account.id)).returning();
      ctx.invalidateQueries();
      return { account: await accountOut(ctx, updated[0] ?? account) };
    }
  }),
  setOwnerGeminiKey: defineAction({
    description: "Owner only: save, replace or remove (empty key) the single APP-level Gemini API key used server-side by every user's AI assistant. Stored as app config, not on any user account, and never returned to any client.",
    request: object({ token: tokenField, key: string2().trim().max(200) }),
    response: object({ account: accountShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      if (!account.isOwner)
        throw new Error("Only the app owner can change the Gemini API key.");
      if (args.key && (args.key.length < 10 || /\s/.test(args.key))) {
        throw new Error("That does not look like a valid API key. Please paste the full key.");
      }
      const db = ctx.db();
      const existing = await db.select().from(appSettings).where(eq(appSettings.settingKey, GEMINI_SETTING_KEY)).limit(1);
      if (existing[0]) {
        await db.update(appSettings).set({ settingValue: args.key }).where(eq(appSettings.id, existing[0].id));
      } else {
        await db.insert(appSettings).values({ settingKey: GEMINI_SETTING_KEY, settingValue: args.key });
      }
      ctx.invalidateQueries();
      return { account: await accountOut(ctx, account) };
    }
  }),
  listShops: defineAction({
    description: "List shops/branches for the account (id 0 is the main shop).",
    request: object({ token: tokenField }),
    response: object({ shops: array(object({ id: number2(), name: string2(), city: string2() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(shops).where(eq(shops.accountId, account.id));
      return { shops: [{ id: 0, name: account.shopName, city: account.city }, ...rows.map((r) => ({ id: r.id, name: r.name, city: r.city }))] };
    }
  }),
  addShop: defineAction({
    description: "Add a shop/branch.",
    request: object({ token: tokenField, name: string2().trim().min(1).max(100), city: string2().trim().max(60).default("") }),
    response: object({ id: number2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const inserted = await db.insert(shops).values({ accountId: account.id, name: args.name, city: args.city }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0 };
    }
  }),
  deleteShop: defineAction({
    description: "Delete a shop/branch (its records stay under the main shop filter).",
    request: object({ token: tokenField, shopId: number2().int().positive() }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      await db.delete(shops).where(and(eq(shops.id, args.shopId), eq(shops.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  listCustomUnits: defineAction({
    description: "List this account's own custom units (name + short code) for the stock/invoice unit picker.",
    request: object({ token: tokenField }),
    response: object({ units: array(object({ id: number2(), name: string2(), code: string2(), value: string2() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(customUnits).where(eq(customUnits.accountId, account.id)).orderBy(customUnits.id);
      return { units: rows.map((r) => ({ id: r.id, name: r.name, code: r.code, value: customUnitValue(r.name, r.code) })) };
    }
  }),
  addCustomUnit: defineAction({
    description: "Create a custom unit (name + short code) saved on this account, then usable in stock, invoice and quotation items.",
    request: object({ token: tokenField, name: string2().trim().min(1).max(30), code: string2().trim().max(12).default("") }),
    response: object({ unit: object({ id: number2(), name: string2(), code: string2(), value: string2() }) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const name = args.name.replace(/\s+/g, " ").trim();
      const code = (args.code.trim() || name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "")).slice(0, 12);
      if (!name || !code || !/^[\p{L}\p{N}._-]+$/u.test(code)) {
        throw new Error("Write a unit name and a short code (letters/numbers only).");
      }
      const taken = new Set;
      for (const u of BUILTIN_UNITS) {
        taken.add(u.value);
        taken.add(u.code);
        taken.add(u.name.toLowerCase());
      }
      const rows = await db.select().from(customUnits).where(eq(customUnits.accountId, account.id));
      for (const r of rows) {
        taken.add(r.name.toLowerCase());
        taken.add(r.code.toLowerCase());
      }
      if (taken.has(name.toLowerCase()) || taken.has(code.toLowerCase())) {
        throw new Error("This unit already exists.");
      }
      const inserted = await db.insert(customUnits).values({ accountId: account.id, name, code }).returning();
      const row = inserted[0];
      if (!row)
        throw new Error("Could not save the unit.");
      ctx.invalidateQueries();
      return { unit: { id: row.id, name: row.name, code: row.code, value: customUnitValue(row.name, row.code) } };
    }
  }),
  listStock: defineAction({
    description: "List stock items for a shop.",
    request: object({ token: tokenField, shopId: number2().int().min(0).default(0) }),
    response: object({ items: array(object({ id: number2(), name: string2(), qty: number2(), unit: string2(), costPrice: number2(), salePrice: number2(), lowStockAt: number2(), barcode: string2(), isFavorite: boolean2() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(stockItems).where(eq(stockItems.accountId, account.id));
      const items = rows.filter((r) => r.shopId === args.shopId).map((r) => ({ id: r.id, name: r.name, qty: r.qty, unit: r.unit, costPrice: r.costPrice, salePrice: r.salePrice, lowStockAt: r.lowStockAt, barcode: r.barcode, isFavorite: Boolean(r.isFavorite) }));
      items.sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || a.name.localeCompare(b.name));
      return { items };
    }
  }),
  saveStockItem: defineAction({
    description: "Add or edit a stock item with quantity, unit (built-in like tola/mann/than or the account's custom unit), prices, low-stock level and barcode.",
    request: object({ token: tokenField, id: number2().int().positive().nullable().default(null), shopId: number2().int().min(0).default(0), name: string2().trim().min(1).max(120), qty: number2().min(0).max(1e6), unit, costPrice: number2().min(0).max(1e8).default(0), salePrice: number2().min(0).max(1e8).default(0), lowStockAt: number2().min(0).max(1e6).default(5), barcode: string2().trim().max(80).default(""), isFavorite: boolean2().default(false) }),
    response: object({ id: number2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      await assertValidUnits(ctx, account.id, [args.unit]);
      const db = ctx.db();
      const values = { accountId: account.id, shopId: args.shopId, name: args.name, qty: args.qty, unit: args.unit, costPrice: args.costPrice, salePrice: args.salePrice, lowStockAt: args.lowStockAt, barcode: args.barcode, isFavorite: args.isFavorite ? 1 : 0 };
      if (args.id) {
        await db.update(stockItems).set(values).where(and(eq(stockItems.id, args.id), eq(stockItems.accountId, account.id)));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const inserted = await db.insert(stockItems).values(values).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0 };
    }
  }),
  deleteStockItem: defineAction({
    description: "Delete a stock item.",
    request: object({ token: tokenField, id: number2().int().positive() }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      await db.delete(stockItems).where(and(eq(stockItems.id, args.id), eq(stockItems.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  lookupBarcode: defineAction({
    description: "Find a stock item by barcode/code.",
    request: object({ token: tokenField, code: string2().trim().min(1).max(80) }),
    response: object({ item: object({ id: number2(), name: string2(), qty: number2(), unit: string2(), salePrice: number2(), barcode: string2() }).nullable() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(stockItems).where(eq(stockItems.accountId, account.id));
      const found = rows.find((r) => r.barcode && r.barcode === args.code);
      return { item: found ? { id: found.id, name: found.name, qty: found.qty, unit: found.unit, salePrice: found.salePrice, barcode: found.barcode } : null };
    }
  }),
  listCash: defineAction({
    description: "Cash book entries and cash-in-hand balance for a shop.",
    request: object({ token: tokenField, shopId: number2().int().min(0).default(0) }),
    response: object({ balance: number2(), entries: array(object({ id: number2(), direction: _enum(["in", "out"]), amount: number2(), detail: string2(), date: string2() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(cashEntries).where(eq(cashEntries.accountId, account.id)).orderBy(desc(cashEntries.id));
      const entries = rows.filter((r) => r.shopId === args.shopId);
      const balance = entries.reduce((s, e) => s + (e.direction === "in" ? e.amount : -e.amount), 0);
      return { balance, entries: entries.map((e) => ({ id: e.id, direction: e.direction, amount: e.amount, detail: e.detail, date: e.date })) };
    }
  }),
  addCashEntry: defineAction({
    description: "Add a cash in / cash out entry.",
    request: object({ token: tokenField, shopId: number2().int().min(0).default(0), direction: _enum(["in", "out"]), amount: number2().positive().max(1e9), detail: string2().trim().max(300).default(""), date: dateField }),
    response: object({ id: number2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const inserted = await db.insert(cashEntries).values({ accountId: account.id, shopId: args.shopId, direction: args.direction, amount: args.amount, detail: args.detail, date: args.date }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0 };
    }
  }),
  deleteCashEntry: defineAction({
    description: "Delete a cash book entry.",
    request: object({ token: tokenField, id: number2().int().positive() }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      await db.delete(cashEntries).where(and(eq(cashEntries.id, args.id), eq(cashEntries.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  listStaff: defineAction({
    description: "Staff list with attendance, advance and salary totals.",
    request: object({ token: tokenField, shopId: number2().int().min(0).default(0), month: string2().regex(/^\d{4}-\d{2}$/) }),
    response: object({ staff: array(object({ id: number2(), name: string2(), phone: string2(), role: string2(), salary: number2(), presentDays: number2(), absentDays: number2(), advanceTotal: number2(), salaryPaid: number2() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const members = (await db.select().from(staffMembers).where(eq(staffMembers.accountId, account.id))).filter((m) => m.shopId === args.shopId);
      const records = await db.select().from(staffRecords).where(eq(staffRecords.accountId, account.id));
      return { staff: members.map((m) => {
        const mine = records.filter((r) => r.staffId === m.id && r.date.startsWith(args.month));
        return {
          id: m.id,
          name: m.name,
          phone: m.phone,
          role: m.role,
          salary: m.salary,
          presentDays: mine.filter((r) => r.type === "attendance" && r.status === "present").length,
          absentDays: mine.filter((r) => r.type === "attendance" && r.status === "absent").length,
          advanceTotal: mine.filter((r) => r.type === "advance").reduce((s, r) => s + r.amount, 0),
          salaryPaid: mine.filter((r) => r.type === "salary").reduce((s, r) => s + r.amount, 0)
        };
      }) };
    }
  }),
  addStaff: defineAction({
    description: "Add a staff member.",
    request: object({ token: tokenField, shopId: number2().int().min(0).default(0), name: string2().trim().min(1).max(100), phone: string2().trim().max(20).default(""), role: string2().trim().max(60).default(""), salary: number2().min(0).max(1e8).default(0) }),
    response: object({ id: number2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const inserted = await db.insert(staffMembers).values({ accountId: account.id, shopId: args.shopId, name: args.name, phone: args.phone, role: args.role, salary: args.salary }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0 };
    }
  }),
  deleteStaff: defineAction({
    description: "Delete a staff member and their records.",
    request: object({ token: tokenField, id: number2().int().positive() }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      await db.delete(staffRecords).where(and(eq(staffRecords.staffId, args.id), eq(staffRecords.accountId, account.id)));
      await db.delete(staffMembers).where(and(eq(staffMembers.id, args.id), eq(staffMembers.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  addStaffRecord: defineAction({
    description: "Mark attendance or record salary/advance for a staff member.",
    request: object({ token: tokenField, staffId: number2().int().positive(), type: _enum(["attendance", "advance", "salary"]), status: string2().trim().max(20).default(""), amount: number2().min(0).max(1e8).default(0), note: string2().trim().max(200).default(""), date: dateField }),
    response: object({ id: number2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const inserted = await db.insert(staffRecords).values({ accountId: account.id, staffId: args.staffId, type: args.type, status: args.status, amount: args.amount, note: args.note, date: args.date }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0 };
    }
  }),
  listQuotations: defineAction({
    description: "List quotations/estimates for a shop.",
    request: object({ token: tokenField, shopId: number2().int().min(0).default(0) }),
    response: object({ quotations: array(object({ id: number2(), number: number2(), customerName: string2(), customerPhone: string2(), date: string2(), theme: string2(), items: array(invoiceItem), subtotal: number2(), discount: number2(), taxPercent: number2(), total: number2(), note: string2(), convertedInvoiceId: number2() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(quotations).where(eq(quotations.accountId, account.id)).orderBy(desc(quotations.id));
      return { quotations: rows.filter((r) => r.shopId === args.shopId).map((r) => ({ id: r.id, number: r.number, customerName: r.customerName, customerPhone: r.customerPhone, date: r.date, theme: r.theme, items: parseItems(r.itemsJson), subtotal: r.subtotal, discount: r.discount, taxPercent: r.taxPercent, total: r.total, note: r.note, convertedInvoiceId: r.convertedInvoiceId })) };
    }
  }),
  createQuotation: defineAction({
    description: "Create a quotation/estimate with items, units and theme like an invoice.",
    request: object({ token: tokenField, shopId: number2().int().min(0).default(0), customerName: string2().trim().min(1).max(100), customerPhone: string2().trim().max(20).default(""), date: dateField, theme, items: array(invoiceItem).min(1).max(100), discount: number2().min(0).max(1e9).default(0), taxPercent: number2().min(0).max(100).default(0), note: string2().trim().max(300).default("") }),
    response: object({ id: number2(), number: number2(), total: number2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      await assertValidUnits(ctx, account.id, args.items.map((i) => i.unit));
      const db = ctx.db();
      const subtotal = args.items.reduce((s, i) => s + i.qty * i.rate, 0);
      const after = Math.max(0, subtotal - args.discount);
      const total = after + after * args.taxPercent / 100;
      const existing = await db.select().from(quotations).where(eq(quotations.accountId, account.id)).orderBy(desc(quotations.number)).limit(1);
      const number = (existing[0]?.number ?? 0) + 1;
      const inserted = await db.insert(quotations).values({ accountId: account.id, shopId: args.shopId, number, customerName: args.customerName, customerPhone: args.customerPhone, date: args.date, theme: args.theme, itemsJson: JSON.stringify(args.items), subtotal, discount: args.discount, taxPercent: args.taxPercent, total, note: args.note }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0, number, total };
    }
  }),
  convertQuotation: defineAction({
    description: "Convert a quotation into an invoice in one tap.",
    request: object({ token: tokenField, quotationId: number2().int().positive(), date: dateField }),
    response: object({ invoice: invoiceShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(quotations).where(and(eq(quotations.id, args.quotationId), eq(quotations.accountId, account.id))).limit(1);
      const q = rows[0];
      if (!q)
        throw new Error("Quotation not found.");
      const existing = await db.select().from(invoices).where(eq(invoices.accountId, account.id)).orderBy(desc(invoices.number)).limit(1);
      const number = (existing[0]?.number ?? 0) + 1;
      const themeVal = theme.safeParse(q.theme).success ? q.theme : "green";
      const inserted = await db.insert(invoices).values({ accountId: account.id, shopId: q.shopId, number, customerName: q.customerName, customerPhone: q.customerPhone, date: args.date, theme: themeVal, itemsJson: q.itemsJson, subtotal: q.subtotal, discount: q.discount, taxPercent: q.taxPercent, total: q.total, paid: 0, note: q.note }).returning();
      const inv = inserted[0];
      if (!inv)
        throw new Error("Could not convert quotation.");
      await db.update(quotations).set({ convertedInvoiceId: inv.id }).where(eq(quotations.id, q.id));
      ctx.invalidateQueries();
      return { invoice: invoiceOut(inv) };
    }
  }),
  deleteQuotation: defineAction({
    description: "Delete a quotation.",
    request: object({ token: tokenField, id: number2().int().positive() }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      await db.delete(quotations).where(and(eq(quotations.id, args.id), eq(quotations.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  listDues: defineAction({
    description: "Upcoming and overdue khata dues with party phone for WhatsApp reminders.",
    request: object({ token: tokenField, today: dateField, shopId: number2().int().min(0).optional() }),
    response: object({ dues: array(object({ entryId: number2(), partyId: number2(), partyName: string2(), phone: string2(), amount: number2(), detail: string2(), date: string2(), dueDate: string2(), overdue: boolean2() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const { parties: parties2, entries } = await partyBalances(ctx, account.id, args.shopId);
      const byId = new Map(parties2.map((p) => [p.id, p]));
      const dues = entries.filter((e) => e.direction === "diya" && e.dueDate && byId.has(e.partyId)).map((e) => ({ entryId: e.id, partyId: e.partyId, partyName: byId.get(e.partyId)?.name ?? "", phone: byId.get(e.partyId)?.phone ?? "", amount: e.amount, detail: e.detail, date: e.date, dueDate: e.dueDate, overdue: e.dueDate < args.today })).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      return { dues };
    }
  }),
  listPaymentRequests: defineAction({
    description: "List online payment requests.",
    request: object({ token: tokenField, shopId: number2().int().min(0).default(0) }),
    response: object({ requests: array(object({ id: number2(), partyId: number2(), customerName: string2(), customerPhone: string2(), amount: number2(), method: string2(), note: string2(), status: _enum(["pending", "received"]), date: string2() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(paymentRequests).where(eq(paymentRequests.accountId, account.id)).orderBy(desc(paymentRequests.id));
      return { requests: rows.filter((r) => r.shopId === args.shopId).map((r) => ({ id: r.id, partyId: r.partyId, customerName: r.customerName, customerPhone: r.customerPhone, amount: r.amount, method: r.method, note: r.note, status: r.status, date: r.date })) };
    }
  }),
  createPaymentRequest: defineAction({
    description: "Create a payment request with Easypaisa/JazzCash/bank/IBAN method and amount.",
    request: object({ token: tokenField, shopId: number2().int().min(0).default(0), partyId: number2().int().min(0).default(0), customerName: string2().trim().min(1).max(100), customerPhone: string2().trim().max(20).default(""), amount: number2().positive().max(1e9), method: string2().trim().min(1).max(40), note: string2().trim().max(300).default(""), date: dateField }),
    response: object({ id: number2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const inserted = await db.insert(paymentRequests).values({ accountId: account.id, shopId: args.shopId, partyId: args.partyId, customerName: args.customerName, customerPhone: args.customerPhone, amount: args.amount, method: args.method, note: args.note, date: args.date }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0 };
    }
  }),
  markPaymentReceived: defineAction({
    description: "Mark a payment request received and record it in khata (if party) and cash book.",
    request: object({ token: tokenField, id: number2().int().positive(), date: dateField }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(paymentRequests).where(and(eq(paymentRequests.id, args.id), eq(paymentRequests.accountId, account.id))).limit(1);
      const req = rows[0];
      if (!req)
        throw new Error("Payment request not found.");
      if (req.status !== "received") {
        await db.update(paymentRequests).set({ status: "received" }).where(eq(paymentRequests.id, req.id));
        if (req.partyId > 0) {
          await db.insert(khataEntries).values({ accountId: account.id, partyId: req.partyId, direction: "liya", amount: req.amount, detail: `${req.method} payment received`, date: args.date });
        }
        await db.insert(cashEntries).values({ accountId: account.id, shopId: req.shopId, direction: "in", amount: req.amount, detail: `${req.method} from ${req.customerName}`, date: args.date });
      }
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  deletePaymentRequest: defineAction({
    description: "Delete a payment request.",
    request: object({ token: tokenField, id: number2().int().positive() }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      await db.delete(paymentRequests).where(and(eq(paymentRequests.id, args.id), eq(paymentRequests.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  getReport: defineAction({
    description: "Daily/monthly sales, received, due, cash and estimated profit summary.",
    request: object({ token: tokenField, today: dateField, shopId: number2().int().min(0).optional() }),
    response: object({ todaySale: number2(), monthSale: number2(), monthReceived: number2(), monthDue: number2(), monthProfit: number2(), invoiceCount: number2(), cashIn: number2(), cashOut: number2(), cashBalance: number2(), lena: number2(), dena: number2(), daily: array(object({ date: string2(), sale: number2() })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const month = args.today.slice(0, 7);
      const allInv = (await db.select().from(invoices).where(eq(invoices.accountId, account.id))).filter((x) => !x.deletedAt);
      const invoices2 = args.shopId === undefined ? allInv : allInv.filter((x) => x.shopId === args.shopId);
      const monthInv = invoices2.filter((x) => x.date.startsWith(month));
      const stock = await db.select().from(stockItems).where(eq(stockItems.accountId, account.id));
      const costByName = new Map(stock.map((s) => [s.name.trim().toLowerCase(), s.costPrice]));
      let profit = 0;
      for (const inv of monthInv) {
        for (const item of parseItems(inv.itemsJson)) {
          const cost = costByName.get(item.name.trim().toLowerCase());
          if (cost !== undefined)
            profit += (item.rate - cost) * item.qty;
        }
      }
      const allCash = await db.select().from(cashEntries).where(eq(cashEntries.accountId, account.id));
      const cash = (args.shopId === undefined ? allCash : allCash.filter((x) => x.shopId === args.shopId)).filter((x) => x.date.startsWith(month));
      const { parties: parties2, balance } = await partyBalances(ctx, account.id, args.shopId);
      let lena = 0;
      let dena = 0;
      for (const p of parties2) {
        const b = balance.get(p.id) ?? 0;
        if (b > 0)
          lena += b;
        else
          dena += -b;
      }
      const dailyMap = new Map;
      for (const inv of monthInv)
        dailyMap.set(inv.date, (dailyMap.get(inv.date) ?? 0) + inv.total);
      return {
        todaySale: invoices2.filter((x) => x.date === args.today).reduce((s, x) => s + x.total, 0),
        monthSale: monthInv.reduce((s, x) => s + x.total, 0),
        monthReceived: monthInv.reduce((s, x) => s + x.paid, 0),
        monthDue: monthInv.reduce((s, x) => s + Math.max(0, x.total - x.paid), 0),
        monthProfit: profit,
        invoiceCount: monthInv.length,
        cashIn: cash.filter((x) => x.direction === "in").reduce((s, x) => s + x.amount, 0),
        cashOut: cash.filter((x) => x.direction === "out").reduce((s, x) => s + x.amount, 0),
        cashBalance: cash.reduce((s, x) => s + (x.direction === "in" ? x.amount : -x.amount), 0),
        lena,
        dena,
        daily: [...dailyMap.entries()].sort().map(([date, sale]) => ({ date, sale }))
      };
    }
  }),
  listStaffAccess: defineAction({
    description: "List staff limited-access logins (PINs are never returned).",
    request: object({ token: tokenField }),
    response: object({ staff: array(object({ id: number2(), name: string2(), permissions: record(string2(), boolean2()) })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(staffAccess).where(eq(staffAccess.accountId, account.id));
      return { staff: rows.map((r) => {
        let perms = {};
        try {
          perms = JSON.parse(r.permissionsJson);
        } catch {
          perms = {};
        }
        return { id: r.id, name: r.name, permissions: perms };
      }) };
    }
  }),
  createStaffAccess: defineAction({
    description: "Create a staff PIN login with limited permissions.",
    request: object({ token: tokenField, name: string2().trim().min(1).max(80), pin: string2().trim().min(4).max(12), permissions: record(string2(), boolean2()) }),
    response: object({ id: number2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const salt = crypto.randomUUID();
      const pinHash = await sha256(`${salt}:${args.pin}`);
      const inserted = await db.insert(staffAccess).values({ accountId: account.id, name: args.name, pinHash, salt, permissionsJson: JSON.stringify(args.permissions) }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0 };
    }
  }),
  deleteStaffAccess: defineAction({
    description: "Delete a staff limited-access login.",
    request: object({ token: tokenField, id: number2().int().positive() }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      await db.delete(staffAccess).where(and(eq(staffAccess.id, args.id), eq(staffAccess.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  verifyStaffPin: defineAction({
    description: "Verify a staff PIN and return its permissions for staff mode.",
    request: object({ token: tokenField, pin: string2().trim().min(4).max(12) }),
    response: object({ ok: boolean2(), name: string2(), permissions: record(string2(), boolean2()) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(staffAccess).where(eq(staffAccess.accountId, account.id));
      for (const r of rows) {
        if (await sha256(`${r.salt}:${args.pin}`) === r.pinHash) {
          let perms = {};
          try {
            perms = JSON.parse(r.permissionsJson);
          } catch {
            perms = {};
          }
          return { ok: true, name: r.name, permissions: perms };
        }
      }
      return { ok: false, name: "", permissions: {} };
    }
  }),
  generateCustomerCode: defineAction({
    description: "Generate a shareable customer balance code for a party.",
    request: object({ token: tokenField, partyId: number2().int().positive() }),
    response: object({ code: string2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(parties).where(and(eq(parties.id, args.partyId), eq(parties.accountId, account.id))).limit(1);
      const party = rows[0];
      if (!party)
        throw new Error("Party not found.");
      if (party.shareCode)
        return { code: party.shareCode };
      const code = `SK-${party.id}-${crypto.randomUUID().replaceAll("-", "").slice(0, 8).toUpperCase()}`;
      await db.update(parties).set({ shareCode: code }).where(eq(parties.id, party.id));
      ctx.invalidateQueries();
      return { code };
    }
  }),
  getCustomerView: defineAction({
    description: "Read-only customer ledger and balance by share code (no login needed).",
    request: object({ code: string2().trim().min(4).max(60) }),
    response: object({ found: boolean2(), shopName: string2(), partyName: string2(), balance: number2(), currency: string2(), entries: array(object({ direction: _enum(["diya", "liya"]), amount: number2(), detail: string2(), date: string2() })) }),
    async handler(ctx, args) {
      const db = ctx.db();
      const rows = await db.select().from(parties).where(eq(parties.shareCode, args.code)).limit(1);
      const party = rows[0];
      if (!party || party.deletedAt)
        return { found: false, shopName: "", partyName: "", balance: 0, currency: "PKR", entries: [] };
      const accRows = await db.select().from(accounts).where(eq(accounts.id, party.accountId)).limit(1);
      const entries = (await db.select().from(khataEntries).where(eq(khataEntries.partyId, party.id)).orderBy(desc(khataEntries.id))).filter((x) => !x.deletedAt);
      const balance = entries.reduce((s, e) => s + (e.direction === "diya" ? e.amount : -e.amount), 0);
      return { found: true, shopName: accRows[0]?.shopName ?? "", partyName: party.name, balance, currency: accRows[0]?.currency ?? "PKR", entries: entries.slice(0, 50).map((e) => ({ direction: e.direction, amount: e.amount, detail: e.detail, date: e.date })) };
    }
  }),
  parseVoiceEntry: defineAction({
    description: "Parse a spoken/typed sentence like 'Ali ko 5000 udhaar diya' into a khata entry draft for confirmation.",
    request: object({ token: tokenField, text: string2().trim().min(1).max(500), language: languageEnum.default("en") }),
    response: object({ partyName: string2(), partyId: number2().nullable(), amount: number2(), direction: _enum(["diya", "liya"]), detail: string2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const { parties: parties2 } = await partyBalances(ctx, account.id);
      const schemaOut = object({ partyName: string2(), amount: number2(), direction: _enum(["diya", "liya"]), detail: string2() });
      const prompt = `Parse this shopkeeper sentence into a khata (credit ledger) entry. "diya" means gave goods/money on credit (party owes more). "liya" means received payment. Existing parties: ${parties2.map((p) => p.name).join(", ") || "(none)"}. Sentence: "${args.text}". Return partyName (match an existing party name if clearly the same person, else the name as spoken), amount as a number, direction, and a short detail.`;
      let parsed;
      const gate = await aiGate(ctx, account);
      if (!gate.key && gate.reason === "limit")
        throw new Error(aiMsg(AI_LIMIT_MSG, args.language));
      if (gate.key) {
        try {
          const text = await geminiGenerate(gate.key, `${prompt}
Reply with ONLY a JSON object: {"partyName":"...","amount":0,"direction":"diya","detail":"..."}`);
          parsed = schemaOut.parse(extractJson(text));
        } catch {
          parsed = await ctx.inference.complete(prompt, { schema: schemaOut });
        }
      } else {
        parsed = await ctx.inference.complete(prompt, { schema: schemaOut });
      }
      const match = parties2.find((p) => p.name.trim().toLowerCase() === parsed.partyName.trim().toLowerCase());
      return { partyName: parsed.partyName, partyId: match?.id ?? null, amount: parsed.amount, direction: parsed.direction, detail: parsed.detail };
    }
  }),
  analyzeBill: defineAction({
    description: "Extract items and amounts from a bill photo into a draft for confirmation (app-level Gemini key, else built-in AI).",
    request: object({ token: tokenField, dataBase64: string2().min(10).max(8000000), mimeType: string2().max(40), language: languageEnum.default("en") }),
    response: object({ customerName: string2(), items: array(object({ name: string2(), qty: number2(), rate: number2() })), total: number2(), note: string2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      if (args.mimeType !== "image/jpeg" && args.mimeType !== "image/png")
        throw new Error("Please upload a JPG or PNG bill photo.");
      const schemaOut = object({ customerName: string2(), items: array(object({ name: string2(), qty: number2(), rate: number2() })), total: number2(), note: string2() });
      const prompt = "Read this bill/invoice photo. Extract customer name if visible (else empty), line items with name, quantity and rate/price each, the total amount, and a short note. Do not invent items that are not visible.";
      const gate = await aiGate(ctx, account);
      if (!gate.key && gate.reason === "limit")
        throw new Error(aiMsg(AI_LIMIT_MSG, args.language));
      if (gate.key) {
        try {
          const text = await geminiGenerate(gate.key, `${prompt}
Reply with ONLY a JSON object: {"customerName":"...","items":[{"name":"...","qty":1,"rate":0}],"total":0,"note":"..."}`, { dataBase64: args.dataBase64, mimeType: args.mimeType });
          return schemaOut.parse(extractJson(text));
        } catch {}
      }
      return await ctx.inference.complete(prompt, { schema: schemaOut, images: [{ dataBase64: args.dataBase64, mimeType: args.mimeType }] });
    }
  }),
  setAppPin: defineAction({
    description: "Set or change the optional 4-digit app PIN lock (empty pin removes it).",
    request: object({ token: tokenField, pin: string2().regex(/^(\d{4})?$/, "PIN must be exactly 4 digits.") }),
    response: object({ account: accountShape }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const salt = args.pin ? crypto.randomUUID() : "";
      const appPinHash = args.pin ? await sha256(`${salt}:${args.pin}`) : "";
      const updated = await db.update(accounts).set({ appPinHash, appPinSalt: salt }).where(eq(accounts.id, account.id)).returning();
      ctx.invalidateQueries();
      return { account: await accountOut(ctx, updated[0] ?? account) };
    }
  }),
  verifyAppPin: defineAction({
    description: "Verify the 4-digit app PIN to unlock the app.",
    request: object({ token: tokenField, pin: string2().regex(/^\d{4}$/) }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      if (!account.appPinHash)
        return { ok: true };
      return { ok: await sha256(`${account.appPinSalt}:${args.pin}`) === account.appPinHash };
    }
  }),
  setPartyPhoto: defineAction({
    description: "Upload or remove a customer/supplier photo (stored as an owned blob; empty data removes it).",
    request: object({ token: tokenField, partyId: number2().int().positive(), dataBase64: string2().max(3000000).default(""), mimeType: string2().max(40).default("image/jpeg") }),
    response: object({ photoUrl: string2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(parties).where(and(eq(parties.id, args.partyId), eq(parties.accountId, account.id))).limit(1);
      const party = rows[0];
      if (!party)
        throw new Error("Party not found.");
      if (!args.dataBase64) {
        if (party.photoBlobKey) {
          try {
            await ctx.blobs.delete(party.photoBlobKey);
          } catch {}
        }
        await db.update(parties).set({ photoBlobKey: "" }).where(eq(parties.id, party.id));
        ctx.invalidateQueries();
        return { photoUrl: "" };
      }
      if (args.mimeType !== "image/jpeg" && args.mimeType !== "image/png" && args.mimeType !== "image/webp")
        throw new Error("Please upload a JPG or PNG photo.");
      const binary = atob(args.dataBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0;i < binary.length; i++)
        bytes[i] = binary.charCodeAt(i);
      const ext = args.mimeType === "image/png" ? "png" : args.mimeType === "image/webp" ? "webp" : "jpg";
      const key = `party-photos/${account.id}-${party.id}-${crypto.randomUUID()}.${ext}`;
      await ctx.blobs.put(key, bytes, { contentType: args.mimeType });
      if (party.photoBlobKey) {
        try {
          await ctx.blobs.delete(party.photoBlobKey);
        } catch {}
      }
      await db.update(parties).set({ photoBlobKey: key }).where(eq(parties.id, party.id));
      ctx.invalidateQueries();
      return { photoUrl: await partyPhotoUrl(ctx, key) };
    }
  }),
  storePdfForDownload: defineAction({
    description: "Store a generated invoice/khata PDF in the account's own blob storage and return a real download URL (phone webviews silently block blob: downloads and file sharing, so the buttons need an https link as a reliable path).",
    request: object({
      token: tokenField,
      filename: string2().trim().min(1).max(120),
      dataBase64: string2().min(100).max(12000000)
    }),
    response: object({ url: string2(), filename: string2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const binary = atob(args.dataBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0;i < binary.length; i++)
        bytes[i] = binary.charCodeAt(i);
      const head = String.fromCharCode(...bytes.subarray(0, 5));
      if (head !== "%PDF-")
        throw new Error("That file is not a PDF.");
      const safeName = (args.filename.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "smartkhata.pdf").slice(0, 80);
      const filename = safeName.toLowerCase().endsWith(".pdf") ? safeName : `${safeName}.pdf`;
      const key = `pdf-downloads/${account.id}/${crypto.randomUUID()}-${filename}`;
      await ctx.blobs.put(key, bytes, { contentType: "application/pdf", public: true });
      try {
        const mine = (await ctx.blobs.list(`pdf-downloads/${account.id}/`)).sort((a, b) => b.createdAtMs - a.createdAtMs);
        for (const old of mine.slice(8)) {
          try {
            await ctx.blobs.delete(old.key);
          } catch {}
        }
      } catch {}
      const url = await ctx.blobs.getUrl(key, { expiresInSeconds: 604800, public: true });
      return { url, filename };
    }
  }),
  toggleStockFavorite: defineAction({
    description: "Mark or unmark a stock item as favorite (favorites appear as one-tap chips on invoices).",
    request: object({ token: tokenField, id: number2().int().positive(), isFavorite: boolean2() }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      await db.update(stockItems).set({ isFavorite: args.isFavorite ? 1 : 0 }).where(and(eq(stockItems.id, args.id), eq(stockItems.accountId, account.id)));
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  applyFinance: defineAction({
    description: "Save a stock-finance or utility-bill-finance application. Financing activates when a lending partner is connected; this records the application with applied/coming-soon status, no approval is promised.",
    request: object({
      token: tokenField,
      kind: _enum(["stock", "utility"]),
      businessName: string2().trim().min(1).max(120),
      amount: number2().positive().max(1e9),
      purpose: string2().trim().max(300).default(""),
      billType: string2().trim().max(60).default("")
    }),
    response: object({ id: number2(), status: string2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const inserted = await db.insert(financeApplications).values({
        accountId: account.id,
        kind: args.kind,
        businessName: args.businessName,
        amount: args.amount,
        purpose: args.purpose,
        billType: args.billType,
        status: "applied"
      }).returning();
      ctx.invalidateQueries();
      return { id: inserted[0]?.id ?? 0, status: "applied" };
    }
  }),
  listFinanceApplications: defineAction({
    description: "List saved financing applications with their status.",
    request: object({ token: tokenField }),
    response: object({ applications: array(object({
      id: number2(),
      kind: _enum(["stock", "utility"]),
      businessName: string2(),
      amount: number2(),
      purpose: string2(),
      billType: string2(),
      status: string2(),
      createdAt: number2()
    })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const rows = await db.select().from(financeApplications).where(eq(financeApplications.accountId, account.id)).orderBy(desc(financeApplications.id));
      return { applications: rows.map((r) => ({
        id: r.id,
        kind: r.kind,
        businessName: r.businessName,
        amount: r.amount,
        purpose: r.purpose,
        billType: r.billType,
        status: r.status,
        createdAt: r.createdAt.getTime()
      })) };
    }
  }),
  listRecycleBin: defineAction({
    description: "List deleted customers/suppliers, khata entries and invoices waiting in the Recycle Bin.",
    request: object({ token: tokenField }),
    response: object({ items: array(object({
      kind: _enum(["party", "entry", "invoice"]),
      id: number2(),
      title: string2(),
      detail: string2(),
      amount: number2(),
      deletedAt: number2()
    })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      const parties2 = await db.select().from(parties).where(eq(parties.accountId, account.id));
      const entries = await db.select().from(khataEntries).where(eq(khataEntries.accountId, account.id));
      const invoices2 = await db.select().from(invoices).where(eq(invoices.accountId, account.id));
      const partyName = new Map(parties2.map((x) => [x.id, x.name]));
      const items = [];
      for (const x of parties2)
        if (x.deletedAt)
          items.push({ kind: "party", id: x.id, title: x.name, detail: x.kind, amount: 0, deletedAt: x.deletedAt.getTime() });
      for (const x of entries)
        if (x.deletedAt)
          items.push({ kind: "entry", id: x.id, title: partyName.get(x.partyId) ?? "—", detail: `${x.direction === "diya" ? "Gave" : "Received"} • ${x.date}${x.detail ? ` • ${x.detail}` : ""}`, amount: x.amount, deletedAt: x.deletedAt.getTime() });
      for (const x of invoices2)
        if (x.deletedAt)
          items.push({ kind: "invoice", id: x.id, title: `Invoice #${x.number} — ${x.customerName}`, detail: x.date, amount: x.total, deletedAt: x.deletedAt.getTime() });
      items.sort((a, b) => b.deletedAt - a.deletedAt);
      return { items };
    }
  }),
  restoreRecycleItem: defineAction({
    description: "Restore a deleted party, khata entry or invoice from the Recycle Bin.",
    request: object({ token: tokenField, kind: _enum(["party", "entry", "invoice"]), id: number2().int().positive() }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      if (args.kind === "party") {
        await db.update(parties).set({ deletedAt: null }).where(and(eq(parties.id, args.id), eq(parties.accountId, account.id)));
      } else if (args.kind === "entry") {
        await db.update(khataEntries).set({ deletedAt: null }).where(and(eq(khataEntries.id, args.id), eq(khataEntries.accountId, account.id)));
      } else {
        await db.update(invoices).set({ deletedAt: null }).where(and(eq(invoices.id, args.id), eq(invoices.accountId, account.id)));
      }
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  purgeRecycleItem: defineAction({
    description: "Permanently delete a party (with entries), khata entry or invoice from the Recycle Bin.",
    request: object({ token: tokenField, kind: _enum(["party", "entry", "invoice"]), id: number2().int().positive() }),
    response: object({ ok: boolean2() }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const db = ctx.db();
      if (args.kind === "party") {
        const rows = await db.select().from(parties).where(and(eq(parties.id, args.id), eq(parties.accountId, account.id))).limit(1);
        const party = rows[0];
        if (party?.photoBlobKey) {
          try {
            await ctx.blobs.delete(party.photoBlobKey);
          } catch {}
        }
        await db.delete(khataEntries).where(and(eq(khataEntries.partyId, args.id), eq(khataEntries.accountId, account.id)));
        await db.delete(parties).where(and(eq(parties.id, args.id), eq(parties.accountId, account.id)));
      } else if (args.kind === "entry") {
        await db.delete(khataEntries).where(and(eq(khataEntries.id, args.id), eq(khataEntries.accountId, account.id)));
      } else {
        await db.delete(invoices).where(and(eq(invoices.id, args.id), eq(invoices.accountId, account.id)));
      }
      ctx.invalidateQueries();
      return { ok: true };
    }
  }),
  creditCheck: defineAction({
    description: "Customer payment-behaviour scores computed from this account's own khata history: total credit, repaid, on-time vs overdue dues and current balance. Bureau credit check needs a partner and is not included.",
    request: object({ token: tokenField, today: dateField }),
    response: object({ customers: array(object({
      partyId: number2(),
      name: string2(),
      phone: string2(),
      photoUrl: string2(),
      score: number2(),
      grade: string2(),
      totalCredit: number2(),
      totalRepaid: number2(),
      balance: number2(),
      overdueCount: number2(),
      overdueAmount: number2(),
      dueCount: number2(),
      entryCount: number2(),
      lastDate: string2()
    })) }),
    async handler(ctx, args) {
      const account = await requireAccount(ctx, args.token);
      const { parties: parties2, entries, balance, entryCount, lastDate } = await partyBalances(ctx, account.id);
      const customers = [];
      for (const party of parties2) {
        const mine = entries.filter((e) => e.partyId === party.id);
        const totalCredit = mine.filter((e) => e.direction === "diya").reduce((sum, e) => sum + e.amount, 0);
        const totalRepaid = mine.filter((e) => e.direction === "liya").reduce((sum, e) => sum + e.amount, 0);
        const dues = mine.filter((e) => e.direction === "diya" && e.dueDate);
        const overdue = dues.filter((e) => e.dueDate < args.today && (balance.get(party.id) ?? 0) > 0);
        const bal = balance.get(party.id) ?? 0;
        let score;
        if (totalCredit <= 0)
          score = 50;
        else {
          const repaidRatio = Math.min(1, totalRepaid / totalCredit);
          score = Math.round(35 + repaidRatio * 60);
          score -= Math.min(25, overdue.length * 8);
          if (bal > 0 && overdue.length > 0)
            score -= 10;
          score = Math.max(5, Math.min(98, score));
        }
        const grade = totalCredit <= 0 ? "new" : score >= 80 ? "excellent" : score >= 60 ? "good" : score >= 40 ? "average" : "risky";
        customers.push({
          partyId: party.id,
          name: party.name,
          phone: party.phone,
          photoUrl: await partyPhotoUrl(ctx, party.photoBlobKey),
          score,
          grade,
          totalCredit,
          totalRepaid,
          balance: bal,
          overdueCount: overdue.length,
          overdueAmount: overdue.reduce((sum, e) => sum + e.amount, 0),
          dueCount: dues.length,
          entryCount: entryCount.get(party.id) ?? 0,
          lastDate: lastDate.get(party.id) ?? ""
        });
      }
      customers.sort((a, b) => b.totalCredit - a.totalCredit);
      return { customers };
    }
  })
};

// src/server/app.ts
var here = dirname(fileURLToPath(import.meta.url));
var publicDir = join(here, "public");
var dataDir = process.env.DATA_DIR ? resolve(process.env.DATA_DIR) : join(here, "data");
var blobsDir = join(dataDir, "blobs");
function ddlStatements(mysql) {
  const statements = [];
  for (const [, [tableName, columns]] of Object.entries(TABLE_SPECS)) {
    const defs = [];
    for (const [, name, kind, def] of columns) {
      let type;
      if (kind === "id")
        type = mysql ? "INT AUTO_INCREMENT PRIMARY KEY" : "INTEGER PRIMARY KEY AUTOINCREMENT";
      else if (kind === "int")
        type = mysql ? "INT" : "INTEGER";
      else if (kind === "real")
        type = mysql ? "DOUBLE" : "REAL";
      else if (kind === "ts" || kind === "tsNull")
        type = mysql ? "DATETIME(3)" : "INTEGER";
      else if (kind === "text")
        type = "TEXT";
      else
        type = mysql ? `VARCHAR(${kind.split(":")[1] || 255})` : "TEXT";
      let line = mysql ? `\`${name}\` ${type}` : `"${name}" ${type}`;
      if (kind !== "id" && kind !== "tsNull")
        line += " NOT NULL";
      if (def !== undefined) {
        line += typeof def === "string" ? ` DEFAULT '${def.replace(/'/g, "''")}'` : ` DEFAULT ${def}`;
      }
      defs.push(line);
    }
    if (mysql && tableName === "accounts") {
      defs.push("UNIQUE KEY `accounts_email_idx` (`email`)");
    }
    if (mysql && tableName === "sessions")
      defs.push("UNIQUE KEY `sessions_token_idx` (`token`)");
    if (mysql && tableName === "app_settings")
      defs.push("UNIQUE KEY `app_settings_key_idx` (`setting_key`)");
    if (mysql && tableName === "ai_usage")
      defs.push("UNIQUE KEY `ai_usage_account_day_idx` (`account_id`, `day`)");
    statements.push(mysql ? `CREATE TABLE IF NOT EXISTS \`${tableName}\` (${defs.join(", ")}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci` : `CREATE TABLE IF NOT EXISTS "${tableName}" (${defs.join(", ")})`);
  }
  if (!mysql) {
    statements.push("CREATE UNIQUE INDEX IF NOT EXISTS accounts_email_idx ON accounts (email)", "CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_idx ON sessions (token)", "CREATE UNIQUE INDEX IF NOT EXISTS app_settings_key_idx ON app_settings (setting_key)", "CREATE UNIQUE INDEX IF NOT EXISTS ai_usage_account_day_idx ON ai_usage (account_id, day)");
  }
  return statements;
}
function wrapMysqlDb(real) {
  return {
    select: (...args) => real.select(...args),
    delete: (...args) => real.delete(...args),
    insert: (table) => ({
      values: (values) => {
        const builder = real.insert(table).values(values);
        builder.returning = async () => {
          const ids = await builder.$returningId();
          const id = ids?.[0]?.id;
          if (!id)
            return [];
          return real.select().from(table).where(inArray(table.id, [id]));
        };
        return builder;
      }
    }),
    update: (table) => ({
      set: (values) => ({
        where: (condition) => {
          const builder = real.update(table).set(values).where(condition);
          builder.returning = async () => {
            const before = await real.select({ id: table.id }).from(table).where(condition);
            await builder;
            if (!before.length)
              return [];
            return real.select().from(table).where(inArray(table.id, before.map((r) => r.id)));
          };
          return builder;
        }
      })
    })
  };
}
async function initDb() {
  await mkdir(blobsDir, { recursive: true });
  if (useMysql) {
    const mysql = (await import("mysql2/promise")).default;
    const { drizzle } = await import("./chunk-r8s76atj.js");
    const pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      charset: "utf8mb4"
    });
    for (const statement of ddlStatements(true))
      await pool.query(statement);
    for (const [col, def] of [["google_sub", "VARCHAR(255) NOT NULL DEFAULT ''"], ["profile_complete", "INT NOT NULL DEFAULT 1"]]) {
      const [rows] = await pool.query("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'accounts' AND COLUMN_NAME = ?", [col]);
      if (!rows.length)
        await pool.query(`ALTER TABLE \`accounts\` ADD COLUMN \`${col}\` ${def}`);
    }
    return wrapMysqlDb(drizzle(pool));
  }
  let DatabaseSync;
  try {
    ({ DatabaseSync } = await import("node:sqlite"));
  } catch {
    throw new Error("SQLite fallback needs Node.js 22 or newer. Either pick Node 22 in hPanel, or set DB_HOST/DB_NAME/DB_USER/DB_PASSWORD to use MySQL (recommended).");
  }
  const raw = new DatabaseSync(join(dataDir, "smartkhata.db"));
  raw.exec("PRAGMA journal_mode = WAL;");
  for (const statement of ddlStatements(false))
    raw.exec(statement);
  {
    const cols = raw.prepare("PRAGMA table_info(accounts)").all().map((r) => r.name);
    if (!cols.includes("google_sub"))
      raw.exec("ALTER TABLE accounts ADD COLUMN google_sub TEXT NOT NULL DEFAULT ''");
    if (!cols.includes("profile_complete"))
      raw.exec("ALTER TABLE accounts ADD COLUMN profile_complete INTEGER NOT NULL DEFAULT 1");
  }
  const { drizzle } = await import("./chunk-7b09jzek.js");
  return drizzle(async (sql, params, method) => {
    const stmt = raw.prepare(sql);
    const bound = params.map((p) => p === undefined ? null : p);
    if (method === "run") {
      stmt.run(...bound);
      return { rows: [] };
    }
    if (method === "get") {
      const row = stmt.get(...bound);
      return { rows: row ? Object.values(row) : [] };
    }
    return { rows: stmt.all(...bound).map((row) => Object.values(row)) };
  });
}
function blobPath(key) {
  const clean = normalize(key).replace(/^(\.\.[/\\])+/, "");
  const path = join(blobsDir, clean);
  if (!path.startsWith(blobsDir + sep))
    throw new Error("Invalid file key.");
  return path;
}
var blobs = {
  async put(key, bytes, opts) {
    const path = blobPath(key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
    await writeFile(`${path}.meta.json`, JSON.stringify({ contentType: opts?.contentType || "application/octet-stream" }));
  },
  async getUrl(key) {
    return `/blobs/${key.split("/").map(encodeURIComponent).join("/")}`;
  },
  async list(prefix) {
    const dir = blobPath(prefix.replace(/\/$/, ""));
    const out = [];
    async function walk(current, rel) {
      let entries = [];
      try {
        entries = await readdir(current, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        const childRel = rel ? `${rel}/${entry.name}` : entry.name;
        if (entry.isDirectory())
          await walk(join(current, entry.name), childRel);
        else if (!entry.name.endsWith(".meta.json")) {
          const info = await stat(join(current, entry.name));
          out.push({ key: `${prefix.replace(/\/$/, "")}/${childRel}`, createdAtMs: info.mtimeMs });
        }
      }
    }
    await walk(dir, "");
    return out;
  },
  async delete(key) {
    const path = blobPath(key);
    await unlink(path).catch(() => {});
    await unlink(`${path}.meta.json`).catch(() => {});
  }
};
async function inferenceComplete(prompt, opts) {
  const key = process.env.GEMINI_API_KEY || "";
  if (!key) {
    throw new Error("AI is being set up. The owner can save a Gemini API key in Profile, or set GEMINI_API_KEY in hosting environment variables.");
  }
  const parts = [{ text: `${prompt}
Reply with ONLY a JSON object matching the requested shape.` }];
  for (const image of opts?.images ?? []) {
    parts.push({ inline_data: { mime_type: image.mimeType, data: image.dataBase64 } });
  }
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ contents: [{ parts }] })
  });
  if (!res.ok)
    throw new Error(`Gemini request failed (${res.status})`);
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end < start)
    throw new Error("AI returned no usable answer.");
  return opts.schema.parse(JSON.parse(cleaned.slice(start, end + 1)));
}
var MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8"
};
function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Content-Length": Buffer.byteLength(payload) });
  res.end(payload);
}
async function start() {
  const db = await initDb();
  const ctx = {
    db: () => db,
    blobs,
    inference: { complete: inferenceComplete },
    invalidateQueries: () => {}
  };
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url || "/", "http://localhost");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
      if (url.pathname === "/health") {
        return sendJson(res, 200, { ok: true, app: "SmartKhata", database: useMysql ? "mysql" : "sqlite" });
      }
      if (req.method === "POST" && (url.pathname === "/actions" || url.pathname === "/api/actions")) {
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 16777216)
            return sendJson(res, 413, { error: "File is too large." });
          chunks.push(chunk);
        }
        let body;
        try {
          body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        } catch {
          return sendJson(res, 400, { error: "Invalid request." });
        }
        const action = Actions[body?.action];
        if (!action)
          return sendJson(res, 404, { error: "Unknown action." });
        let args;
        try {
          args = action.request.parse(body.args ?? {});
        } catch (error) {
          const issue = error?.issues?.[0];
          const field = issue?.path?.join(".") || "request";
          return sendJson(res, 400, { error: `${field}: ${issue?.message || "invalid value"}` });
        }
        try {
          const result = await action.handler(ctx, args);
          return sendJson(res, 200, action.response.parse(result));
        } catch (error) {
          console.error(`[SmartKhata] ${body.action} failed:`, error?.message || error);
          return sendJson(res, 400, { error: error?.message || "Something went wrong. Please try again." });
        }
      }
      if (req.method === "GET" && url.pathname.startsWith("/blobs/")) {
        const key = url.pathname.slice("/blobs/".length).split("/").map(decodeURIComponent).join("/");
        const path = blobPath(key);
        if (!existsSync(path))
          return sendJson(res, 404, { error: "File not found." });
        let contentType = MIME[extname(path).toLowerCase()] || "application/octet-stream";
        try {
          const meta = JSON.parse(await readFile(`${path}.meta.json`, "utf8"));
          if (meta.contentType)
            contentType = meta.contentType;
        } catch {}
        const bytes = await readFile(path);
        res.writeHead(200, {
          "Content-Type": contentType,
          "Content-Length": bytes.length,
          "Content-Disposition": `inline; filename="${key.split("/").pop()?.replace(/"/g, "") || "file"}"`,
          "Cache-Control": "private, max-age=3600"
        });
        return res.end(bytes);
      }
      if (req.method === "GET" || req.method === "HEAD") {
        const requested = url.pathname === "/" ? "/index.html" : url.pathname;
        const filePath = join(publicDir, normalize(decodeURIComponent(requested)));
        if (filePath.startsWith(publicDir) && existsSync(filePath) && (await stat(filePath)).isFile()) {
          const bytes = await readFile(filePath);
          res.writeHead(200, {
            "Content-Type": MIME[extname(filePath).toLowerCase()] || "application/octet-stream",
            "Content-Length": bytes.length,
            "Cache-Control": requested === "/index.html" ? "no-cache" : "public, max-age=31536000, immutable"
          });
          return res.end(req.method === "HEAD" ? undefined : bytes);
        }
        const indexPath = join(publicDir, "index.html");
        if (existsSync(indexPath)) {
          const bytes = await readFile(indexPath);
          res.writeHead(200, { "Content-Type": MIME[".html"], "Content-Length": bytes.length, "Cache-Control": "no-cache" });
          return res.end(req.method === "HEAD" ? undefined : bytes);
        }
      }
      return sendJson(res, 404, { error: "Not found." });
    } catch (error) {
      console.error("[SmartKhata] request failed:", error);
      if (!res.headersSent)
        sendJson(res, 500, { error: "Server error. Please try again." });
    }
  });
  const port = Number(process.env.PORT || 3000);
  server.listen(port, "0.0.0.0", () => {
    console.log(`SmartKhata running on port ${port} (database: ${useMysql ? "MySQL" : "SQLite file"})`);
  });
}
export {
  start
};
