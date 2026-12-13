#!/usr/bin/env node
// Generated from src/ by scripts/bundle.mjs (npm run build). Do not edit.
import { createRequire as __aikyuRequire } from "node:module";
const require = __aikyuRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/yaml/dist/nodes/identity.js
var require_identity = __commonJS({
  "node_modules/yaml/dist/nodes/identity.js"(exports) {
    "use strict";
    var ALIAS = Symbol.for("yaml.alias");
    var DOC = Symbol.for("yaml.document");
    var MAP = Symbol.for("yaml.map");
    var PAIR = Symbol.for("yaml.pair");
    var SCALAR = Symbol.for("yaml.scalar");
    var SEQ = Symbol.for("yaml.seq");
    var NODE_TYPE = Symbol.for("yaml.node.type");
    var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
    var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
    var isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
    var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
    var isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
    var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
    function isCollection(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case MAP:
          case SEQ:
            return true;
        }
      return false;
    }
    function isNode(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case ALIAS:
          case MAP:
          case SCALAR:
          case SEQ:
            return true;
        }
      return false;
    }
    var hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;
    exports.ALIAS = ALIAS;
    exports.DOC = DOC;
    exports.MAP = MAP;
    exports.NODE_TYPE = NODE_TYPE;
    exports.PAIR = PAIR;
    exports.SCALAR = SCALAR;
    exports.SEQ = SEQ;
    exports.hasAnchor = hasAnchor;
    exports.isAlias = isAlias;
    exports.isCollection = isCollection;
    exports.isDocument = isDocument;
    exports.isMap = isMap;
    exports.isNode = isNode;
    exports.isPair = isPair;
    exports.isScalar = isScalar;
    exports.isSeq = isSeq;
  }
});

// node_modules/yaml/dist/visit.js
var require_visit = __commonJS({
  "node_modules/yaml/dist/visit.js"(exports) {
    "use strict";
    var identity = require_identity();
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove node");
    function visit(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        visit_(null, node, visitor_, Object.freeze([]));
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    function visit_(key, node, visitor, path) {
      const ctrl = callVisitor(key, node, visitor, path);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visit_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = visit_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = visit_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = visit_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    async function visitAsync(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        await visitAsync_(null, node, visitor_, Object.freeze([]));
    }
    visitAsync.BREAK = BREAK;
    visitAsync.SKIP = SKIP;
    visitAsync.REMOVE = REMOVE;
    async function visitAsync_(key, node, visitor, path) {
      const ctrl = await callVisitor(key, node, visitor, path);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visitAsync_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = await visitAsync_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = await visitAsync_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = await visitAsync_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    function initVisitor(visitor) {
      if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
        return Object.assign({
          Alias: visitor.Node,
          Map: visitor.Node,
          Scalar: visitor.Node,
          Seq: visitor.Node
        }, visitor.Value && {
          Map: visitor.Value,
          Scalar: visitor.Value,
          Seq: visitor.Value
        }, visitor.Collection && {
          Map: visitor.Collection,
          Seq: visitor.Collection
        }, visitor);
      }
      return visitor;
    }
    function callVisitor(key, node, visitor, path) {
      if (typeof visitor === "function")
        return visitor(key, node, path);
      if (identity.isMap(node))
        return visitor.Map?.(key, node, path);
      if (identity.isSeq(node))
        return visitor.Seq?.(key, node, path);
      if (identity.isPair(node))
        return visitor.Pair?.(key, node, path);
      if (identity.isScalar(node))
        return visitor.Scalar?.(key, node, path);
      if (identity.isAlias(node))
        return visitor.Alias?.(key, node, path);
      return void 0;
    }
    function replaceNode(key, path, node) {
      const parent = path[path.length - 1];
      if (identity.isCollection(parent)) {
        parent.items[key] = node;
      } else if (identity.isPair(parent)) {
        if (key === "key")
          parent.key = node;
        else
          parent.value = node;
      } else if (identity.isDocument(parent)) {
        parent.contents = node;
      } else {
        const pt = identity.isAlias(parent) ? "alias" : "scalar";
        throw new Error(`Cannot replace node with ${pt} parent`);
      }
    }
    exports.visit = visit;
    exports.visitAsync = visitAsync;
  }
});

// node_modules/yaml/dist/doc/directives.js
var require_directives = __commonJS({
  "node_modules/yaml/dist/doc/directives.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit = require_visit();
    var escapeChars = {
      "!": "%21",
      ",": "%2C",
      "[": "%5B",
      "]": "%5D",
      "{": "%7B",
      "}": "%7D"
    };
    var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
    var Directives = class _Directives {
      constructor(yaml, tags) {
        this.docStart = null;
        this.docEnd = false;
        this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
        this.tags = Object.assign({}, _Directives.defaultTags, tags);
      }
      clone() {
        const copy = new _Directives(this.yaml, this.tags);
        copy.docStart = this.docStart;
        return copy;
      }
      /**
       * During parsing, get a Directives instance for the current document and
       * update the stream state according to the current version's spec.
       */
      atDocument() {
        const res = new _Directives(this.yaml, this.tags);
        switch (this.yaml.version) {
          case "1.1":
            this.atNextDocument = true;
            break;
          case "1.2":
            this.atNextDocument = false;
            this.yaml = {
              explicit: _Directives.defaultYaml.explicit,
              version: "1.2"
            };
            this.tags = Object.assign({}, _Directives.defaultTags);
            break;
        }
        return res;
      }
      /**
       * @param onError - May be called even if the action was successful
       * @returns `true` on success
       */
      add(line, onError) {
        if (this.atNextDocument) {
          this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
          this.tags = Object.assign({}, _Directives.defaultTags);
          this.atNextDocument = false;
        }
        const parts = line.trim().split(/[ \t]+/);
        const name = parts.shift();
        switch (name) {
          case "%TAG": {
            if (parts.length !== 2) {
              onError(0, "%TAG directive should contain exactly two parts");
              if (parts.length < 2)
                return false;
            }
            const [handle, prefix] = parts;
            this.tags[handle] = prefix;
            return true;
          }
          case "%YAML": {
            this.yaml.explicit = true;
            if (parts.length !== 1) {
              onError(0, "%YAML directive should contain exactly one part");
              return false;
            }
            const [version] = parts;
            if (version === "1.1" || version === "1.2") {
              this.yaml.version = version;
              return true;
            } else {
              const isValid = /^\d+\.\d+$/.test(version);
              onError(6, `Unsupported YAML version ${version}`, isValid);
              return false;
            }
          }
          default:
            onError(0, `Unknown directive ${name}`, true);
            return false;
        }
      }
      /**
       * Resolves a tag, matching handles to those defined in %TAG directives.
       *
       * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
       *   `'!local'` tag, or `null` if unresolvable.
       */
      tagName(source, onError) {
        if (source === "!")
          return "!";
        if (source[0] !== "!") {
          onError(`Not a valid tag: ${source}`);
          return null;
        }
        if (source[1] === "<") {
          const verbatim = source.slice(2, -1);
          if (verbatim === "!" || verbatim === "!!") {
            onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
            return null;
          }
          if (source[source.length - 1] !== ">")
            onError("Verbatim tags must end with a >");
          return verbatim;
        }
        const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
        if (!suffix)
          onError(`The ${source} tag has no suffix`);
        const prefix = this.tags[handle];
        if (prefix) {
          try {
            return prefix + decodeURIComponent(suffix);
          } catch (error) {
            onError(String(error));
            return null;
          }
        }
        if (handle === "!")
          return source;
        onError(`Could not resolve tag: ${source}`);
        return null;
      }
      /**
       * Given a fully resolved tag, returns its printable string form,
       * taking into account current tag prefixes and defaults.
       */
      tagString(tag2) {
        for (const [handle, prefix] of Object.entries(this.tags)) {
          if (tag2.startsWith(prefix))
            return handle + escapeTagName(tag2.substring(prefix.length));
        }
        return tag2[0] === "!" ? tag2 : `!<${tag2}>`;
      }
      toString(doc) {
        const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
        const tagEntries = Object.entries(this.tags);
        let tagNames;
        if (doc && tagEntries.length > 0 && identity.isNode(doc.contents)) {
          const tags = {};
          visit.visit(doc.contents, (_key, node) => {
            if (identity.isNode(node) && node.tag)
              tags[node.tag] = true;
          });
          tagNames = Object.keys(tags);
        } else
          tagNames = [];
        for (const [handle, prefix] of tagEntries) {
          if (handle === "!!" && prefix === "tag:yaml.org,2002:")
            continue;
          if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
            lines.push(`%TAG ${handle} ${prefix}`);
        }
        return lines.join("\n");
      }
    };
    Directives.defaultYaml = { explicit: false, version: "1.2" };
    Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };
    exports.Directives = Directives;
  }
});

// node_modules/yaml/dist/doc/anchors.js
var require_anchors = __commonJS({
  "node_modules/yaml/dist/doc/anchors.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit = require_visit();
    function anchorIsValid(anchor) {
      if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
        const sa = JSON.stringify(anchor);
        const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
        throw new Error(msg);
      }
      return true;
    }
    function anchorNames(root) {
      const anchors = /* @__PURE__ */ new Set();
      visit.visit(root, {
        Value(_key, node) {
          if (node.anchor)
            anchors.add(node.anchor);
        }
      });
      return anchors;
    }
    function findNewAnchor(prefix, exclude) {
      for (let i = 1; true; ++i) {
        const name = `${prefix}${i}`;
        if (!exclude.has(name))
          return name;
      }
    }
    function createNodeAnchors(doc, prefix) {
      const aliasObjects = [];
      const sourceObjects = /* @__PURE__ */ new Map();
      let prevAnchors = null;
      return {
        onAnchor: (source) => {
          aliasObjects.push(source);
          prevAnchors ?? (prevAnchors = anchorNames(doc));
          const anchor = findNewAnchor(prefix, prevAnchors);
          prevAnchors.add(anchor);
          return anchor;
        },
        /**
         * With circular references, the source node is only resolved after all
         * of its child nodes are. This is why anchors are set only after all of
         * the nodes have been created.
         */
        setAnchors: () => {
          for (const source of aliasObjects) {
            const ref = sourceObjects.get(source);
            if (typeof ref === "object" && ref.anchor && (identity.isScalar(ref.node) || identity.isCollection(ref.node))) {
              ref.node.anchor = ref.anchor;
            } else {
              const error = new Error("Failed to resolve repeated object (this should not happen)");
              error.source = source;
              throw error;
            }
          }
        },
        sourceObjects
      };
    }
    exports.anchorIsValid = anchorIsValid;
    exports.anchorNames = anchorNames;
    exports.createNodeAnchors = createNodeAnchors;
    exports.findNewAnchor = findNewAnchor;
  }
});

// node_modules/yaml/dist/doc/applyReviver.js
var require_applyReviver = __commonJS({
  "node_modules/yaml/dist/doc/applyReviver.js"(exports) {
    "use strict";
    function applyReviver(reviver, obj, key, val) {
      if (val && typeof val === "object") {
        if (Array.isArray(val)) {
          for (let i = 0, len = val.length; i < len; ++i) {
            const v0 = val[i];
            const v1 = applyReviver(reviver, val, String(i), v0);
            if (v1 === void 0)
              delete val[i];
            else if (v1 !== v0)
              val[i] = v1;
          }
        } else if (val instanceof Map) {
          for (const k of Array.from(val.keys())) {
            const v0 = val.get(k);
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              val.delete(k);
            else if (v1 !== v0)
              val.set(k, v1);
          }
        } else if (val instanceof Set) {
          for (const v0 of Array.from(val)) {
            const v1 = applyReviver(reviver, val, v0, v0);
            if (v1 === void 0)
              val.delete(v0);
            else if (v1 !== v0) {
              val.delete(v0);
              val.add(v1);
            }
          }
        } else {
          for (const [k, v0] of Object.entries(val)) {
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              delete val[k];
            else if (v1 !== v0)
              val[k] = v1;
          }
        }
      }
      return reviver.call(obj, key, val);
    }
    exports.applyReviver = applyReviver;
  }
});

// node_modules/yaml/dist/nodes/toJS.js
var require_toJS = __commonJS({
  "node_modules/yaml/dist/nodes/toJS.js"(exports) {
    "use strict";
    var identity = require_identity();
    function toJS(value, arg, ctx) {
      if (Array.isArray(value))
        return value.map((v, i) => toJS(v, String(i), ctx));
      if (value && typeof value.toJSON === "function") {
        if (!ctx || !identity.hasAnchor(value))
          return value.toJSON(arg, ctx);
        const data = { aliasCount: 0, count: 1, res: void 0 };
        ctx.anchors.set(value, data);
        ctx.onCreate = (res2) => {
          data.res = res2;
          delete ctx.onCreate;
        };
        const res = value.toJSON(arg, ctx);
        if (ctx.onCreate)
          ctx.onCreate(res);
        return res;
      }
      if (typeof value === "bigint" && !ctx?.keep)
        return Number(value);
      return value;
    }
    exports.toJS = toJS;
  }
});

// node_modules/yaml/dist/nodes/Node.js
var require_Node = __commonJS({
  "node_modules/yaml/dist/nodes/Node.js"(exports) {
    "use strict";
    var applyReviver = require_applyReviver();
    var identity = require_identity();
    var toJS = require_toJS();
    var NodeBase = class {
      constructor(type) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: type });
      }
      /** Create a copy of this node.  */
      clone() {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** A plain JavaScript representation of this node. */
      toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        if (!identity.isDocument(doc))
          throw new TypeError("A document argument is required");
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc,
          keep: true,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this, "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
    };
    exports.NodeBase = NodeBase;
  }
});

// node_modules/yaml/dist/nodes/Alias.js
var require_Alias = __commonJS({
  "node_modules/yaml/dist/nodes/Alias.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var visit = require_visit();
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var Alias = class extends Node.NodeBase {
      constructor(source) {
        super(identity.ALIAS);
        this.source = source;
        Object.defineProperty(this, "tag", {
          set() {
            throw new Error("Alias nodes cannot have tags");
          }
        });
      }
      /**
       * Resolve the value of this alias within `doc`, finding the last
       * instance of the `source` anchor before this node.
       */
      resolve(doc, ctx) {
        if (ctx?.maxAliasCount === 0)
          throw new ReferenceError("Alias resolution is disabled");
        let nodes;
        if (ctx?.aliasResolveCache) {
          nodes = ctx.aliasResolveCache;
        } else {
          nodes = [];
          visit.visit(doc, {
            Node: (_key, node) => {
              if (identity.isAlias(node) || identity.hasAnchor(node))
                nodes.push(node);
            }
          });
          if (ctx)
            ctx.aliasResolveCache = nodes;
        }
        let found = void 0;
        for (const node of nodes) {
          if (node === this)
            break;
          if (node.anchor === this.source)
            found = node;
        }
        if (found && ctx) {
          const { anchors: anchors2, doc: doc2, maxAliasCount } = ctx;
          let data = anchors2.get(found);
          if (!data) {
            toJS.toJS(found, null, ctx);
            data = anchors2.get(found);
          }
          if (data?.res === void 0) {
            const msg = "This should not happen: Alias anchor was not resolved?";
            throw new ReferenceError(msg);
          }
          if (maxAliasCount >= 0) {
            data.count += 1;
            if (data.aliasCount === 0)
              data.aliasCount = getAliasCount(doc2, found, anchors2);
            if (data.count * data.aliasCount > maxAliasCount) {
              const msg = "Excessive alias count indicates a resource exhaustion attack";
              throw new ReferenceError(msg);
            }
          }
        }
        return found;
      }
      toJSON(_arg, ctx) {
        if (!ctx)
          return { source: this.source };
        const source = this.resolve(ctx.doc, ctx);
        if (!source) {
          const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
          throw new ReferenceError(msg);
        }
        return ctx.anchors.get(source).res;
      }
      toString(ctx, _onComment, _onChompKeep) {
        const src = `*${this.source}`;
        if (ctx) {
          anchors.anchorIsValid(this.source);
          if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
            const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
            throw new Error(msg);
          }
          if (ctx.implicitKey)
            return `${src} `;
        }
        return src;
      }
    };
    function getAliasCount(doc, node, anchors2) {
      if (identity.isAlias(node)) {
        const source = node.resolve(doc);
        const anchor = anchors2 && source && anchors2.get(source);
        return anchor ? anchor.count * anchor.aliasCount : 0;
      } else if (identity.isCollection(node)) {
        let count = 0;
        for (const item of node.items) {
          const c = getAliasCount(doc, item, anchors2);
          if (c > count)
            count = c;
        }
        return count;
      } else if (identity.isPair(node)) {
        const kc = getAliasCount(doc, node.key, anchors2);
        const vc = getAliasCount(doc, node.value, anchors2);
        return Math.max(kc, vc);
      }
      return 1;
    }
    exports.Alias = Alias;
  }
});

// node_modules/yaml/dist/nodes/Scalar.js
var require_Scalar = __commonJS({
  "node_modules/yaml/dist/nodes/Scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
    var Scalar = class extends Node.NodeBase {
      constructor(value) {
        super(identity.SCALAR);
        this.value = value;
      }
      toJSON(arg, ctx) {
        return ctx?.keep ? this.value : toJS.toJS(this.value, arg, ctx);
      }
      toString() {
        return String(this.value);
      }
    };
    Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
    Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
    Scalar.PLAIN = "PLAIN";
    Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
    Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";
    exports.Scalar = Scalar;
    exports.isScalarValue = isScalarValue;
  }
});

// node_modules/yaml/dist/doc/createNode.js
var require_createNode = __commonJS({
  "node_modules/yaml/dist/doc/createNode.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var defaultTagPrefix = "tag:yaml.org,2002:";
    function findTagObject(value, tagName, tags) {
      if (tagName) {
        const match = tags.filter((t) => t.tag === tagName);
        const tagObj = match.find((t) => !t.format) ?? match[0];
        if (!tagObj)
          throw new Error(`Tag ${tagName} not found`);
        return tagObj;
      }
      return tags.find((t) => t.identify?.(value) && !t.format);
    }
    function createNode(value, tagName, ctx) {
      if (identity.isDocument(value))
        value = value.contents;
      if (identity.isNode(value))
        return value;
      if (identity.isPair(value)) {
        const map = ctx.schema[identity.MAP].createNode?.(ctx.schema, null, ctx);
        map.items.push(value);
        return map;
      }
      if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
        value = value.valueOf();
      }
      const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
      let ref = void 0;
      if (aliasDuplicateObjects && value && typeof value === "object") {
        ref = sourceObjects.get(value);
        if (ref) {
          ref.anchor ?? (ref.anchor = onAnchor(value));
          return new Alias.Alias(ref.anchor);
        } else {
          ref = { anchor: null, node: null };
          sourceObjects.set(value, ref);
        }
      }
      if (tagName?.startsWith("!!"))
        tagName = defaultTagPrefix + tagName.slice(2);
      let tagObj = findTagObject(value, tagName, schema.tags);
      if (!tagObj) {
        if (value && typeof value.toJSON === "function") {
          value = value.toJSON();
        }
        if (!value || typeof value !== "object") {
          const node2 = new Scalar.Scalar(value);
          if (ref)
            ref.node = node2;
          return node2;
        }
        tagObj = value instanceof Map ? schema[identity.MAP] : Symbol.iterator in Object(value) ? schema[identity.SEQ] : schema[identity.MAP];
      }
      if (onTagObj) {
        onTagObj(tagObj);
        delete ctx.onTagObj;
      }
      const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar.Scalar(value);
      if (tagName)
        node.tag = tagName;
      else if (!tagObj.default)
        node.tag = tagObj.tag;
      if (ref)
        ref.node = node;
      return node;
    }
    exports.createNode = createNode;
  }
});

// node_modules/yaml/dist/nodes/Collection.js
var require_Collection = __commonJS({
  "node_modules/yaml/dist/nodes/Collection.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var identity = require_identity();
    var Node = require_Node();
    function collectionFromPath(schema, path, value) {
      let v = value;
      for (let i = path.length - 1; i >= 0; --i) {
        const k = path[i];
        if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
          const a = [];
          a[k] = v;
          v = a;
        } else {
          v = /* @__PURE__ */ new Map([[k, v]]);
        }
      }
      return createNode.createNode(v, void 0, {
        aliasDuplicateObjects: false,
        keepUndefined: false,
        onAnchor: () => {
          throw new Error("This should not happen, please report a bug.");
        },
        schema,
        sourceObjects: /* @__PURE__ */ new Map()
      });
    }
    var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
    var Collection = class extends Node.NodeBase {
      constructor(type, schema) {
        super(type);
        Object.defineProperty(this, "schema", {
          value: schema,
          configurable: true,
          enumerable: false,
          writable: true
        });
      }
      /**
       * Create a copy of this collection.
       *
       * @param schema - If defined, overwrites the original's schema
       */
      clone(schema) {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (schema)
          copy.schema = schema;
        copy.items = copy.items.map((it) => identity.isNode(it) || identity.isPair(it) ? it.clone(schema) : it);
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /**
       * Adds a value to the collection. For `!!map` and `!!omap` the value must
       * be a Pair instance or a `{ key, value }` object, which may not have a key
       * that already exists in the map.
       */
      addIn(path, value) {
        if (isEmptyPath(path))
          this.add(value);
        else {
          const [key, ...rest] = path;
          const node = this.get(key, true);
          if (identity.isCollection(node))
            node.addIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
      /**
       * Removes a value from the collection.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        const [key, ...rest] = path;
        if (rest.length === 0)
          return this.delete(key);
        const node = this.get(key, true);
        if (identity.isCollection(node))
          return node.deleteIn(rest);
        else
          throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        const [key, ...rest] = path;
        const node = this.get(key, true);
        if (rest.length === 0)
          return !keepScalar && identity.isScalar(node) ? node.value : node;
        else
          return identity.isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
      }
      hasAllNullValues(allowScalar) {
        return this.items.every((node) => {
          if (!identity.isPair(node))
            return false;
          const n = node.value;
          return n == null || allowScalar && identity.isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
        });
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       */
      hasIn(path) {
        const [key, ...rest] = path;
        if (rest.length === 0)
          return this.has(key);
        const node = this.get(key, true);
        return identity.isCollection(node) ? node.hasIn(rest) : false;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        const [key, ...rest] = path;
        if (rest.length === 0) {
          this.set(key, value);
        } else {
          const node = this.get(key, true);
          if (identity.isCollection(node))
            node.setIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
    };
    exports.Collection = Collection;
    exports.collectionFromPath = collectionFromPath;
    exports.isEmptyPath = isEmptyPath;
  }
});

// node_modules/yaml/dist/stringify/stringifyComment.js
var require_stringifyComment = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyComment.js"(exports) {
    "use strict";
    var stringifyComment = (str) => str.replace(/^(?!$)(?: $)?/gm, "#");
    function indentComment(comment, indent) {
      if (/^\n+$/.test(comment))
        return comment.substring(1);
      return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
    }
    var lineComment = (str, indent, comment) => str.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str.endsWith(" ") ? "" : " ") + comment;
    exports.indentComment = indentComment;
    exports.lineComment = lineComment;
    exports.stringifyComment = stringifyComment;
  }
});

// node_modules/yaml/dist/stringify/foldFlowLines.js
var require_foldFlowLines = __commonJS({
  "node_modules/yaml/dist/stringify/foldFlowLines.js"(exports) {
    "use strict";
    var FOLD_FLOW = "flow";
    var FOLD_BLOCK = "block";
    var FOLD_QUOTED = "quoted";
    function foldFlowLines(text, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
      if (!lineWidth || lineWidth < 0)
        return text;
      if (lineWidth < minContentWidth)
        minContentWidth = 0;
      const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
      if (text.length <= endStep)
        return text;
      const folds = [];
      const escapedFolds = {};
      let end = lineWidth - indent.length;
      if (typeof indentAtStart === "number") {
        if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
          folds.push(0);
        else
          end = lineWidth - indentAtStart;
      }
      let split = void 0;
      let prev = void 0;
      let overflow = false;
      let i = -1;
      let escStart = -1;
      let escEnd = -1;
      if (mode === FOLD_BLOCK) {
        i = consumeMoreIndentedLines(text, i, indent.length);
        if (i !== -1)
          end = i + endStep;
      }
      for (let ch; ch = text[i += 1]; ) {
        if (mode === FOLD_QUOTED && ch === "\\") {
          escStart = i;
          switch (text[i + 1]) {
            case "x":
              i += 3;
              break;
            case "u":
              i += 5;
              break;
            case "U":
              i += 9;
              break;
            default:
              i += 1;
          }
          escEnd = i;
        }
        if (ch === "\n") {
          if (mode === FOLD_BLOCK)
            i = consumeMoreIndentedLines(text, i, indent.length);
          end = i + indent.length + endStep;
          split = void 0;
        } else {
          if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
            const next = text[i + 1];
            if (next && next !== " " && next !== "\n" && next !== "	")
              split = i;
          }
          if (i >= end) {
            if (split) {
              folds.push(split);
              end = split + endStep;
              split = void 0;
            } else if (mode === FOLD_QUOTED) {
              while (prev === " " || prev === "	") {
                prev = ch;
                ch = text[i += 1];
                overflow = true;
              }
              const j = i > escEnd + 1 ? i - 2 : escStart - 1;
              if (escapedFolds[j])
                return text;
              folds.push(j);
              escapedFolds[j] = true;
              end = j + endStep;
              split = void 0;
            } else {
              overflow = true;
            }
          }
        }
        prev = ch;
      }
      if (overflow && onOverflow)
        onOverflow();
      if (folds.length === 0)
        return text;
      if (onFold)
        onFold();
      let res = text.slice(0, folds[0]);
      for (let i2 = 0; i2 < folds.length; ++i2) {
        const fold = folds[i2];
        const end2 = folds[i2 + 1] || text.length;
        if (fold === 0)
          res = `
${indent}${text.slice(0, end2)}`;
        else {
          if (mode === FOLD_QUOTED && escapedFolds[fold])
            res += `${text[fold]}\\`;
          res += `
${indent}${text.slice(fold + 1, end2)}`;
        }
      }
      return res;
    }
    function consumeMoreIndentedLines(text, i, indent) {
      let end = i;
      let start = i + 1;
      let ch = text[start];
      while (ch === " " || ch === "	") {
        if (i < start + indent) {
          ch = text[++i];
        } else {
          do {
            ch = text[++i];
          } while (ch && ch !== "\n");
          end = i;
          start = i + 1;
          ch = text[start];
        }
      }
      return end;
    }
    exports.FOLD_BLOCK = FOLD_BLOCK;
    exports.FOLD_FLOW = FOLD_FLOW;
    exports.FOLD_QUOTED = FOLD_QUOTED;
    exports.foldFlowLines = foldFlowLines;
  }
});

// node_modules/yaml/dist/stringify/stringifyString.js
var require_stringifyString = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyString.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var foldFlowLines = require_foldFlowLines();
    var getFoldOptions = (ctx, isBlock) => ({
      indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
      lineWidth: ctx.options.lineWidth,
      minContentWidth: ctx.options.minContentWidth
    });
    var containsDocumentMarker = (str) => /^(%|---|\.\.\.)/m.test(str);
    function lineLengthOverLimit(str, lineWidth, indentLength) {
      if (!lineWidth || lineWidth < 0)
        return false;
      const limit = lineWidth - indentLength;
      const strLen = str.length;
      if (strLen <= limit)
        return false;
      for (let i = 0, start = 0; i < strLen; ++i) {
        if (str[i] === "\n") {
          if (i - start > limit)
            return true;
          start = i + 1;
          if (strLen - start <= limit)
            return false;
        }
      }
      return true;
    }
    function doubleQuotedString(value, ctx) {
      const json = JSON.stringify(value);
      if (ctx.options.doubleQuotedAsJSON)
        return json;
      const { implicitKey } = ctx;
      const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      let str = "";
      let start = 0;
      for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
        if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
          str += json.slice(start, i) + "\\ ";
          i += 1;
          start = i;
          ch = "\\";
        }
        if (ch === "\\")
          switch (json[i + 1]) {
            case "u":
              {
                str += json.slice(start, i);
                const code = json.substr(i + 2, 4);
                switch (code) {
                  case "0000":
                    str += "\\0";
                    break;
                  case "0007":
                    str += "\\a";
                    break;
                  case "000b":
                    str += "\\v";
                    break;
                  case "001b":
                    str += "\\e";
                    break;
                  case "0085":
                    str += "\\N";
                    break;
                  case "00a0":
                    str += "\\_";
                    break;
                  case "2028":
                    str += "\\L";
                    break;
                  case "2029":
                    str += "\\P";
                    break;
                  default:
                    if (code.substr(0, 2) === "00")
                      str += "\\x" + code.substr(2);
                    else
                      str += json.substr(i, 6);
                }
                i += 5;
                start = i + 1;
              }
              break;
            case "n":
              if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
                i += 1;
              } else {
                str += json.slice(start, i) + "\n\n";
                while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
                  str += "\n";
                  i += 2;
                }
                str += indent;
                if (json[i + 2] === " ")
                  str += "\\";
                i += 1;
                start = i + 1;
              }
              break;
            default:
              i += 1;
          }
      }
      str = start ? str + json.slice(start) : json;
      return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_QUOTED, getFoldOptions(ctx, false));
    }
    function singleQuotedString(value, ctx) {
      if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
        return doubleQuotedString(value, ctx);
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
      return ctx.implicitKey ? res : foldFlowLines.foldFlowLines(res, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function quotedString(value, ctx) {
      const { singleQuote } = ctx.options;
      let qs;
      if (singleQuote === false)
        qs = doubleQuotedString;
      else {
        const hasDouble = value.includes('"');
        const hasSingle = value.includes("'");
        if (hasDouble && !hasSingle)
          qs = singleQuotedString;
        else if (hasSingle && !hasDouble)
          qs = doubleQuotedString;
        else
          qs = singleQuote ? singleQuotedString : doubleQuotedString;
      }
      return qs(value, ctx);
    }
    var blockEndNewlines;
    try {
      blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
    } catch {
      blockEndNewlines = /\n+(?!\n|$)/g;
    }
    function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
      const { blockQuote, commentString, lineWidth } = ctx.options;
      if (!blockQuote || /\n[\t ]+$/.test(value)) {
        return quotedString(value, ctx);
      }
      const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
      const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.Scalar.BLOCK_FOLDED ? false : type === Scalar.Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
      if (!value)
        return literal ? "|\n" : ">\n";
      let chomp;
      let endStart;
      for (endStart = value.length; endStart > 0; --endStart) {
        const ch = value[endStart - 1];
        if (ch !== "\n" && ch !== "	" && ch !== " ")
          break;
      }
      let end = value.substring(endStart);
      const endNlPos = end.indexOf("\n");
      if (endNlPos === -1) {
        chomp = "-";
      } else if (value === end || endNlPos !== end.length - 1) {
        chomp = "+";
        if (onChompKeep)
          onChompKeep();
      } else {
        chomp = "";
      }
      if (end) {
        value = value.slice(0, -end.length);
        if (end[end.length - 1] === "\n")
          end = end.slice(0, -1);
        end = end.replace(blockEndNewlines, `$&${indent}`);
      }
      let startWithSpace = false;
      let startEnd;
      let startNlPos = -1;
      for (startEnd = 0; startEnd < value.length; ++startEnd) {
        const ch = value[startEnd];
        if (ch === " ")
          startWithSpace = true;
        else if (ch === "\n")
          startNlPos = startEnd;
        else
          break;
      }
      let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
      if (start) {
        value = value.substring(start.length);
        start = start.replace(/\n+/g, `$&${indent}`);
      }
      const indentSize = indent ? "2" : "1";
      let header = (startWithSpace ? indentSize : "") + chomp;
      if (comment) {
        header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
        if (onComment)
          onComment();
      }
      if (!literal) {
        const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
        let literalFallback = false;
        const foldOptions = getFoldOptions(ctx, true);
        if (blockQuote !== "folded" && type !== Scalar.Scalar.BLOCK_FOLDED) {
          foldOptions.onOverflow = () => {
            literalFallback = true;
          };
        }
        const body = foldFlowLines.foldFlowLines(`${start}${foldedValue}${end}`, indent, foldFlowLines.FOLD_BLOCK, foldOptions);
        if (!literalFallback)
          return `>${header}
${indent}${body}`;
      }
      value = value.replace(/\n+/g, `$&${indent}`);
      return `|${header}
${indent}${start}${value}${end}`;
    }
    function plainString(item, ctx, onComment, onChompKeep) {
      const { type, value } = item;
      const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
      if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
        return quotedString(value, ctx);
      }
      if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
        return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
      }
      if (!implicitKey && !inFlow && type !== Scalar.Scalar.PLAIN && value.includes("\n")) {
        return blockString(item, ctx, onComment, onChompKeep);
      }
      if (containsDocumentMarker(value)) {
        if (indent === "") {
          ctx.forceBlockIndent = true;
          return blockString(item, ctx, onComment, onChompKeep);
        } else if (implicitKey && indent === indentStep) {
          return quotedString(value, ctx);
        }
      }
      const str = value.replace(/\n+/g, `$&
${indent}`);
      if (actualString) {
        const test = (tag2) => tag2.default && tag2.tag !== "tag:yaml.org,2002:str" && tag2.test?.test(str);
        const { compat, tags } = ctx.doc.schema;
        if (tags.some(test) || compat?.some(test))
          return quotedString(value, ctx);
      }
      return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function stringifyString(item, ctx, onComment, onChompKeep) {
      const { implicitKey, inFlow } = ctx;
      const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
      let { type } = item;
      if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
        if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
          type = Scalar.Scalar.QUOTE_DOUBLE;
      }
      const _stringify = (_type) => {
        switch (_type) {
          case Scalar.Scalar.BLOCK_FOLDED:
          case Scalar.Scalar.BLOCK_LITERAL:
            return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
          case Scalar.Scalar.QUOTE_DOUBLE:
            return doubleQuotedString(ss.value, ctx);
          case Scalar.Scalar.QUOTE_SINGLE:
            return singleQuotedString(ss.value, ctx);
          case Scalar.Scalar.PLAIN:
            return plainString(ss, ctx, onComment, onChompKeep);
          default:
            return null;
        }
      };
      let res = _stringify(type);
      if (res === null) {
        const { defaultKeyType, defaultStringType } = ctx.options;
        const t = implicitKey && defaultKeyType || defaultStringType;
        res = _stringify(t);
        if (res === null)
          throw new Error(`Unsupported default string type ${t}`);
      }
      return res;
    }
    exports.stringifyString = stringifyString;
  }
});

// node_modules/yaml/dist/stringify/stringify.js
var require_stringify = __commonJS({
  "node_modules/yaml/dist/stringify/stringify.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var identity = require_identity();
    var stringifyComment = require_stringifyComment();
    var stringifyString = require_stringifyString();
    function createStringifyContext(doc, options) {
      const opt = Object.assign({
        blockQuote: true,
        commentString: stringifyComment.stringifyComment,
        defaultKeyType: null,
        defaultStringType: "PLAIN",
        directives: null,
        doubleQuotedAsJSON: false,
        doubleQuotedMinMultiLineLength: 40,
        falseStr: "false",
        flowCollectionPadding: true,
        indentSeq: true,
        lineWidth: 80,
        minContentWidth: 20,
        nullStr: "null",
        simpleKeys: false,
        singleQuote: null,
        trailingComma: false,
        trueStr: "true",
        verifyAliasOrder: true
      }, doc.schema.toStringOptions, options);
      let inFlow;
      switch (opt.collectionStyle) {
        case "block":
          inFlow = false;
          break;
        case "flow":
          inFlow = true;
          break;
        default:
          inFlow = null;
      }
      return {
        anchors: /* @__PURE__ */ new Set(),
        doc,
        flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
        indent: "",
        indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
        inFlow,
        options: opt
      };
    }
    function getTagObject(tags, item) {
      if (item.tag) {
        const match = tags.filter((t) => t.tag === item.tag);
        if (match.length > 0)
          return match.find((t) => t.format === item.format) ?? match[0];
      }
      let tagObj = void 0;
      let obj;
      if (identity.isScalar(item)) {
        obj = item.value;
        let match = tags.filter((t) => t.identify?.(obj));
        if (match.length > 1) {
          const testMatch = match.filter((t) => t.test);
          if (testMatch.length > 0)
            match = testMatch;
        }
        tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
      } else {
        obj = item;
        tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
      }
      if (!tagObj) {
        const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
        throw new Error(`Tag not resolved for ${name} value`);
      }
      return tagObj;
    }
    function stringifyProps(node, tagObj, { anchors: anchors$1, doc }) {
      if (!doc.directives)
        return "";
      const props = [];
      const anchor = (identity.isScalar(node) || identity.isCollection(node)) && node.anchor;
      if (anchor && anchors.anchorIsValid(anchor)) {
        anchors$1.add(anchor);
        props.push(`&${anchor}`);
      }
      const tag2 = node.tag ?? (tagObj.default ? null : tagObj.tag);
      if (tag2)
        props.push(doc.directives.tagString(tag2));
      return props.join(" ");
    }
    function stringify(item, ctx, onComment, onChompKeep) {
      if (identity.isPair(item))
        return item.toString(ctx, onComment, onChompKeep);
      if (identity.isAlias(item)) {
        if (ctx.doc.directives)
          return item.toString(ctx);
        if (ctx.resolvedAliases?.has(item)) {
          throw new TypeError(`Cannot stringify circular structure without alias nodes`);
        } else {
          if (ctx.resolvedAliases)
            ctx.resolvedAliases.add(item);
          else
            ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
          item = item.resolve(ctx.doc);
        }
      }
      let tagObj = void 0;
      const node = identity.isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
      tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
      const props = stringifyProps(node, tagObj, ctx);
      if (props.length > 0)
        ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
      const str = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : identity.isScalar(node) ? stringifyString.stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
      if (!props)
        return str;
      return identity.isScalar(node) || str[0] === "{" || str[0] === "[" ? `${props} ${str}` : `${props}
${ctx.indent}${str}`;
    }
    exports.createStringifyContext = createStringifyContext;
    exports.stringify = stringify;
  }
});

// node_modules/yaml/dist/stringify/stringifyPair.js
var require_stringifyPair = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyPair.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
      const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
      let keyComment = identity.isNode(key) && key.comment || null;
      if (simpleKeys) {
        if (keyComment) {
          throw new Error("With simple keys, key nodes cannot have comments");
        }
        if (identity.isCollection(key) || !identity.isNode(key) && typeof key === "object") {
          const msg = "With simple keys, collection cannot be used as a key value";
          throw new Error(msg);
        }
      }
      let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || identity.isCollection(key) || (identity.isScalar(key) ? key.type === Scalar.Scalar.BLOCK_FOLDED || key.type === Scalar.Scalar.BLOCK_LITERAL : typeof key === "object"));
      ctx = Object.assign({}, ctx, {
        allNullValues: false,
        implicitKey: !explicitKey && (simpleKeys || !allNullValues),
        indent: indent + indentStep
      });
      let keyCommentDone = false;
      let chompKeep = false;
      let str = stringify.stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
      if (!explicitKey && !ctx.inFlow && str.length > 1024) {
        if (simpleKeys)
          throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
        explicitKey = true;
      }
      if (ctx.inFlow) {
        if (allNullValues || value == null) {
          if (keyCommentDone && onComment)
            onComment();
          return str === "" ? "?" : explicitKey ? `? ${str}` : str;
        }
      } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
        str = `? ${str}`;
        if (keyComment && !keyCommentDone) {
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
        } else if (chompKeep && onChompKeep)
          onChompKeep();
        return str;
      }
      if (keyCommentDone)
        keyComment = null;
      if (explicitKey) {
        if (keyComment)
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
        str = `? ${str}
${indent}:`;
      } else {
        str = `${str}:`;
        if (keyComment)
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
      }
      let vsb, vcb, valueComment;
      if (identity.isNode(value)) {
        vsb = !!value.spaceBefore;
        vcb = value.commentBefore;
        valueComment = value.comment;
      } else {
        vsb = false;
        vcb = null;
        valueComment = null;
        if (value && typeof value === "object")
          value = doc.createNode(value);
      }
      ctx.implicitKey = false;
      if (!explicitKey && !keyComment && identity.isScalar(value))
        ctx.indentAtStart = str.length + 1;
      chompKeep = false;
      if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && identity.isSeq(value) && !value.flow && !value.tag && !value.anchor) {
        ctx.indent = ctx.indent.substring(2);
      }
      let valueCommentDone = false;
      const valueStr = stringify.stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
      let ws = " ";
      if (keyComment || vsb || vcb) {
        ws = vsb ? "\n" : "";
        if (vcb) {
          const cs = commentString(vcb);
          ws += `
${stringifyComment.indentComment(cs, ctx.indent)}`;
        }
        if (valueStr === "" && !ctx.inFlow) {
          if (ws === "\n" && valueComment)
            ws = "\n\n";
        } else {
          ws += `
${ctx.indent}`;
        }
      } else if (!explicitKey && identity.isCollection(value)) {
        const vs0 = valueStr[0];
        const nl0 = valueStr.indexOf("\n");
        const hasNewline = nl0 !== -1;
        const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
        if (hasNewline || !flow) {
          let hasPropsLine = false;
          if (hasNewline && (vs0 === "&" || vs0 === "!")) {
            let sp0 = valueStr.indexOf(" ");
            if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
              sp0 = valueStr.indexOf(" ", sp0 + 1);
            }
            if (sp0 === -1 || nl0 < sp0)
              hasPropsLine = true;
          }
          if (!hasPropsLine)
            ws = `
${ctx.indent}`;
        }
      } else if (valueStr === "" || valueStr[0] === "\n") {
        ws = "";
      }
      str += ws + valueStr;
      if (ctx.inFlow) {
        if (valueCommentDone && onComment)
          onComment();
      } else if (valueComment && !valueCommentDone) {
        str += stringifyComment.lineComment(str, ctx.indent, commentString(valueComment));
      } else if (chompKeep && onChompKeep) {
        onChompKeep();
      }
      return str;
    }
    exports.stringifyPair = stringifyPair;
  }
});

// node_modules/yaml/dist/log.js
var require_log = __commonJS({
  "node_modules/yaml/dist/log.js"(exports) {
    "use strict";
    var node_process = __require("process");
    function debug(logLevel, ...messages) {
      if (logLevel === "debug")
        console.log(...messages);
    }
    function warn(logLevel, warning) {
      if (logLevel === "debug" || logLevel === "warn") {
        if (typeof node_process.emitWarning === "function")
          node_process.emitWarning(warning);
        else
          console.warn(warning);
      }
    }
    exports.debug = debug;
    exports.warn = warn;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/merge.js
var require_merge = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/merge.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var MERGE_KEY = "<<";
    var merge = {
      identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
      default: "key",
      tag: "tag:yaml.org,2002:merge",
      test: /^<<$/,
      resolve: () => Object.assign(new Scalar.Scalar(Symbol(MERGE_KEY)), {
        addToJSMap: addMergeToJSMap
      }),
      stringify: () => MERGE_KEY
    };
    var isMergeKey = (ctx, key) => (merge.identify(key) || identity.isScalar(key) && (!key.type || key.type === Scalar.Scalar.PLAIN) && merge.identify(key.value)) && ctx?.doc.schema.tags.some((tag2) => tag2.tag === merge.tag && tag2.default);
    function addMergeToJSMap(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (identity.isSeq(source))
        for (const it of source.items)
          mergeValue(ctx, map, it);
      else if (Array.isArray(source))
        for (const it of source)
          mergeValue(ctx, map, it);
      else
        mergeValue(ctx, map, source);
    }
    function mergeValue(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (!identity.isMap(source))
        throw new Error("Merge sources must be maps or map aliases");
      const srcMap = source.toJSON(null, ctx, Map);
      for (const [key, value2] of srcMap) {
        if (map instanceof Map) {
          if (!map.has(key))
            map.set(key, value2);
        } else if (map instanceof Set) {
          map.add(key);
        } else if (!Object.prototype.hasOwnProperty.call(map, key)) {
          Object.defineProperty(map, key, {
            value: value2,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
      return map;
    }
    function resolveAliasValue(ctx, value) {
      return ctx && identity.isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
    }
    exports.addMergeToJSMap = addMergeToJSMap;
    exports.isMergeKey = isMergeKey;
    exports.merge = merge;
  }
});

// node_modules/yaml/dist/nodes/addPairToJSMap.js
var require_addPairToJSMap = __commonJS({
  "node_modules/yaml/dist/nodes/addPairToJSMap.js"(exports) {
    "use strict";
    var log = require_log();
    var merge = require_merge();
    var stringify = require_stringify();
    var identity = require_identity();
    var toJS = require_toJS();
    function addPairToJSMap(ctx, map, { key, value }) {
      if (identity.isNode(key) && key.addToJSMap)
        key.addToJSMap(ctx, map, value);
      else if (merge.isMergeKey(ctx, key))
        merge.addMergeToJSMap(ctx, map, value);
      else {
        const jsKey = toJS.toJS(key, "", ctx);
        if (map instanceof Map) {
          map.set(jsKey, toJS.toJS(value, jsKey, ctx));
        } else if (map instanceof Set) {
          map.add(jsKey);
        } else {
          const stringKey = stringifyKey(key, jsKey, ctx);
          const jsValue = toJS.toJS(value, stringKey, ctx);
          if (stringKey in map)
            Object.defineProperty(map, stringKey, {
              value: jsValue,
              writable: true,
              enumerable: true,
              configurable: true
            });
          else
            map[stringKey] = jsValue;
        }
      }
      return map;
    }
    function stringifyKey(key, jsKey, ctx) {
      if (jsKey === null)
        return "";
      if (typeof jsKey !== "object")
        return String(jsKey);
      if (identity.isNode(key) && ctx?.doc) {
        const strCtx = stringify.createStringifyContext(ctx.doc, {});
        strCtx.anchors = /* @__PURE__ */ new Set();
        for (const node of ctx.anchors.keys())
          strCtx.anchors.add(node.anchor);
        strCtx.inFlow = true;
        strCtx.inStringifyKey = true;
        const strKey = key.toString(strCtx);
        if (!ctx.mapKeyWarned) {
          let jsonStr = JSON.stringify(strKey);
          if (jsonStr.length > 40)
            jsonStr = jsonStr.substring(0, 36) + '..."';
          log.warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
          ctx.mapKeyWarned = true;
        }
        return strKey;
      }
      return JSON.stringify(jsKey);
    }
    exports.addPairToJSMap = addPairToJSMap;
  }
});

// node_modules/yaml/dist/nodes/Pair.js
var require_Pair = __commonJS({
  "node_modules/yaml/dist/nodes/Pair.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyPair = require_stringifyPair();
    var addPairToJSMap = require_addPairToJSMap();
    var identity = require_identity();
    function createPair(key, value, ctx) {
      const k = createNode.createNode(key, void 0, ctx);
      const v = createNode.createNode(value, void 0, ctx);
      return new Pair(k, v);
    }
    var Pair = class _Pair {
      constructor(key, value = null) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.PAIR });
        this.key = key;
        this.value = value;
      }
      clone(schema) {
        let { key, value } = this;
        if (identity.isNode(key))
          key = key.clone(schema);
        if (identity.isNode(value))
          value = value.clone(schema);
        return new _Pair(key, value);
      }
      toJSON(_, ctx) {
        const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        return addPairToJSMap.addPairToJSMap(ctx, pair, this);
      }
      toString(ctx, onComment, onChompKeep) {
        return ctx?.doc ? stringifyPair.stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
      }
    };
    exports.Pair = Pair;
    exports.createPair = createPair;
  }
});

// node_modules/yaml/dist/stringify/stringifyCollection.js
var require_stringifyCollection = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyCollection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyCollection(collection, ctx, options) {
      const flow = ctx.inFlow ?? collection.flow;
      const stringify2 = flow ? stringifyFlowCollection : stringifyBlockCollection;
      return stringify2(collection, ctx, options);
    }
    function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
      const { indent, options: { commentString } } = ctx;
      const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
      let chompKeep = false;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment2 = null;
        if (identity.isNode(item)) {
          if (!chompKeep && item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
          if (item.comment)
            comment2 = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (!chompKeep && ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
          }
        }
        chompKeep = false;
        let str2 = stringify.stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
        if (comment2)
          str2 += stringifyComment.lineComment(str2, itemIndent, commentString(comment2));
        if (chompKeep && comment2)
          chompKeep = false;
        lines.push(blockItemPrefix + str2);
      }
      let str;
      if (lines.length === 0) {
        str = flowChars.start + flowChars.end;
      } else {
        str = lines[0];
        for (let i = 1; i < lines.length; ++i) {
          const line = lines[i];
          str += line ? `
${indent}${line}` : "\n";
        }
      }
      if (comment) {
        str += "\n" + stringifyComment.indentComment(commentString(comment), indent);
        if (onComment)
          onComment();
      } else if (chompKeep && onChompKeep)
        onChompKeep();
      return str;
    }
    function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
      const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
      itemIndent += indentStep;
      const itemCtx = Object.assign({}, ctx, {
        indent: itemIndent,
        inFlow: true,
        type: null
      });
      let reqNewline = false;
      let linesAtValue = 0;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment = null;
        if (identity.isNode(item)) {
          if (item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, false);
          if (item.comment)
            comment = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, false);
            if (ik.comment)
              reqNewline = true;
          }
          const iv = identity.isNode(item.value) ? item.value : null;
          if (iv) {
            if (iv.comment)
              comment = iv.comment;
            if (iv.commentBefore)
              reqNewline = true;
          } else if (item.value == null && ik?.comment) {
            comment = ik.comment;
          }
        }
        if (comment)
          reqNewline = true;
        let str = stringify.stringify(item, itemCtx, () => comment = null);
        reqNewline || (reqNewline = lines.length > linesAtValue || str.includes("\n"));
        if (i < items.length - 1) {
          str += ",";
        } else if (ctx.options.trailingComma) {
          if (ctx.options.lineWidth > 0) {
            reqNewline || (reqNewline = lines.reduce((sum, line) => sum + line.length + 2, 2) + (str.length + 2) > ctx.options.lineWidth);
          }
          if (reqNewline) {
            str += ",";
          }
        }
        if (comment)
          str += stringifyComment.lineComment(str, itemIndent, commentString(comment));
        lines.push(str);
        linesAtValue = lines.length;
      }
      const { start, end } = flowChars;
      if (lines.length === 0) {
        return start + end;
      } else {
        if (!reqNewline) {
          const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
          reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
        }
        if (reqNewline) {
          let str = start;
          for (const line of lines)
            str += line ? `
${indentStep}${indent}${line}` : "\n";
          return `${str}
${indent}${end}`;
        } else {
          return `${start}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
        }
      }
    }
    function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
      if (comment && chompKeep)
        comment = comment.replace(/^\n+/, "");
      if (comment) {
        const ic = stringifyComment.indentComment(commentString(comment), indent);
        lines.push(ic.trimStart());
      }
    }
    exports.stringifyCollection = stringifyCollection;
  }
});

// node_modules/yaml/dist/nodes/YAMLMap.js
var require_YAMLMap = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLMap.js"(exports) {
    "use strict";
    var stringifyCollection = require_stringifyCollection();
    var addPairToJSMap = require_addPairToJSMap();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    function findPair(items, key) {
      const k = identity.isScalar(key) ? key.value : key;
      for (const it of items) {
        if (identity.isPair(it)) {
          if (it.key === key || it.key === k)
            return it;
          if (identity.isScalar(it.key) && it.key.value === k)
            return it;
        }
      }
      return void 0;
    }
    var YAMLMap = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:map";
      }
      constructor(schema) {
        super(identity.MAP, schema);
        this.items = [];
      }
      /**
       * A generic collection parsing method that can be extended
       * to other node classes that inherit from YAMLMap
       */
      static from(schema, obj, ctx) {
        const { keepUndefined, replacer } = ctx;
        const map = new this(schema);
        const add = (key, value) => {
          if (typeof replacer === "function")
            value = replacer.call(obj, key, value);
          else if (Array.isArray(replacer) && !replacer.includes(key))
            return;
          if (value !== void 0 || keepUndefined)
            map.items.push(Pair.createPair(key, value, ctx));
        };
        if (obj instanceof Map) {
          for (const [key, value] of obj)
            add(key, value);
        } else if (obj && typeof obj === "object") {
          for (const key of Object.keys(obj))
            add(key, obj[key]);
        }
        if (typeof schema.sortMapEntries === "function") {
          map.items.sort(schema.sortMapEntries);
        }
        return map;
      }
      /**
       * Adds a value to the collection.
       *
       * @param overwrite - If not set `true`, using a key that is already in the
       *   collection will throw. Otherwise, overwrites the previous value.
       */
      add(pair, overwrite) {
        let _pair;
        if (identity.isPair(pair))
          _pair = pair;
        else if (!pair || typeof pair !== "object" || !("key" in pair)) {
          _pair = new Pair.Pair(pair, pair?.value);
        } else
          _pair = new Pair.Pair(pair.key, pair.value);
        const prev = findPair(this.items, _pair.key);
        const sortEntries = this.schema?.sortMapEntries;
        if (prev) {
          if (!overwrite)
            throw new Error(`Key ${_pair.key} already set`);
          if (identity.isScalar(prev.value) && Scalar.isScalarValue(_pair.value))
            prev.value.value = _pair.value;
          else
            prev.value = _pair.value;
        } else if (sortEntries) {
          const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
          if (i === -1)
            this.items.push(_pair);
          else
            this.items.splice(i, 0, _pair);
        } else {
          this.items.push(_pair);
        }
      }
      delete(key) {
        const it = findPair(this.items, key);
        if (!it)
          return false;
        const del = this.items.splice(this.items.indexOf(it), 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const it = findPair(this.items, key);
        const node = it?.value;
        return (!keepScalar && identity.isScalar(node) ? node.value : node) ?? void 0;
      }
      has(key) {
        return !!findPair(this.items, key);
      }
      set(key, value) {
        this.add(new Pair.Pair(key, value), true);
      }
      /**
       * @param ctx - Conversion context, originally set in Document#toJS()
       * @param {Class} Type - If set, forces the returned collection type
       * @returns Instance of Type, Map, or Object
       */
      toJSON(_, ctx, Type) {
        const map = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const item of this.items)
          addPairToJSMap.addPairToJSMap(ctx, map, item);
        return map;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        for (const item of this.items) {
          if (!identity.isPair(item))
            throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
        }
        if (!ctx.allNullValues && this.hasAllNullValues(false))
          ctx = Object.assign({}, ctx, { allNullValues: true });
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "",
          flowChars: { start: "{", end: "}" },
          itemIndent: ctx.indent || "",
          onChompKeep,
          onComment
        });
      }
    };
    exports.YAMLMap = YAMLMap;
    exports.findPair = findPair;
  }
});

// node_modules/yaml/dist/schema/common/map.js
var require_map = __commonJS({
  "node_modules/yaml/dist/schema/common/map.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLMap = require_YAMLMap();
    var map = {
      collection: "map",
      default: true,
      nodeClass: YAMLMap.YAMLMap,
      tag: "tag:yaml.org,2002:map",
      resolve(map2, onError) {
        if (!identity.isMap(map2))
          onError("Expected a mapping for this tag");
        return map2;
      },
      createNode: (schema, obj, ctx) => YAMLMap.YAMLMap.from(schema, obj, ctx)
    };
    exports.map = map;
  }
});

// node_modules/yaml/dist/nodes/YAMLSeq.js
var require_YAMLSeq = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLSeq.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyCollection = require_stringifyCollection();
    var Collection = require_Collection();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var toJS = require_toJS();
    var YAMLSeq = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:seq";
      }
      constructor(schema) {
        super(identity.SEQ, schema);
        this.items = [];
      }
      add(value) {
        this.items.push(value);
      }
      /**
       * Removes a value from the collection.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       *
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return false;
        const del = this.items.splice(idx, 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return void 0;
        const it = this.items[idx];
        return !keepScalar && identity.isScalar(it) ? it.value : it;
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       */
      has(key) {
        const idx = asItemIndex(key);
        return typeof idx === "number" && idx < this.items.length;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       *
       * If `key` does not contain a representation of an integer, this will throw.
       * It may be wrapped in a `Scalar`.
       */
      set(key, value) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          throw new Error(`Expected a valid index, not ${key}.`);
        const prev = this.items[idx];
        if (identity.isScalar(prev) && Scalar.isScalarValue(value))
          prev.value = value;
        else
          this.items[idx] = value;
      }
      toJSON(_, ctx) {
        const seq = [];
        if (ctx?.onCreate)
          ctx.onCreate(seq);
        let i = 0;
        for (const item of this.items)
          seq.push(toJS.toJS(item, String(i++), ctx));
        return seq;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "- ",
          flowChars: { start: "[", end: "]" },
          itemIndent: (ctx.indent || "") + "  ",
          onChompKeep,
          onComment
        });
      }
      static from(schema, obj, ctx) {
        const { replacer } = ctx;
        const seq = new this(schema);
        if (obj && Symbol.iterator in Object(obj)) {
          let i = 0;
          for (let it of obj) {
            if (typeof replacer === "function") {
              const key = obj instanceof Set ? it : String(i++);
              it = replacer.call(obj, key, it);
            }
            seq.items.push(createNode.createNode(it, void 0, ctx));
          }
        }
        return seq;
      }
    };
    function asItemIndex(key) {
      let idx = identity.isScalar(key) ? key.value : key;
      if (idx && typeof idx === "string")
        idx = Number(idx);
      return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
    }
    exports.YAMLSeq = YAMLSeq;
  }
});

// node_modules/yaml/dist/schema/common/seq.js
var require_seq = __commonJS({
  "node_modules/yaml/dist/schema/common/seq.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLSeq = require_YAMLSeq();
    var seq = {
      collection: "seq",
      default: true,
      nodeClass: YAMLSeq.YAMLSeq,
      tag: "tag:yaml.org,2002:seq",
      resolve(seq2, onError) {
        if (!identity.isSeq(seq2))
          onError("Expected a sequence for this tag");
        return seq2;
      },
      createNode: (schema, obj, ctx) => YAMLSeq.YAMLSeq.from(schema, obj, ctx)
    };
    exports.seq = seq;
  }
});

// node_modules/yaml/dist/schema/common/string.js
var require_string = __commonJS({
  "node_modules/yaml/dist/schema/common/string.js"(exports) {
    "use strict";
    var stringifyString = require_stringifyString();
    var string = {
      identify: (value) => typeof value === "string",
      default: true,
      tag: "tag:yaml.org,2002:str",
      resolve: (str) => str,
      stringify(item, ctx, onComment, onChompKeep) {
        ctx = Object.assign({ actualString: true }, ctx);
        return stringifyString.stringifyString(item, ctx, onComment, onChompKeep);
      }
    };
    exports.string = string;
  }
});

// node_modules/yaml/dist/schema/common/null.js
var require_null = __commonJS({
  "node_modules/yaml/dist/schema/common/null.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var nullTag = {
      identify: (value) => value == null,
      createNode: () => new Scalar.Scalar(null),
      default: true,
      tag: "tag:yaml.org,2002:null",
      test: /^(?:~|[Nn]ull|NULL)?$/,
      resolve: () => new Scalar.Scalar(null),
      stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
    };
    exports.nullTag = nullTag;
  }
});

// node_modules/yaml/dist/schema/core/bool.js
var require_bool = __commonJS({
  "node_modules/yaml/dist/schema/core/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var boolTag = {
      identify: (value) => typeof value === "boolean",
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
      resolve: (str) => new Scalar.Scalar(str[0] === "t" || str[0] === "T"),
      stringify({ source, value }, ctx) {
        if (source && boolTag.test.test(source)) {
          const sv = source[0] === "t" || source[0] === "T";
          if (value === sv)
            return source;
        }
        return value ? ctx.options.trueStr : ctx.options.falseStr;
      }
    };
    exports.boolTag = boolTag;
  }
});

// node_modules/yaml/dist/stringify/stringifyNumber.js
var require_stringifyNumber = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyNumber.js"(exports) {
    "use strict";
    function stringifyNumber({ format, minFractionDigits, tag: tag2, value }) {
      if (typeof value === "bigint")
        return String(value);
      const num4 = typeof value === "number" ? value : Number(value);
      if (!isFinite(num4))
        return isNaN(num4) ? ".nan" : num4 < 0 ? "-.inf" : ".inf";
      let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
      if (!format && minFractionDigits && (!tag2 || tag2 === "tag:yaml.org,2002:float") && /^-?\d/.test(n) && !n.includes("e")) {
        let i = n.indexOf(".");
        if (i < 0) {
          i = n.length;
          n += ".";
        }
        let d = minFractionDigits - (n.length - i - 1);
        while (d-- > 0)
          n += "0";
      }
      return n;
    }
    exports.stringifyNumber = stringifyNumber;
  }
});

// node_modules/yaml/dist/schema/core/float.js
var require_float = __commonJS({
  "node_modules/yaml/dist/schema/core/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
      resolve: (str) => parseFloat(str),
      stringify(node) {
        const num4 = Number(node.value);
        return isFinite(num4) ? num4.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
      resolve(str) {
        const node = new Scalar.Scalar(parseFloat(str));
        const dot = str.indexOf(".");
        if (dot !== -1 && str[str.length - 1] === "0")
          node.minFractionDigits = str.length - dot - 1;
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/core/int.js
var require_int = __commonJS({
  "node_modules/yaml/dist/schema/core/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    var intResolve = (str, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str.substring(offset), radix);
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value) && value >= 0)
        return prefix + value.toString(radix);
      return stringifyNumber.stringifyNumber(node);
    }
    var intOct = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^0o[0-7]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 8, opt),
      stringify: (node) => intStringify(node, 8, "0o")
    };
    var int2 = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^0x[0-9a-fA-F]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int2;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/core/schema.js
var require_schema = __commonJS({
  "node_modules/yaml/dist/schema/core/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int2 = require_int();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.boolTag,
      int2.intOct,
      int2.int,
      int2.intHex,
      float.floatNaN,
      float.floatExp,
      float.float
    ];
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/json/schema.js
var require_schema2 = __commonJS({
  "node_modules/yaml/dist/schema/json/schema.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var map = require_map();
    var seq = require_seq();
    function intIdentify(value) {
      return typeof value === "bigint" || Number.isInteger(value);
    }
    var stringifyJSON = ({ value }) => JSON.stringify(value);
    var jsonScalars = [
      {
        identify: (value) => typeof value === "string",
        default: true,
        tag: "tag:yaml.org,2002:str",
        resolve: (str) => str,
        stringify: stringifyJSON
      },
      {
        identify: (value) => value == null,
        createNode: () => new Scalar.Scalar(null),
        default: true,
        tag: "tag:yaml.org,2002:null",
        test: /^null$/,
        resolve: () => null,
        stringify: stringifyJSON
      },
      {
        identify: (value) => typeof value === "boolean",
        default: true,
        tag: "tag:yaml.org,2002:bool",
        test: /^true$|^false$/,
        resolve: (str) => str === "true",
        stringify: stringifyJSON
      },
      {
        identify: intIdentify,
        default: true,
        tag: "tag:yaml.org,2002:int",
        test: /^-?(?:0|[1-9][0-9]*)$/,
        resolve: (str, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str, 10),
        stringify: ({ value }) => intIdentify(value) ? value.toString() : JSON.stringify(value)
      },
      {
        identify: (value) => typeof value === "number",
        default: true,
        tag: "tag:yaml.org,2002:float",
        test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
        resolve: (str) => parseFloat(str),
        stringify: stringifyJSON
      }
    ];
    var jsonError = {
      default: true,
      tag: "",
      test: /^/,
      resolve(str, onError) {
        onError(`Unresolved plain scalar ${JSON.stringify(str)}`);
        return str;
      }
    };
    var schema = [map.map, seq.seq].concat(jsonScalars, jsonError);
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/binary.js
var require_binary = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/binary.js"(exports) {
    "use strict";
    var node_buffer = __require("buffer");
    var Scalar = require_Scalar();
    var stringifyString = require_stringifyString();
    var binary = {
      identify: (value) => value instanceof Uint8Array,
      // Buffer inherits from Uint8Array
      default: false,
      tag: "tag:yaml.org,2002:binary",
      /**
       * Returns a Buffer in node and an Uint8Array in browsers
       *
       * To use the resulting buffer as an image, you'll want to do something like:
       *
       *   const blob = new Blob([buffer], { type: 'image/jpeg' })
       *   document.querySelector('#photo').src = URL.createObjectURL(blob)
       */
      resolve(src, onError) {
        if (typeof node_buffer.Buffer === "function") {
          return node_buffer.Buffer.from(src, "base64");
        } else if (typeof atob === "function") {
          const str = atob(src.replace(/[\n\r]/g, ""));
          const buffer = new Uint8Array(str.length);
          for (let i = 0; i < str.length; ++i)
            buffer[i] = str.charCodeAt(i);
          return buffer;
        } else {
          onError("This environment does not support reading binary tags; either Buffer or atob is required");
          return src;
        }
      },
      stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
        if (!value)
          return "";
        const buf = value;
        let str;
        if (typeof node_buffer.Buffer === "function") {
          str = buf instanceof node_buffer.Buffer ? buf.toString("base64") : node_buffer.Buffer.from(buf.buffer).toString("base64");
        } else if (typeof btoa === "function") {
          let s = "";
          for (let i = 0; i < buf.length; ++i)
            s += String.fromCharCode(buf[i]);
          str = btoa(s);
        } else {
          throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
        }
        type ?? (type = Scalar.Scalar.BLOCK_LITERAL);
        if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
          const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
          const n = Math.ceil(str.length / lineWidth);
          const lines = new Array(n);
          for (let i = 0, o = 0; i < n; ++i, o += lineWidth) {
            lines[i] = str.substr(o, lineWidth);
          }
          str = lines.join(type === Scalar.Scalar.BLOCK_LITERAL ? "\n" : " ");
        }
        return stringifyString.stringifyString({ comment, type, value: str }, ctx, onComment, onChompKeep);
      }
    };
    exports.binary = binary;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/pairs.js
var require_pairs = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/pairs.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLSeq = require_YAMLSeq();
    function resolvePairs(seq, onError) {
      if (identity.isSeq(seq)) {
        for (let i = 0; i < seq.items.length; ++i) {
          let item = seq.items[i];
          if (identity.isPair(item))
            continue;
          else if (identity.isMap(item)) {
            if (item.items.length > 1)
              onError("Each pair must have its own sequence indicator");
            const pair = item.items[0] || new Pair.Pair(new Scalar.Scalar(null));
            if (item.commentBefore)
              pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
            if (item.comment) {
              const cn = pair.value ?? pair.key;
              cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
            }
            item = pair;
          }
          seq.items[i] = identity.isPair(item) ? item : new Pair.Pair(item);
        }
      } else
        onError("Expected a sequence for this tag");
      return seq;
    }
    function createPairs(schema, iterable, ctx) {
      const { replacer } = ctx;
      const pairs2 = new YAMLSeq.YAMLSeq(schema);
      pairs2.tag = "tag:yaml.org,2002:pairs";
      let i = 0;
      if (iterable && Symbol.iterator in Object(iterable))
        for (let it of iterable) {
          if (typeof replacer === "function")
            it = replacer.call(iterable, String(i++), it);
          let key, value;
          if (Array.isArray(it)) {
            if (it.length === 2) {
              key = it[0];
              value = it[1];
            } else
              throw new TypeError(`Expected [key, value] tuple: ${it}`);
          } else if (it && it instanceof Object) {
            const keys = Object.keys(it);
            if (keys.length === 1) {
              key = keys[0];
              value = it[key];
            } else {
              throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
            }
          } else {
            key = it;
          }
          pairs2.items.push(Pair.createPair(key, value, ctx));
        }
      return pairs2;
    }
    var pairs = {
      collection: "seq",
      default: false,
      tag: "tag:yaml.org,2002:pairs",
      resolve: resolvePairs,
      createNode: createPairs
    };
    exports.createPairs = createPairs;
    exports.pairs = pairs;
    exports.resolvePairs = resolvePairs;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/omap.js
var require_omap = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/omap.js"(exports) {
    "use strict";
    var identity = require_identity();
    var toJS = require_toJS();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var pairs = require_pairs();
    var YAMLOMap = class _YAMLOMap extends YAMLSeq.YAMLSeq {
      constructor() {
        super();
        this.add = YAMLMap.YAMLMap.prototype.add.bind(this);
        this.delete = YAMLMap.YAMLMap.prototype.delete.bind(this);
        this.get = YAMLMap.YAMLMap.prototype.get.bind(this);
        this.has = YAMLMap.YAMLMap.prototype.has.bind(this);
        this.set = YAMLMap.YAMLMap.prototype.set.bind(this);
        this.tag = _YAMLOMap.tag;
      }
      /**
       * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
       * but TypeScript won't allow widening the signature of a child method.
       */
      toJSON(_, ctx) {
        if (!ctx)
          return super.toJSON(_);
        const map = /* @__PURE__ */ new Map();
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const pair of this.items) {
          let key, value;
          if (identity.isPair(pair)) {
            key = toJS.toJS(pair.key, "", ctx);
            value = toJS.toJS(pair.value, key, ctx);
          } else {
            key = toJS.toJS(pair, "", ctx);
          }
          if (map.has(key))
            throw new Error("Ordered maps must not include duplicate keys");
          map.set(key, value);
        }
        return map;
      }
      static from(schema, iterable, ctx) {
        const pairs$1 = pairs.createPairs(schema, iterable, ctx);
        const omap2 = new this();
        omap2.items = pairs$1.items;
        return omap2;
      }
    };
    YAMLOMap.tag = "tag:yaml.org,2002:omap";
    var omap = {
      collection: "seq",
      identify: (value) => value instanceof Map,
      nodeClass: YAMLOMap,
      default: false,
      tag: "tag:yaml.org,2002:omap",
      resolve(seq, onError) {
        const pairs$1 = pairs.resolvePairs(seq, onError);
        const seenKeys = [];
        for (const { key } of pairs$1.items) {
          if (identity.isScalar(key)) {
            if (seenKeys.includes(key.value)) {
              onError(`Ordered maps must not include duplicate keys: ${key.value}`);
            } else {
              seenKeys.push(key.value);
            }
          }
        }
        return Object.assign(new YAMLOMap(), pairs$1);
      },
      createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
    };
    exports.YAMLOMap = YAMLOMap;
    exports.omap = omap;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/bool.js
var require_bool2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function boolStringify({ value, source }, ctx) {
      const boolObj = value ? trueTag : falseTag;
      if (source && boolObj.test.test(source))
        return source;
      return value ? ctx.options.trueStr : ctx.options.falseStr;
    }
    var trueTag = {
      identify: (value) => value === true,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
      resolve: () => new Scalar.Scalar(true),
      stringify: boolStringify
    };
    var falseTag = {
      identify: (value) => value === false,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
      resolve: () => new Scalar.Scalar(false),
      stringify: boolStringify
    };
    exports.falseTag = falseTag;
    exports.trueTag = trueTag;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/float.js
var require_float2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
      resolve: (str) => parseFloat(str.replace(/_/g, "")),
      stringify(node) {
        const num4 = Number(node.value);
        return isFinite(num4) ? num4.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
      resolve(str) {
        const node = new Scalar.Scalar(parseFloat(str.replace(/_/g, "")));
        const dot = str.indexOf(".");
        if (dot !== -1) {
          const f2 = str.substring(dot + 1).replace(/_/g, "");
          if (f2[f2.length - 1] === "0")
            node.minFractionDigits = f2.length;
        }
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/int.js
var require_int2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    function intResolve(str, offset, radix, { intAsBigInt }) {
      const sign = str[0];
      if (sign === "-" || sign === "+")
        offset += 1;
      str = str.substring(offset).replace(/_/g, "");
      if (intAsBigInt) {
        switch (radix) {
          case 2:
            str = `0b${str}`;
            break;
          case 8:
            str = `0o${str}`;
            break;
          case 16:
            str = `0x${str}`;
            break;
        }
        const n2 = BigInt(str);
        return sign === "-" ? BigInt(-1) * n2 : n2;
      }
      const n = parseInt(str, radix);
      return sign === "-" ? -1 * n : n;
    }
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value)) {
        const str = value.toString(radix);
        return value < 0 ? "-" + prefix + str.substr(1) : prefix + str;
      }
      return stringifyNumber.stringifyNumber(node);
    }
    var intBin = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "BIN",
      test: /^[-+]?0b[0-1_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 2, opt),
      stringify: (node) => intStringify(node, 2, "0b")
    };
    var intOct = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^[-+]?0[0-7_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 1, 8, opt),
      stringify: (node) => intStringify(node, 8, "0")
    };
    var int2 = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9][0-9_]*$/,
      resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^[-+]?0x[0-9a-fA-F_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int2;
    exports.intBin = intBin;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/set.js
var require_set = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/set.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSet = class _YAMLSet extends YAMLMap.YAMLMap {
      constructor(schema) {
        super(schema);
        this.tag = _YAMLSet.tag;
      }
      add(key) {
        let pair;
        if (identity.isPair(key))
          pair = key;
        else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null)
          pair = new Pair.Pair(key.key, null);
        else
          pair = new Pair.Pair(key, null);
        const prev = YAMLMap.findPair(this.items, pair.key);
        if (!prev)
          this.items.push(pair);
      }
      /**
       * If `keepPair` is `true`, returns the Pair matching `key`.
       * Otherwise, returns the value of that Pair's key.
       */
      get(key, keepPair) {
        const pair = YAMLMap.findPair(this.items, key);
        return !keepPair && identity.isPair(pair) ? identity.isScalar(pair.key) ? pair.key.value : pair.key : pair;
      }
      set(key, value) {
        if (typeof value !== "boolean")
          throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
        const prev = YAMLMap.findPair(this.items, key);
        if (prev && !value) {
          this.items.splice(this.items.indexOf(prev), 1);
        } else if (!prev && value) {
          this.items.push(new Pair.Pair(key));
        }
      }
      toJSON(_, ctx) {
        return super.toJSON(_, ctx, Set);
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        if (this.hasAllNullValues(true))
          return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
        else
          throw new Error("Set items must all have null values");
      }
      static from(schema, iterable, ctx) {
        const { replacer } = ctx;
        const set2 = new this(schema);
        if (iterable && Symbol.iterator in Object(iterable))
          for (let value of iterable) {
            if (typeof replacer === "function")
              value = replacer.call(iterable, value, value);
            set2.items.push(Pair.createPair(value, null, ctx));
          }
        return set2;
      }
    };
    YAMLSet.tag = "tag:yaml.org,2002:set";
    var set = {
      collection: "map",
      identify: (value) => value instanceof Set,
      nodeClass: YAMLSet,
      default: false,
      tag: "tag:yaml.org,2002:set",
      createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
      resolve(map, onError) {
        if (identity.isMap(map)) {
          if (map.hasAllNullValues(true))
            return Object.assign(new YAMLSet(), map);
          else
            onError("Set items must all have null values");
        } else
          onError("Expected a mapping for this tag");
        return map;
      }
    };
    exports.YAMLSet = YAMLSet;
    exports.set = set;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/timestamp.js
var require_timestamp = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/timestamp.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    function parseSexagesimal(str, asBigInt) {
      const sign = str[0];
      const parts = sign === "-" || sign === "+" ? str.substring(1) : str;
      const num4 = (n) => asBigInt ? BigInt(n) : Number(n);
      const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num4(60) + num4(p), num4(0));
      return sign === "-" ? num4(-1) * res : res;
    }
    function stringifySexagesimal(node) {
      let { value } = node;
      let num4 = (n) => n;
      if (typeof value === "bigint")
        num4 = (n) => BigInt(n);
      else if (isNaN(value) || !isFinite(value))
        return stringifyNumber.stringifyNumber(node);
      let sign = "";
      if (value < 0) {
        sign = "-";
        value *= num4(-1);
      }
      const _60 = num4(60);
      const parts = [value % _60];
      if (value < 60) {
        parts.unshift(0);
      } else {
        value = (value - parts[0]) / _60;
        parts.unshift(value % _60);
        if (value >= 60) {
          value = (value - parts[0]) / _60;
          parts.unshift(value);
        }
      }
      return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
    }
    var intTime = {
      identify: (value) => typeof value === "bigint" || Number.isInteger(value),
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
      resolve: (str, _onError, { intAsBigInt }) => parseSexagesimal(str, intAsBigInt),
      stringify: stringifySexagesimal
    };
    var floatTime = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
      resolve: (str) => parseSexagesimal(str, false),
      stringify: stringifySexagesimal
    };
    var timestamp = {
      identify: (value) => value instanceof Date,
      default: true,
      tag: "tag:yaml.org,2002:timestamp",
      // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
      // may be omitted altogether, resulting in a date format. In such a case, the time part is
      // assumed to be 00:00:00Z (start of day, UTC).
      test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
      resolve(str) {
        const match = str.match(timestamp.test);
        if (!match)
          throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
        const [, year, month, day, hour, minute, second] = match.map(Number);
        const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
        let date2 = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
        const tz = match[8];
        if (tz && tz !== "Z") {
          let d = parseSexagesimal(tz, false);
          if (Math.abs(d) < 30)
            d *= 60;
          date2 -= 6e4 * d;
        }
        return new Date(date2);
      },
      stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
    };
    exports.floatTime = floatTime;
    exports.intTime = intTime;
    exports.timestamp = timestamp;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/schema.js
var require_schema3 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var binary = require_binary();
    var bool = require_bool2();
    var float = require_float2();
    var int2 = require_int2();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var set = require_set();
    var timestamp = require_timestamp();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.trueTag,
      bool.falseTag,
      int2.intBin,
      int2.intOct,
      int2.int,
      int2.intHex,
      float.floatNaN,
      float.floatExp,
      float.float,
      binary.binary,
      merge.merge,
      omap.omap,
      pairs.pairs,
      set.set,
      timestamp.intTime,
      timestamp.floatTime,
      timestamp.timestamp
    ];
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/tags.js
var require_tags = __commonJS({
  "node_modules/yaml/dist/schema/tags.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int2 = require_int();
    var schema = require_schema();
    var schema$1 = require_schema2();
    var binary = require_binary();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var schema$2 = require_schema3();
    var set = require_set();
    var timestamp = require_timestamp();
    var schemas = /* @__PURE__ */ new Map([
      ["core", schema.schema],
      ["failsafe", [map.map, seq.seq, string.string]],
      ["json", schema$1.schema],
      ["yaml11", schema$2.schema],
      ["yaml-1.1", schema$2.schema]
    ]);
    var tagsByName = {
      binary: binary.binary,
      bool: bool.boolTag,
      float: float.float,
      floatExp: float.floatExp,
      floatNaN: float.floatNaN,
      floatTime: timestamp.floatTime,
      int: int2.int,
      intHex: int2.intHex,
      intOct: int2.intOct,
      intTime: timestamp.intTime,
      map: map.map,
      merge: merge.merge,
      null: _null.nullTag,
      omap: omap.omap,
      pairs: pairs.pairs,
      seq: seq.seq,
      set: set.set,
      timestamp: timestamp.timestamp
    };
    var coreKnownTags = {
      "tag:yaml.org,2002:binary": binary.binary,
      "tag:yaml.org,2002:merge": merge.merge,
      "tag:yaml.org,2002:omap": omap.omap,
      "tag:yaml.org,2002:pairs": pairs.pairs,
      "tag:yaml.org,2002:set": set.set,
      "tag:yaml.org,2002:timestamp": timestamp.timestamp
    };
    function getTags(customTags, schemaName, addMergeTag) {
      const schemaTags = schemas.get(schemaName);
      if (schemaTags && !customTags) {
        return addMergeTag && !schemaTags.includes(merge.merge) ? schemaTags.concat(merge.merge) : schemaTags.slice();
      }
      let tags = schemaTags;
      if (!tags) {
        if (Array.isArray(customTags))
          tags = [];
        else {
          const keys = Array.from(schemas.keys()).filter((key) => key !== "yaml11").map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
        }
      }
      if (Array.isArray(customTags)) {
        for (const tag2 of customTags)
          tags = tags.concat(tag2);
      } else if (typeof customTags === "function") {
        tags = customTags(tags.slice());
      }
      if (addMergeTag)
        tags = tags.concat(merge.merge);
      return tags.reduce((tags2, tag2) => {
        const tagObj = typeof tag2 === "string" ? tagsByName[tag2] : tag2;
        if (!tagObj) {
          const tagName = JSON.stringify(tag2);
          const keys = Object.keys(tagsByName).map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
        }
        if (!tags2.includes(tagObj))
          tags2.push(tagObj);
        return tags2;
      }, []);
    }
    exports.coreKnownTags = coreKnownTags;
    exports.getTags = getTags;
  }
});

// node_modules/yaml/dist/schema/Schema.js
var require_Schema = __commonJS({
  "node_modules/yaml/dist/schema/Schema.js"(exports) {
    "use strict";
    var identity = require_identity();
    var map = require_map();
    var seq = require_seq();
    var string = require_string();
    var tags = require_tags();
    var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
    var Schema = class _Schema {
      constructor({ compat, customTags, merge, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
        this.compat = Array.isArray(compat) ? tags.getTags(compat, "compat") : compat ? tags.getTags(null, compat) : null;
        this.name = typeof schema === "string" && schema || "core";
        this.knownTags = resolveKnownTags ? tags.coreKnownTags : {};
        this.tags = tags.getTags(customTags, this.name, merge);
        this.toStringOptions = toStringDefaults ?? null;
        Object.defineProperty(this, identity.MAP, { value: map.map });
        Object.defineProperty(this, identity.SCALAR, { value: string.string });
        Object.defineProperty(this, identity.SEQ, { value: seq.seq });
        this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
      }
      clone() {
        const copy = Object.create(_Schema.prototype, Object.getOwnPropertyDescriptors(this));
        copy.tags = this.tags.slice();
        return copy;
      }
    };
    exports.Schema = Schema;
  }
});

// node_modules/yaml/dist/stringify/stringifyDocument.js
var require_stringifyDocument = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyDocument.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyDocument(doc, options) {
      const lines = [];
      let hasDirectives = options.directives === true;
      if (options.directives !== false && doc.directives) {
        const dir = doc.directives.toString(doc);
        if (dir) {
          lines.push(dir);
          hasDirectives = true;
        } else if (doc.directives.docStart)
          hasDirectives = true;
      }
      if (hasDirectives)
        lines.push("---");
      const ctx = stringify.createStringifyContext(doc, options);
      const { commentString } = ctx.options;
      if (doc.commentBefore) {
        if (lines.length !== 1)
          lines.unshift("");
        const cs = commentString(doc.commentBefore);
        lines.unshift(stringifyComment.indentComment(cs, ""));
      }
      let chompKeep = false;
      let contentComment = null;
      if (doc.contents) {
        if (identity.isNode(doc.contents)) {
          if (doc.contents.spaceBefore && hasDirectives)
            lines.push("");
          if (doc.contents.commentBefore) {
            const cs = commentString(doc.contents.commentBefore);
            lines.push(stringifyComment.indentComment(cs, ""));
          }
          ctx.forceBlockIndent = !!doc.comment;
          contentComment = doc.contents.comment;
        }
        const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
        let body = stringify.stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
        if (contentComment)
          body += stringifyComment.lineComment(body, "", commentString(contentComment));
        if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") {
          lines[lines.length - 1] = `--- ${body}`;
        } else
          lines.push(body);
      } else {
        lines.push(stringify.stringify(doc.contents, ctx));
      }
      if (doc.directives?.docEnd) {
        if (doc.comment) {
          const cs = commentString(doc.comment);
          if (cs.includes("\n")) {
            lines.push("...");
            lines.push(stringifyComment.indentComment(cs, ""));
          } else {
            lines.push(`... ${cs}`);
          }
        } else {
          lines.push("...");
        }
      } else {
        let dc = doc.comment;
        if (dc && chompKeep)
          dc = dc.replace(/^\n+/, "");
        if (dc) {
          if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "")
            lines.push("");
          lines.push(stringifyComment.indentComment(commentString(dc), ""));
        }
      }
      return lines.join("\n") + "\n";
    }
    exports.stringifyDocument = stringifyDocument;
  }
});

// node_modules/yaml/dist/doc/Document.js
var require_Document = __commonJS({
  "node_modules/yaml/dist/doc/Document.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var toJS = require_toJS();
    var Schema = require_Schema();
    var stringifyDocument = require_stringifyDocument();
    var anchors = require_anchors();
    var applyReviver = require_applyReviver();
    var createNode = require_createNode();
    var directives = require_directives();
    var Document = class _Document {
      constructor(value, replacer, options) {
        this.commentBefore = null;
        this.comment = null;
        this.errors = [];
        this.warnings = [];
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.DOC });
        let _replacer = null;
        if (typeof replacer === "function" || Array.isArray(replacer)) {
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const opt = Object.assign({
          intAsBigInt: false,
          keepSourceTokens: false,
          logLevel: "warn",
          prettyErrors: true,
          strict: true,
          stringKeys: false,
          uniqueKeys: true,
          version: "1.2"
        }, options);
        this.options = opt;
        let { version } = opt;
        if (options?._directives) {
          this.directives = options._directives.atDocument();
          if (this.directives.yaml.explicit)
            version = this.directives.yaml.version;
        } else
          this.directives = new directives.Directives({ version });
        this.setSchema(version, options);
        this.contents = value === void 0 ? null : this.createNode(value, _replacer, options);
      }
      /**
       * Create a deep copy of this Document and its contents.
       *
       * Custom Node values that inherit from `Object` still refer to their original instances.
       */
      clone() {
        const copy = Object.create(_Document.prototype, {
          [identity.NODE_TYPE]: { value: identity.DOC }
        });
        copy.commentBefore = this.commentBefore;
        copy.comment = this.comment;
        copy.errors = this.errors.slice();
        copy.warnings = this.warnings.slice();
        copy.options = Object.assign({}, this.options);
        if (this.directives)
          copy.directives = this.directives.clone();
        copy.schema = this.schema.clone();
        copy.contents = identity.isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** Adds a value to the document. */
      add(value) {
        if (assertCollection(this.contents))
          this.contents.add(value);
      }
      /** Adds a value to the document. */
      addIn(path, value) {
        if (assertCollection(this.contents))
          this.contents.addIn(path, value);
      }
      /**
       * Create a new `Alias` node, ensuring that the target `node` has the required anchor.
       *
       * If `node` already has an anchor, `name` is ignored.
       * Otherwise, the `node.anchor` value will be set to `name`,
       * or if an anchor with that name is already present in the document,
       * `name` will be used as a prefix for a new unique anchor.
       * If `name` is undefined, the generated anchor will use 'a' as a prefix.
       */
      createAlias(node, name) {
        if (!node.anchor) {
          const prev = anchors.anchorNames(this);
          node.anchor = // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          !name || prev.has(name) ? anchors.findNewAnchor(name || "a", prev) : name;
        }
        return new Alias.Alias(node.anchor);
      }
      createNode(value, replacer, options) {
        let _replacer = void 0;
        if (typeof replacer === "function") {
          value = replacer.call({ "": value }, "", value);
          _replacer = replacer;
        } else if (Array.isArray(replacer)) {
          const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
          const asStr = replacer.filter(keyToStr).map(String);
          if (asStr.length > 0)
            replacer = replacer.concat(asStr);
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag: tag2 } = options ?? {};
        const { onAnchor, setAnchors, sourceObjects } = anchors.createNodeAnchors(
          this,
          // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          anchorPrefix || "a"
        );
        const ctx = {
          aliasDuplicateObjects: aliasDuplicateObjects ?? true,
          keepUndefined: keepUndefined ?? false,
          onAnchor,
          onTagObj,
          replacer: _replacer,
          schema: this.schema,
          sourceObjects
        };
        const node = createNode.createNode(value, tag2, ctx);
        if (flow && identity.isCollection(node))
          node.flow = true;
        setAnchors();
        return node;
      }
      /**
       * Convert a key and a value into a `Pair` using the current schema,
       * recursively wrapping all values as `Scalar` or `Collection` nodes.
       */
      createPair(key, value, options = {}) {
        const k = this.createNode(key, null, options);
        const v = this.createNode(value, null, options);
        return new Pair.Pair(k, v);
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        return assertCollection(this.contents) ? this.contents.delete(key) : false;
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        if (Collection.isEmptyPath(path)) {
          if (this.contents == null)
            return false;
          this.contents = null;
          return true;
        }
        return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      get(key, keepScalar) {
        return identity.isCollection(this.contents) ? this.contents.get(key, keepScalar) : void 0;
      }
      /**
       * Returns item at `path`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        if (Collection.isEmptyPath(path))
          return !keepScalar && identity.isScalar(this.contents) ? this.contents.value : this.contents;
        return identity.isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : void 0;
      }
      /**
       * Checks if the document includes a value with the key `key`.
       */
      has(key) {
        return identity.isCollection(this.contents) ? this.contents.has(key) : false;
      }
      /**
       * Checks if the document includes a value at `path`.
       */
      hasIn(path) {
        if (Collection.isEmptyPath(path))
          return this.contents !== void 0;
        return identity.isCollection(this.contents) ? this.contents.hasIn(path) : false;
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      set(key, value) {
        if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, [key], value);
        } else if (assertCollection(this.contents)) {
          this.contents.set(key, value);
        }
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        if (Collection.isEmptyPath(path)) {
          this.contents = value;
        } else if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, Array.from(path), value);
        } else if (assertCollection(this.contents)) {
          this.contents.setIn(path, value);
        }
      }
      /**
       * Change the YAML version and schema used by the document.
       * A `null` version disables support for directives, explicit tags, anchors, and aliases.
       * It also requires the `schema` option to be given as a `Schema` instance value.
       *
       * Overrides all previously set schema options.
       */
      setSchema(version, options = {}) {
        if (typeof version === "number")
          version = String(version);
        let opt;
        switch (version) {
          case "1.1":
            if (this.directives)
              this.directives.yaml.version = "1.1";
            else
              this.directives = new directives.Directives({ version: "1.1" });
            opt = { resolveKnownTags: false, schema: "yaml-1.1" };
            break;
          case "1.2":
          case "next":
            if (this.directives)
              this.directives.yaml.version = version;
            else
              this.directives = new directives.Directives({ version });
            opt = { resolveKnownTags: true, schema: "core" };
            break;
          case null:
            if (this.directives)
              delete this.directives;
            opt = null;
            break;
          default: {
            const sv = JSON.stringify(version);
            throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
          }
        }
        if (options.schema instanceof Object)
          this.schema = options.schema;
        else if (opt)
          this.schema = new Schema.Schema(Object.assign(opt, options));
        else
          throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
      }
      // json & jsonArg are only used from toJSON()
      toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc: this,
          keep: !json,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this.contents, jsonArg ?? "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
      /**
       * A JSON representation of the document `contents`.
       *
       * @param jsonArg Used by `JSON.stringify` to indicate the array index or
       *   property name.
       */
      toJSON(jsonArg, onAnchor) {
        return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
      }
      /** A YAML representation of the document. */
      toString(options = {}) {
        if (this.errors.length > 0)
          throw new Error("Document with errors cannot be stringified");
        if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
          const s = JSON.stringify(options.indent);
          throw new Error(`"indent" option must be a positive integer, not ${s}`);
        }
        return stringifyDocument.stringifyDocument(this, options);
      }
    };
    function assertCollection(contents) {
      if (identity.isCollection(contents))
        return true;
      throw new Error("Expected a YAML collection as document contents");
    }
    exports.Document = Document;
  }
});

// node_modules/yaml/dist/errors.js
var require_errors = __commonJS({
  "node_modules/yaml/dist/errors.js"(exports) {
    "use strict";
    var YAMLError = class extends Error {
      constructor(name, pos, code, message) {
        super();
        this.name = name;
        this.code = code;
        this.message = message;
        this.pos = pos;
      }
    };
    var YAMLParseError = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLParseError", pos, code, message);
      }
    };
    var YAMLWarning = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLWarning", pos, code, message);
      }
    };
    var prettifyError = (src, lc) => (error) => {
      if (error.pos[0] === -1)
        return;
      error.linePos = error.pos.map((pos) => lc.linePos(pos));
      const { line, col } = error.linePos[0];
      error.message += ` at line ${line}, column ${col}`;
      let ci = col - 1;
      let lineStr = src.substring(lc.lineStarts[line - 1], lc.lineStarts[line]).replace(/[\n\r]+$/, "");
      if (ci >= 60 && lineStr.length > 80) {
        const trimStart = Math.min(ci - 39, lineStr.length - 79);
        lineStr = "\u2026" + lineStr.substring(trimStart);
        ci -= trimStart - 1;
      }
      if (lineStr.length > 80)
        lineStr = lineStr.substring(0, 79) + "\u2026";
      if (line > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
        let prev = src.substring(lc.lineStarts[line - 2], lc.lineStarts[line - 1]);
        if (prev.length > 80)
          prev = prev.substring(0, 79) + "\u2026\n";
        lineStr = prev + lineStr;
      }
      if (/[^ ]/.test(lineStr)) {
        let count = 1;
        const end = error.linePos[1];
        if (end?.line === line && end.col > col) {
          count = Math.max(1, Math.min(end.col - col, 80 - ci));
        }
        const pointer = " ".repeat(ci) + "^".repeat(count);
        error.message += `:

${lineStr}
${pointer}
`;
      }
    };
    exports.YAMLError = YAMLError;
    exports.YAMLParseError = YAMLParseError;
    exports.YAMLWarning = YAMLWarning;
    exports.prettifyError = prettifyError;
  }
});

// node_modules/yaml/dist/compose/resolve-props.js
var require_resolve_props = __commonJS({
  "node_modules/yaml/dist/compose/resolve-props.js"(exports) {
    "use strict";
    function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
      let spaceBefore = false;
      let atNewline = startOnNewline;
      let hasSpace = startOnNewline;
      let comment = "";
      let commentSep = "";
      let hasNewline = false;
      let reqSpace = false;
      let tab = null;
      let anchor = null;
      let tag2 = null;
      let newlineAfterProp = null;
      let comma = null;
      let found = null;
      let start = null;
      for (const token of tokens) {
        if (reqSpace) {
          if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
            onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
          reqSpace = false;
        }
        if (tab) {
          if (atNewline && token.type !== "comment" && token.type !== "newline") {
            onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
          }
          tab = null;
        }
        switch (token.type) {
          case "space":
            if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) {
              tab = token;
            }
            hasSpace = true;
            break;
          case "comment": {
            if (!hasSpace)
              onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
            const cb = token.source.substring(1) || " ";
            if (!comment)
              comment = cb;
            else
              comment += commentSep + cb;
            commentSep = "";
            atNewline = false;
            break;
          }
          case "newline":
            if (atNewline) {
              if (comment)
                comment += token.source;
              else if (!found || indicator !== "seq-item-ind")
                spaceBefore = true;
            } else
              commentSep += token.source;
            atNewline = true;
            hasNewline = true;
            if (anchor || tag2)
              newlineAfterProp = token;
            hasSpace = true;
            break;
          case "anchor":
            if (anchor)
              onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
            if (token.source.endsWith(":"))
              onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
            anchor = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          case "tag": {
            if (tag2)
              onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
            tag2 = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          }
          case indicator:
            if (anchor || tag2)
              onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
            if (found)
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
            found = token;
            atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
            hasSpace = false;
            break;
          case "comma":
            if (flow) {
              if (comma)
                onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
              comma = token;
              atNewline = false;
              hasSpace = false;
              break;
            }
          // else fallthrough
          default:
            onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
            atNewline = false;
            hasSpace = false;
        }
      }
      const last = tokens[tokens.length - 1];
      const end = last ? last.offset + last.source.length : offset;
      if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
        onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      }
      if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      return {
        comma,
        found,
        spaceBefore,
        comment,
        hasNewline,
        anchor,
        tag: tag2,
        newlineAfterProp,
        end,
        start: start ?? end
      };
    }
    exports.resolveProps = resolveProps;
  }
});

// node_modules/yaml/dist/compose/util-contains-newline.js
var require_util_contains_newline = __commonJS({
  "node_modules/yaml/dist/compose/util-contains-newline.js"(exports) {
    "use strict";
    function containsNewline(key) {
      if (!key)
        return null;
      switch (key.type) {
        case "alias":
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          if (key.source.includes("\n"))
            return true;
          if (key.end) {
            for (const st of key.end)
              if (st.type === "newline")
                return true;
          }
          return false;
        case "flow-collection":
          for (const it of key.items) {
            for (const st of it.start)
              if (st.type === "newline")
                return true;
            if (it.sep) {
              for (const st of it.sep)
                if (st.type === "newline")
                  return true;
            }
            if (containsNewline(it.key) || containsNewline(it.value))
              return true;
          }
          return false;
        default:
          return true;
      }
    }
    exports.containsNewline = containsNewline;
  }
});

// node_modules/yaml/dist/compose/util-flow-indent-check.js
var require_util_flow_indent_check = __commonJS({
  "node_modules/yaml/dist/compose/util-flow-indent-check.js"(exports) {
    "use strict";
    var utilContainsNewline = require_util_contains_newline();
    function flowIndentCheck(indent, fc, onError) {
      if (fc?.type === "flow-collection") {
        const end = fc.end[0];
        if (end.indent === indent && (end.source === "]" || end.source === "}") && utilContainsNewline.containsNewline(fc)) {
          const msg = "Flow end indicator should be more indented than parent";
          onError(end, "BAD_INDENT", msg, true);
        }
      }
    }
    exports.flowIndentCheck = flowIndentCheck;
  }
});

// node_modules/yaml/dist/compose/util-map-includes.js
var require_util_map_includes = __commonJS({
  "node_modules/yaml/dist/compose/util-map-includes.js"(exports) {
    "use strict";
    var identity = require_identity();
    function mapIncludes(ctx, items, search) {
      const { uniqueKeys } = ctx.options;
      if (uniqueKeys === false)
        return false;
      const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || identity.isScalar(a) && identity.isScalar(b) && a.value === b.value;
      return items.some((pair) => isEqual(pair.key, search));
    }
    exports.mapIncludes = mapIncludes;
  }
});

// node_modules/yaml/dist/compose/resolve-block-map.js
var require_resolve_block_map = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-map.js"(exports) {
    "use strict";
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    var utilMapIncludes = require_util_map_includes();
    var startColMsg = "All mapping items must start at the same column";
    function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag2) {
      const NodeClass = tag2?.nodeClass ?? YAMLMap.YAMLMap;
      const map = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      let offset = bm.offset;
      let commentEnd = null;
      for (const collItem of bm.items) {
        const { start, key, sep: sep2, value } = collItem;
        const keyProps = resolveProps.resolveProps(start, {
          indicator: "explicit-key-ind",
          next: key ?? sep2?.[0],
          offset,
          onError,
          parentIndent: bm.indent,
          startOnNewline: true
        });
        const implicitKey = !keyProps.found;
        if (implicitKey) {
          if (key) {
            if (key.type === "block-seq")
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
            else if ("indent" in key && key.indent !== bm.indent)
              onError(offset, "BAD_INDENT", startColMsg);
          }
          if (!keyProps.anchor && !keyProps.tag && !sep2) {
            commentEnd = keyProps.end;
            if (keyProps.comment) {
              if (map.comment)
                map.comment += "\n" + keyProps.comment;
              else
                map.comment = keyProps.comment;
            }
            continue;
          }
          if (keyProps.newlineAfterProp || utilContainsNewline.containsNewline(key)) {
            onError(key ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
          }
        } else if (keyProps.found?.indent !== bm.indent) {
          onError(offset, "BAD_INDENT", startColMsg);
        }
        ctx.atKey = true;
        const keyStart = keyProps.end;
        const keyNode = key ? composeNode(ctx, key, keyProps, onError) : composeEmptyNode(ctx, keyStart, start, null, keyProps, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bm.indent, key, onError);
        ctx.atKey = false;
        if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        const valueProps = resolveProps.resolveProps(sep2 ?? [], {
          indicator: "map-value-ind",
          next: value,
          offset: keyNode.range[2],
          onError,
          parentIndent: bm.indent,
          startOnNewline: !key || key.type === "block-scalar"
        });
        offset = valueProps.end;
        if (valueProps.found) {
          if (implicitKey) {
            if (value?.type === "block-map" && !valueProps.hasNewline)
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
            if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
              onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep2, null, valueProps, onError);
          if (ctx.schema.compat)
            utilFlowIndentCheck.flowIndentCheck(bm.indent, value, onError);
          offset = valueNode.range[2];
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        } else {
          if (implicitKey)
            onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
          if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        }
      }
      if (commentEnd && commentEnd < offset)
        onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
      map.range = [bm.offset, offset, commentEnd ?? offset];
      return map;
    }
    exports.resolveBlockMap = resolveBlockMap;
  }
});

// node_modules/yaml/dist/compose/resolve-block-seq.js
var require_resolve_block_seq = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-seq.js"(exports) {
    "use strict";
    var YAMLSeq = require_YAMLSeq();
    var resolveProps = require_resolve_props();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag2) {
      const NodeClass = tag2?.nodeClass ?? YAMLSeq.YAMLSeq;
      const seq = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = bs.offset;
      let commentEnd = null;
      for (const { start, value } of bs.items) {
        const props = resolveProps.resolveProps(start, {
          indicator: "seq-item-ind",
          next: value,
          offset,
          onError,
          parentIndent: bs.indent,
          startOnNewline: true
        });
        if (!props.found) {
          if (props.anchor || props.tag || value) {
            if (value?.type === "block-seq")
              onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
            else
              onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
          } else {
            commentEnd = props.end;
            if (props.comment)
              seq.comment = props.comment;
            continue;
          }
        }
        const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bs.indent, value, onError);
        offset = node.range[2];
        seq.items.push(node);
      }
      seq.range = [bs.offset, offset, commentEnd ?? offset];
      return seq;
    }
    exports.resolveBlockSeq = resolveBlockSeq;
  }
});

// node_modules/yaml/dist/compose/resolve-end.js
var require_resolve_end = __commonJS({
  "node_modules/yaml/dist/compose/resolve-end.js"(exports) {
    "use strict";
    function resolveEnd(end, offset, reqSpace, onError) {
      let comment = "";
      if (end) {
        let hasSpace = false;
        let sep2 = "";
        for (const token of end) {
          const { source, type } = token;
          switch (type) {
            case "space":
              hasSpace = true;
              break;
            case "comment": {
              if (reqSpace && !hasSpace)
                onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
              const cb = source.substring(1) || " ";
              if (!comment)
                comment = cb;
              else
                comment += sep2 + cb;
              sep2 = "";
              break;
            }
            case "newline":
              if (comment)
                sep2 += source;
              hasSpace = true;
              break;
            default:
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
          }
          offset += source.length;
        }
      }
      return { comment, offset };
    }
    exports.resolveEnd = resolveEnd;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-collection.js
var require_resolve_flow_collection = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilMapIncludes = require_util_map_includes();
    var blockMsg = "Block collections are not allowed within flow collections";
    var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
    function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag2) {
      const isMap = fc.start.source === "{";
      const fcName = isMap ? "flow map" : "flow sequence";
      const NodeClass = tag2?.nodeClass ?? (isMap ? YAMLMap.YAMLMap : YAMLSeq.YAMLSeq);
      const coll = new NodeClass(ctx.schema);
      coll.flow = true;
      const atRoot = ctx.atRoot;
      if (atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = fc.offset + fc.start.source.length;
      for (let i = 0; i < fc.items.length; ++i) {
        const collItem = fc.items[i];
        const { start, key, sep: sep2, value } = collItem;
        const props = resolveProps.resolveProps(start, {
          flow: fcName,
          indicator: "explicit-key-ind",
          next: key ?? sep2?.[0],
          offset,
          onError,
          parentIndent: fc.indent,
          startOnNewline: false
        });
        if (!props.found) {
          if (!props.anchor && !props.tag && !sep2 && !value) {
            if (i === 0 && props.comma)
              onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
            else if (i < fc.items.length - 1)
              onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
            if (props.comment) {
              if (coll.comment)
                coll.comment += "\n" + props.comment;
              else
                coll.comment = props.comment;
            }
            offset = props.end;
            continue;
          }
          if (!isMap && ctx.options.strict && utilContainsNewline.containsNewline(key))
            onError(
              key,
              // checked by containsNewline()
              "MULTILINE_IMPLICIT_KEY",
              "Implicit keys of flow sequence pairs need to be on a single line"
            );
        }
        if (i === 0) {
          if (props.comma)
            onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        } else {
          if (!props.comma)
            onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
          if (props.comment) {
            let prevItemComment = "";
            loop: for (const st of start) {
              switch (st.type) {
                case "comma":
                case "space":
                  break;
                case "comment":
                  prevItemComment = st.source.substring(1);
                  break loop;
                default:
                  break loop;
              }
            }
            if (prevItemComment) {
              let prev = coll.items[coll.items.length - 1];
              if (identity.isPair(prev))
                prev = prev.value ?? prev.key;
              if (prev.comment)
                prev.comment += "\n" + prevItemComment;
              else
                prev.comment = prevItemComment;
              props.comment = props.comment.substring(prevItemComment.length + 1);
            }
          }
        }
        if (!isMap && !sep2 && !props.found) {
          const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep2, null, props, onError);
          coll.items.push(valueNode);
          offset = valueNode.range[2];
          if (isBlock(value))
            onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
        } else {
          ctx.atKey = true;
          const keyStart = props.end;
          const keyNode = key ? composeNode(ctx, key, props, onError) : composeEmptyNode(ctx, keyStart, start, null, props, onError);
          if (isBlock(key))
            onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
          ctx.atKey = false;
          const valueProps = resolveProps.resolveProps(sep2 ?? [], {
            flow: fcName,
            indicator: "map-value-ind",
            next: value,
            offset: keyNode.range[2],
            onError,
            parentIndent: fc.indent,
            startOnNewline: false
          });
          if (valueProps.found) {
            if (!isMap && !props.found && ctx.options.strict) {
              if (sep2)
                for (const st of sep2) {
                  if (st === valueProps.found)
                    break;
                  if (st.type === "newline") {
                    onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                    break;
                  }
                }
              if (props.start < valueProps.found.offset - 1024)
                onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
            }
          } else if (value) {
            if ("source" in value && value.source?.[0] === ":")
              onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
            else
              onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep2, null, valueProps, onError) : null;
          if (valueNode) {
            if (isBlock(value))
              onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
          } else if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          if (isMap) {
            const map = coll;
            if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
              onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
            map.items.push(pair);
          } else {
            const map = new YAMLMap.YAMLMap(ctx.schema);
            map.flow = true;
            map.items.push(pair);
            const endRange = (valueNode ?? keyNode).range;
            map.range = [keyNode.range[0], endRange[1], endRange[2]];
            coll.items.push(map);
          }
          offset = valueNode ? valueNode.range[2] : valueProps.end;
        }
      }
      const expectedEnd = isMap ? "}" : "]";
      const [ce, ...ee] = fc.end;
      let cePos = offset;
      if (ce?.source === expectedEnd)
        cePos = ce.offset + ce.source.length;
      else {
        const name = fcName[0].toUpperCase() + fcName.substring(1);
        const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
        onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
        if (ce && ce.source.length !== 1)
          ee.unshift(ce);
      }
      if (ee.length > 0) {
        const end = resolveEnd.resolveEnd(ee, cePos, ctx.options.strict, onError);
        if (end.comment) {
          if (coll.comment)
            coll.comment += "\n" + end.comment;
          else
            coll.comment = end.comment;
        }
        coll.range = [fc.offset, cePos, end.offset];
      } else {
        coll.range = [fc.offset, cePos, cePos];
      }
      return coll;
    }
    exports.resolveFlowCollection = resolveFlowCollection;
  }
});

// node_modules/yaml/dist/compose/compose-collection.js
var require_compose_collection = __commonJS({
  "node_modules/yaml/dist/compose/compose-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveBlockMap = require_resolve_block_map();
    var resolveBlockSeq = require_resolve_block_seq();
    var resolveFlowCollection = require_resolve_flow_collection();
    function resolveCollection(CN, ctx, token, onError, tagName, tag2) {
      const coll = token.type === "block-map" ? resolveBlockMap.resolveBlockMap(CN, ctx, token, onError, tag2) : token.type === "block-seq" ? resolveBlockSeq.resolveBlockSeq(CN, ctx, token, onError, tag2) : resolveFlowCollection.resolveFlowCollection(CN, ctx, token, onError, tag2);
      const Coll = coll.constructor;
      if (tagName === "!" || tagName === Coll.tagName) {
        coll.tag = Coll.tagName;
        return coll;
      }
      if (tagName)
        coll.tag = tagName;
      return coll;
    }
    function composeCollection(CN, ctx, token, props, onError) {
      const tagToken = props.tag;
      const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
      if (token.type === "block-seq") {
        const { anchor, newlineAfterProp: nl } = props;
        const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
        if (lastProp && (!nl || nl.offset < lastProp.offset)) {
          const message = "Missing newline after block sequence props";
          onError(lastProp, "MISSING_CHAR", message);
        }
      }
      const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
      if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.YAMLSeq.tagName && expType === "seq") {
        return resolveCollection(CN, ctx, token, onError, tagName);
      }
      let tag2 = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
      if (!tag2) {
        const kt = ctx.schema.knownTags[tagName];
        if (kt?.collection === expType) {
          ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
          tag2 = kt;
        } else {
          if (kt) {
            onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
          } else {
            onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
          }
          return resolveCollection(CN, ctx, token, onError, tagName);
        }
      }
      const coll = resolveCollection(CN, ctx, token, onError, tagName, tag2);
      const res = tag2.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
      const node = identity.isNode(res) ? res : new Scalar.Scalar(res);
      node.range = coll.range;
      node.tag = tagName;
      if (tag2?.format)
        node.format = tag2.format;
      return node;
    }
    exports.composeCollection = composeCollection;
  }
});

// node_modules/yaml/dist/compose/resolve-block-scalar.js
var require_resolve_block_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function resolveBlockScalar(ctx, scalar, onError) {
      const start = scalar.offset;
      const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
      if (!header)
        return { value: "", type: null, comment: "", range: [start, start, start] };
      const type = header.mode === ">" ? Scalar.Scalar.BLOCK_FOLDED : Scalar.Scalar.BLOCK_LITERAL;
      const lines = scalar.source ? splitLines(scalar.source) : [];
      let chompStart = lines.length;
      for (let i = lines.length - 1; i >= 0; --i) {
        const content = lines[i][1];
        if (content === "" || content === "\r")
          chompStart = i;
        else
          break;
      }
      if (chompStart === 0) {
        const value2 = header.chomp === "+" && lines.length > 0 ? "\n".repeat(Math.max(1, lines.length - 1)) : "";
        let end2 = start + header.length;
        if (scalar.source)
          end2 += scalar.source.length;
        return { value: value2, type, comment: header.comment, range: [start, end2, end2] };
      }
      let trimIndent = scalar.indent + header.indent;
      let offset = scalar.offset + header.length;
      let contentStart = 0;
      for (let i = 0; i < chompStart; ++i) {
        const [indent, content] = lines[i];
        if (content === "" || content === "\r") {
          if (header.indent === 0 && indent.length > trimIndent)
            trimIndent = indent.length;
        } else {
          if (indent.length < trimIndent) {
            const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
            onError(offset + indent.length, "MISSING_CHAR", message);
          }
          if (header.indent === 0)
            trimIndent = indent.length;
          contentStart = i;
          if (trimIndent === 0 && !ctx.atRoot) {
            const message = "Block scalar values in collections must be indented";
            onError(offset, "BAD_INDENT", message);
          }
          break;
        }
        offset += indent.length + content.length + 1;
      }
      for (let i = lines.length - 1; i >= chompStart; --i) {
        if (lines[i][0].length > trimIndent)
          chompStart = i + 1;
      }
      let value = "";
      let sep2 = "";
      let prevMoreIndented = false;
      for (let i = 0; i < contentStart; ++i)
        value += lines[i][0].slice(trimIndent) + "\n";
      for (let i = contentStart; i < chompStart; ++i) {
        let [indent, content] = lines[i];
        offset += indent.length + content.length + 1;
        const crlf = content[content.length - 1] === "\r";
        if (crlf)
          content = content.slice(0, -1);
        if (content && indent.length < trimIndent) {
          const src = header.indent ? "explicit indentation indicator" : "first line";
          const message = `Block scalar lines must not be less indented than their ${src}`;
          onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
          indent = "";
        }
        if (type === Scalar.Scalar.BLOCK_LITERAL) {
          value += sep2 + indent.slice(trimIndent) + content;
          sep2 = "\n";
        } else if (indent.length > trimIndent || content[0] === "	") {
          if (sep2 === " ")
            sep2 = "\n";
          else if (!prevMoreIndented && sep2 === "\n")
            sep2 = "\n\n";
          value += sep2 + indent.slice(trimIndent) + content;
          sep2 = "\n";
          prevMoreIndented = true;
        } else if (content === "") {
          if (sep2 === "\n")
            value += "\n";
          else
            sep2 = "\n";
        } else {
          value += sep2 + content;
          sep2 = " ";
          prevMoreIndented = false;
        }
      }
      switch (header.chomp) {
        case "-":
          break;
        case "+":
          for (let i = chompStart; i < lines.length; ++i)
            value += "\n" + lines[i][0].slice(trimIndent);
          if (value[value.length - 1] !== "\n")
            value += "\n";
          break;
        default:
          value += "\n";
      }
      const end = start + header.length + scalar.source.length;
      return { value, type, comment: header.comment, range: [start, end, end] };
    }
    function parseBlockScalarHeader({ offset, props }, strict, onError) {
      if (props[0].type !== "block-scalar-header") {
        onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
        return null;
      }
      const { source } = props[0];
      const mode = source[0];
      let indent = 0;
      let chomp = "";
      let error = -1;
      for (let i = 1; i < source.length; ++i) {
        const ch = source[i];
        if (!chomp && (ch === "-" || ch === "+"))
          chomp = ch;
        else {
          const n = Number(ch);
          if (!indent && n)
            indent = n;
          else if (error === -1)
            error = offset + i;
        }
      }
      if (error !== -1)
        onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
      let hasSpace = false;
      let comment = "";
      let length = source.length;
      for (let i = 1; i < props.length; ++i) {
        const token = props[i];
        switch (token.type) {
          case "space":
            hasSpace = true;
          // fallthrough
          case "newline":
            length += token.source.length;
            break;
          case "comment":
            if (strict && !hasSpace) {
              const message = "Comments must be separated from other tokens by white space characters";
              onError(token, "MISSING_CHAR", message);
            }
            length += token.source.length;
            comment = token.source.substring(1);
            break;
          case "error":
            onError(token, "UNEXPECTED_TOKEN", token.message);
            length += token.source.length;
            break;
          /* istanbul ignore next should not happen */
          default: {
            const message = `Unexpected token in block scalar header: ${token.type}`;
            onError(token, "UNEXPECTED_TOKEN", message);
            const ts = token.source;
            if (ts && typeof ts === "string")
              length += ts.length;
          }
        }
      }
      return { mode, indent, chomp, comment, length };
    }
    function splitLines(source) {
      const split = source.split(/\n( *)/);
      const first = split[0];
      const m = first.match(/^( *)/);
      const line0 = m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first];
      const lines = [line0];
      for (let i = 1; i < split.length; i += 2)
        lines.push([split[i], split[i + 1]]);
      return lines;
    }
    exports.resolveBlockScalar = resolveBlockScalar;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-scalar.js
var require_resolve_flow_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var resolveEnd = require_resolve_end();
    function resolveFlowScalar(scalar, strict, onError) {
      const { offset, type, source, end } = scalar;
      let _type;
      let value;
      const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
      switch (type) {
        case "scalar":
          _type = Scalar.Scalar.PLAIN;
          value = plainValue(source, _onError);
          break;
        case "single-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_SINGLE;
          value = singleQuotedValue(source, _onError);
          break;
        case "double-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_DOUBLE;
          value = doubleQuotedValue(source, _onError);
          break;
        /* istanbul ignore next should not happen */
        default:
          onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
          return {
            value: "",
            type: null,
            comment: "",
            range: [offset, offset + source.length, offset + source.length]
          };
      }
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, strict, onError);
      return {
        value,
        type: _type,
        comment: re.comment,
        range: [offset, valueEnd, re.offset]
      };
    }
    function plainValue(source, onError) {
      let badChar = "";
      switch (source[0]) {
        /* istanbul ignore next should not happen */
        case "	":
          badChar = "a tab character";
          break;
        case ",":
          badChar = "flow indicator character ,";
          break;
        case "%":
          badChar = "directive indicator character %";
          break;
        case "|":
        case ">": {
          badChar = `block scalar indicator ${source[0]}`;
          break;
        }
        case "@":
        case "`": {
          badChar = `reserved character ${source[0]}`;
          break;
        }
      }
      if (badChar)
        onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
      return unfoldLines(source);
    }
    function singleQuotedValue(source, onError) {
      if (source[source.length - 1] !== "'" || source.length === 1)
        onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
      return unfoldLines(source.slice(1, -1)).replace(/''/g, "'");
    }
    function unfoldLines(source) {
      const line = /(.*?)\r?\n/sy;
      let match = line.exec(source);
      if (!match)
        return source;
      let trimEnd, trimBoth;
      try {
        trimEnd = new RegExp("(?<![ 	])[ 	]+$");
        trimBoth = new RegExp("^[ 	]+|(?<![ 	])[ 	]+$", "g");
      } catch {
        trimEnd = /[ \t]+$/;
        trimBoth = /^[ \t]+|[ \t]+$/g;
      }
      let res = match[1].replace(trimEnd, "");
      let sep2 = " ";
      let pos = line.lastIndex;
      while (match = line.exec(source)) {
        const lm = match[1].replace(trimBoth, "");
        if (lm === "") {
          if (sep2 === "\n")
            res += sep2;
          else
            sep2 = "\n";
        } else {
          res += sep2 + lm;
          sep2 = " ";
        }
        pos = line.lastIndex;
      }
      const last = /[ \t]*(.*)/sy;
      last.lastIndex = pos;
      match = last.exec(source);
      return res + sep2 + (match?.[1] ?? "");
    }
    function doubleQuotedValue(source, onError) {
      let res = "";
      for (let i = 1; i < source.length - 1; ++i) {
        const ch = source[i];
        if (ch === "\r" && source[i + 1] === "\n")
          continue;
        if (ch === "\n") {
          const { fold, offset } = foldNewline(source, i);
          res += fold;
          i = offset;
        } else if (ch === "\\") {
          let next = source[++i];
          const cc = escapeCodes[next];
          if (cc)
            res += cc;
          else if (next === "\n") {
            next = source[i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "\r" && source[i + 1] === "\n") {
            next = source[++i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "x" || next === "u" || next === "U") {
            const length = next === "x" ? 2 : next === "u" ? 4 : 8;
            res += parseCharCode(source, i + 1, length, onError);
            i += length;
          } else {
            const raw = source.substr(i - 1, 2);
            onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
            res += raw;
          }
        } else if (ch === " " || ch === "	") {
          const wsStart = i;
          let next = source[i + 1];
          while (next === " " || next === "	")
            next = source[++i + 1];
          if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n"))
            res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
        } else {
          res += ch;
        }
      }
      if (source[source.length - 1] !== '"' || source.length === 1)
        onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
      return res;
    }
    function foldNewline(source, offset) {
      let fold = "";
      let ch = source[offset + 1];
      while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
        if (ch === "\r" && source[offset + 2] !== "\n")
          break;
        if (ch === "\n")
          fold += "\n";
        offset += 1;
        ch = source[offset + 1];
      }
      if (!fold)
        fold = " ";
      return { fold, offset };
    }
    var escapeCodes = {
      "0": "\0",
      // null character
      a: "\x07",
      // bell character
      b: "\b",
      // backspace
      e: "\x1B",
      // escape character
      f: "\f",
      // form feed
      n: "\n",
      // line feed
      r: "\r",
      // carriage return
      t: "	",
      // horizontal tab
      v: "\v",
      // vertical tab
      N: "\x85",
      // Unicode next line
      _: "\xA0",
      // Unicode non-breaking space
      L: "\u2028",
      // Unicode line separator
      P: "\u2029",
      // Unicode paragraph separator
      " ": " ",
      '"': '"',
      "/": "/",
      "\\": "\\",
      "	": "	"
    };
    function parseCharCode(source, offset, length, onError) {
      const cc = source.substr(offset, length);
      const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
      const code = ok ? parseInt(cc, 16) : NaN;
      try {
        return String.fromCodePoint(code);
      } catch {
        const raw = source.substr(offset - 2, length + 2);
        onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
        return raw;
      }
    }
    exports.resolveFlowScalar = resolveFlowScalar;
  }
});

// node_modules/yaml/dist/compose/compose-scalar.js
var require_compose_scalar = __commonJS({
  "node_modules/yaml/dist/compose/compose-scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    function composeScalar(ctx, token, tagToken, onError) {
      const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar.resolveBlockScalar(ctx, token, onError) : resolveFlowScalar.resolveFlowScalar(token, ctx.options.strict, onError);
      const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
      let tag2;
      if (ctx.options.stringKeys && ctx.atKey) {
        tag2 = ctx.schema[identity.SCALAR];
      } else if (tagName)
        tag2 = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
      else if (token.type === "scalar")
        tag2 = findScalarTagByTest(ctx, value, token, onError);
      else
        tag2 = ctx.schema[identity.SCALAR];
      let scalar;
      try {
        const res = tag2.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
        scalar = identity.isScalar(res) ? res : new Scalar.Scalar(res);
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
        scalar = new Scalar.Scalar(value);
      }
      scalar.range = range;
      scalar.source = value;
      if (type)
        scalar.type = type;
      if (tagName)
        scalar.tag = tagName;
      if (tag2.format)
        scalar.format = tag2.format;
      if (comment)
        scalar.comment = comment;
      return scalar;
    }
    function findScalarTagByName(schema, value, tagName, tagToken, onError) {
      if (tagName === "!")
        return schema[identity.SCALAR];
      const matchWithTest = [];
      for (const tag2 of schema.tags) {
        if (!tag2.collection && tag2.tag === tagName) {
          if (tag2.default && tag2.test)
            matchWithTest.push(tag2);
          else
            return tag2;
        }
      }
      for (const tag2 of matchWithTest)
        if (tag2.test?.test(value))
          return tag2;
      const kt = schema.knownTags[tagName];
      if (kt && !kt.collection) {
        schema.tags.push(Object.assign({}, kt, { default: false, test: void 0 }));
        return kt;
      }
      onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
      return schema[identity.SCALAR];
    }
    function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
      const tag2 = schema.tags.find((tag3) => (tag3.default === true || atKey && tag3.default === "key") && tag3.test?.test(value)) || schema[identity.SCALAR];
      if (schema.compat) {
        const compat = schema.compat.find((tag3) => tag3.default && tag3.test?.test(value)) ?? schema[identity.SCALAR];
        if (tag2.tag !== compat.tag) {
          const ts = directives.tagString(tag2.tag);
          const cs = directives.tagString(compat.tag);
          const msg = `Value may be parsed as either ${ts} or ${cs}`;
          onError(token, "TAG_RESOLVE_FAILED", msg, true);
        }
      }
      return tag2;
    }
    exports.composeScalar = composeScalar;
  }
});

// node_modules/yaml/dist/compose/util-empty-scalar-position.js
var require_util_empty_scalar_position = __commonJS({
  "node_modules/yaml/dist/compose/util-empty-scalar-position.js"(exports) {
    "use strict";
    function emptyScalarPosition(offset, before, pos) {
      if (before) {
        pos ?? (pos = before.length);
        for (let i = pos - 1; i >= 0; --i) {
          let st = before[i];
          switch (st.type) {
            case "space":
            case "comment":
            case "newline":
              offset -= st.source.length;
              continue;
          }
          st = before[++i];
          while (st?.type === "space") {
            offset += st.source.length;
            st = before[++i];
          }
          break;
        }
      }
      return offset;
    }
    exports.emptyScalarPosition = emptyScalarPosition;
  }
});

// node_modules/yaml/dist/compose/compose-node.js
var require_compose_node = __commonJS({
  "node_modules/yaml/dist/compose/compose-node.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var composeCollection = require_compose_collection();
    var composeScalar = require_compose_scalar();
    var resolveEnd = require_resolve_end();
    var utilEmptyScalarPosition = require_util_empty_scalar_position();
    var CN = { composeNode, composeEmptyNode };
    function composeNode(ctx, token, props, onError) {
      const atKey = ctx.atKey;
      const { spaceBefore, comment, anchor, tag: tag2 } = props;
      let node;
      let isSrcToken = true;
      switch (token.type) {
        case "alias":
          node = composeAlias(ctx, token, onError);
          if (anchor || tag2)
            onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
          break;
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "block-scalar":
          node = composeScalar.composeScalar(ctx, token, tag2, onError);
          if (anchor)
            node.anchor = anchor.source.substring(1);
          break;
        case "block-map":
        case "block-seq":
        case "flow-collection":
          try {
            node = composeCollection.composeCollection(CN, ctx, token, props, onError);
            if (anchor)
              node.anchor = anchor.source.substring(1);
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            onError(token, "RESOURCE_EXHAUSTION", message);
          }
          break;
        default: {
          const message = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
          onError(token, "UNEXPECTED_TOKEN", message);
          isSrcToken = false;
        }
      }
      node ?? (node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError));
      if (anchor && node.anchor === "")
        onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      if (atKey && ctx.options.stringKeys && (!identity.isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
        const msg = "With stringKeys, all keys must be strings";
        onError(tag2 ?? token, "NON_STRING_KEY", msg);
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        if (token.type === "scalar" && token.source === "")
          node.comment = comment;
        else
          node.commentBefore = comment;
      }
      if (ctx.options.keepSourceTokens && isSrcToken)
        node.srcToken = token;
      return node;
    }
    function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag: tag2, end }, onError) {
      const token = {
        type: "scalar",
        offset: utilEmptyScalarPosition.emptyScalarPosition(offset, before, pos),
        indent: -1,
        source: ""
      };
      const node = composeScalar.composeScalar(ctx, token, tag2, onError);
      if (anchor) {
        node.anchor = anchor.source.substring(1);
        if (node.anchor === "")
          onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        node.comment = comment;
        node.range[2] = end;
      }
      return node;
    }
    function composeAlias({ options }, { offset, source, end }, onError) {
      const alias = new Alias.Alias(source.substring(1));
      if (alias.source === "")
        onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
      if (alias.source.endsWith(":"))
        onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, options.strict, onError);
      alias.range = [offset, valueEnd, re.offset];
      if (re.comment)
        alias.comment = re.comment;
      return alias;
    }
    exports.composeEmptyNode = composeEmptyNode;
    exports.composeNode = composeNode;
  }
});

// node_modules/yaml/dist/compose/compose-doc.js
var require_compose_doc = __commonJS({
  "node_modules/yaml/dist/compose/compose-doc.js"(exports) {
    "use strict";
    var Document = require_Document();
    var composeNode = require_compose_node();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    function composeDoc(options, directives, { offset, start, value, end }, onError) {
      const opts = Object.assign({ _directives: directives }, options);
      const doc = new Document.Document(void 0, opts);
      const ctx = {
        atKey: false,
        atRoot: true,
        directives: doc.directives,
        options: doc.options,
        schema: doc.schema
      };
      const props = resolveProps.resolveProps(start, {
        indicator: "doc-start",
        next: value ?? end?.[0],
        offset,
        onError,
        parentIndent: 0,
        startOnNewline: true
      });
      if (props.found) {
        doc.directives.docStart = true;
        if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
          onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
      }
      doc.contents = value ? composeNode.composeNode(ctx, value, props, onError) : composeNode.composeEmptyNode(ctx, props.end, start, null, props, onError);
      const contentEnd = doc.contents.range[2];
      const re = resolveEnd.resolveEnd(end, contentEnd, false, onError);
      if (re.comment)
        doc.comment = re.comment;
      doc.range = [offset, contentEnd, re.offset];
      return doc;
    }
    exports.composeDoc = composeDoc;
  }
});

// node_modules/yaml/dist/compose/composer.js
var require_composer = __commonJS({
  "node_modules/yaml/dist/compose/composer.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var directives = require_directives();
    var Document = require_Document();
    var errors = require_errors();
    var identity = require_identity();
    var composeDoc = require_compose_doc();
    var resolveEnd = require_resolve_end();
    function getErrorPos(src) {
      if (typeof src === "number")
        return [src, src + 1];
      if (Array.isArray(src))
        return src.length === 2 ? src : [src[0], src[1]];
      const { offset, source } = src;
      return [offset, offset + (typeof source === "string" ? source.length : 1)];
    }
    function parsePrelude(prelude) {
      let comment = "";
      let atComment = false;
      let afterEmptyLine = false;
      for (let i = 0; i < prelude.length; ++i) {
        const source = prelude[i];
        switch (source[0]) {
          case "#":
            comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
            atComment = true;
            afterEmptyLine = false;
            break;
          case "%":
            if (prelude[i + 1]?.[0] !== "#")
              i += 1;
            atComment = false;
            break;
          default:
            if (!atComment)
              afterEmptyLine = true;
            atComment = false;
        }
      }
      return { comment, afterEmptyLine };
    }
    var Composer = class {
      constructor(options = {}) {
        this.doc = null;
        this.atDirectives = false;
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
        this.onError = (source, code, message, warning) => {
          const pos = getErrorPos(source);
          if (warning)
            this.warnings.push(new errors.YAMLWarning(pos, code, message));
          else
            this.errors.push(new errors.YAMLParseError(pos, code, message));
        };
        this.directives = new directives.Directives({ version: options.version || "1.2" });
        this.options = options;
      }
      decorate(doc, afterDoc) {
        const { comment, afterEmptyLine } = parsePrelude(this.prelude);
        if (comment) {
          const dc = doc.contents;
          if (afterDoc) {
            doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
          } else if (afterEmptyLine || doc.directives.docStart || !dc) {
            doc.commentBefore = comment;
          } else if (identity.isCollection(dc) && !dc.flow && dc.items.length > 0) {
            let it = dc.items[0];
            if (identity.isPair(it))
              it = it.key;
            const cb = it.commentBefore;
            it.commentBefore = cb ? `${comment}
${cb}` : comment;
          } else {
            const cb = dc.commentBefore;
            dc.commentBefore = cb ? `${comment}
${cb}` : comment;
          }
        }
        if (afterDoc) {
          for (let i = 0; i < this.errors.length; ++i)
            doc.errors.push(this.errors[i]);
          for (let i = 0; i < this.warnings.length; ++i)
            doc.warnings.push(this.warnings[i]);
        } else {
          doc.errors = this.errors;
          doc.warnings = this.warnings;
        }
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
      }
      /**
       * Current stream status information.
       *
       * Mostly useful at the end of input for an empty stream.
       */
      streamInfo() {
        return {
          comment: parsePrelude(this.prelude).comment,
          directives: this.directives,
          errors: this.errors,
          warnings: this.warnings
        };
      }
      /**
       * Compose tokens into documents.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *compose(tokens, forceDoc = false, endOffset = -1) {
        for (const token of tokens)
          yield* this.next(token);
        yield* this.end(forceDoc, endOffset);
      }
      /** Advance the composer by one CST token. */
      *next(token) {
        if (node_process.env.LOG_STREAM)
          console.dir(token, { depth: null });
        switch (token.type) {
          case "directive":
            this.directives.add(token.source, (offset, message, warning) => {
              const pos = getErrorPos(token);
              pos[0] += offset;
              this.onError(pos, "BAD_DIRECTIVE", message, warning);
            });
            this.prelude.push(token.source);
            this.atDirectives = true;
            break;
          case "document": {
            const doc = composeDoc.composeDoc(this.options, this.directives, token, this.onError);
            if (this.atDirectives && !doc.directives.docStart)
              this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
            this.decorate(doc, false);
            if (this.doc)
              yield this.doc;
            this.doc = doc;
            this.atDirectives = false;
            break;
          }
          case "byte-order-mark":
          case "space":
            break;
          case "comment":
          case "newline":
            this.prelude.push(token.source);
            break;
          case "error": {
            const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
            const error = new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
            if (this.atDirectives || !this.doc)
              this.errors.push(error);
            else
              this.doc.errors.push(error);
            break;
          }
          case "doc-end": {
            if (!this.doc) {
              const msg = "Unexpected doc-end without preceding document";
              this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
              break;
            }
            this.doc.directives.docEnd = true;
            const end = resolveEnd.resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
            this.decorate(this.doc, true);
            if (end.comment) {
              const dc = this.doc.comment;
              this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
            }
            this.doc.range[2] = end.offset;
            break;
          }
          default:
            this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
        }
      }
      /**
       * Call at end of input to yield any remaining document.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *end(forceDoc = false, endOffset = -1) {
        if (this.doc) {
          this.decorate(this.doc, true);
          yield this.doc;
          this.doc = null;
        } else if (forceDoc) {
          const opts = Object.assign({ _directives: this.directives }, this.options);
          const doc = new Document.Document(void 0, opts);
          if (this.atDirectives)
            this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
          doc.range = [0, endOffset, endOffset];
          this.decorate(doc, false);
          yield doc;
        }
      }
    };
    exports.Composer = Composer;
  }
});

// node_modules/yaml/dist/parse/cst-scalar.js
var require_cst_scalar = __commonJS({
  "node_modules/yaml/dist/parse/cst-scalar.js"(exports) {
    "use strict";
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    var errors = require_errors();
    var stringifyString = require_stringifyString();
    function resolveAsScalar(token, strict = true, onError) {
      if (token) {
        const _onError = (pos, code, message) => {
          const offset = typeof pos === "number" ? pos : Array.isArray(pos) ? pos[0] : pos.offset;
          if (onError)
            onError(offset, code, message);
          else
            throw new errors.YAMLParseError([offset, offset + 1], code, message);
        };
        switch (token.type) {
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return resolveFlowScalar.resolveFlowScalar(token, strict, _onError);
          case "block-scalar":
            return resolveBlockScalar.resolveBlockScalar({ options: { strict } }, token, _onError);
        }
      }
      return null;
    }
    function createScalarToken(value, context) {
      const { implicitKey = false, indent, inFlow = false, offset = -1, type = "PLAIN" } = context;
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey,
        indent: indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      const end = context.end ?? [
        { type: "newline", offset: -1, indent, source: "\n" }
      ];
      switch (source[0]) {
        case "|":
        case ">": {
          const he = source.indexOf("\n");
          const head = source.substring(0, he);
          const body = source.substring(he + 1) + "\n";
          const props = [
            { type: "block-scalar-header", offset, indent, source: head }
          ];
          if (!addEndtoBlockProps(props, end))
            props.push({ type: "newline", offset: -1, indent, source: "\n" });
          return { type: "block-scalar", offset, indent, props, source: body };
        }
        case '"':
          return { type: "double-quoted-scalar", offset, indent, source, end };
        case "'":
          return { type: "single-quoted-scalar", offset, indent, source, end };
        default:
          return { type: "scalar", offset, indent, source, end };
      }
    }
    function setScalarValue(token, value, context = {}) {
      let { afterKey = false, implicitKey = false, inFlow = false, type } = context;
      let indent = "indent" in token ? token.indent : null;
      if (afterKey && typeof indent === "number")
        indent += 2;
      if (!type)
        switch (token.type) {
          case "single-quoted-scalar":
            type = "QUOTE_SINGLE";
            break;
          case "double-quoted-scalar":
            type = "QUOTE_DOUBLE";
            break;
          case "block-scalar": {
            const header = token.props[0];
            if (header.type !== "block-scalar-header")
              throw new Error("Invalid block scalar header");
            type = header.source[0] === ">" ? "BLOCK_FOLDED" : "BLOCK_LITERAL";
            break;
          }
          default:
            type = "PLAIN";
        }
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey: implicitKey || indent === null,
        indent: indent !== null && indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      switch (source[0]) {
        case "|":
        case ">":
          setBlockScalarValue(token, source);
          break;
        case '"':
          setFlowScalarValue(token, source, "double-quoted-scalar");
          break;
        case "'":
          setFlowScalarValue(token, source, "single-quoted-scalar");
          break;
        default:
          setFlowScalarValue(token, source, "scalar");
      }
    }
    function setBlockScalarValue(token, source) {
      const he = source.indexOf("\n");
      const head = source.substring(0, he);
      const body = source.substring(he + 1) + "\n";
      if (token.type === "block-scalar") {
        const header = token.props[0];
        if (header.type !== "block-scalar-header")
          throw new Error("Invalid block scalar header");
        header.source = head;
        token.source = body;
      } else {
        const { offset } = token;
        const indent = "indent" in token ? token.indent : -1;
        const props = [
          { type: "block-scalar-header", offset, indent, source: head }
        ];
        if (!addEndtoBlockProps(props, "end" in token ? token.end : void 0))
          props.push({ type: "newline", offset: -1, indent, source: "\n" });
        for (const key of Object.keys(token))
          if (key !== "type" && key !== "offset")
            delete token[key];
        Object.assign(token, { type: "block-scalar", indent, props, source: body });
      }
    }
    function addEndtoBlockProps(props, end) {
      if (end)
        for (const st of end)
          switch (st.type) {
            case "space":
            case "comment":
              props.push(st);
              break;
            case "newline":
              props.push(st);
              return true;
          }
      return false;
    }
    function setFlowScalarValue(token, source, type) {
      switch (token.type) {
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          token.type = type;
          token.source = source;
          break;
        case "block-scalar": {
          const end = token.props.slice(1);
          let oa = source.length;
          if (token.props[0].type === "block-scalar-header")
            oa -= token.props[0].source.length;
          for (const tok of end)
            tok.offset += oa;
          delete token.props;
          Object.assign(token, { type, source, end });
          break;
        }
        case "block-map":
        case "block-seq": {
          const offset = token.offset + source.length;
          const nl = { type: "newline", offset, indent: token.indent, source: "\n" };
          delete token.items;
          Object.assign(token, { type, source, end: [nl] });
          break;
        }
        default: {
          const indent = "indent" in token ? token.indent : -1;
          const end = "end" in token && Array.isArray(token.end) ? token.end.filter((st) => st.type === "space" || st.type === "comment" || st.type === "newline") : [];
          for (const key of Object.keys(token))
            if (key !== "type" && key !== "offset")
              delete token[key];
          Object.assign(token, { type, indent, source, end });
        }
      }
    }
    exports.createScalarToken = createScalarToken;
    exports.resolveAsScalar = resolveAsScalar;
    exports.setScalarValue = setScalarValue;
  }
});

// node_modules/yaml/dist/parse/cst-stringify.js
var require_cst_stringify = __commonJS({
  "node_modules/yaml/dist/parse/cst-stringify.js"(exports) {
    "use strict";
    var stringify = (cst) => "type" in cst ? stringifyToken(cst) : stringifyItem(cst);
    function stringifyToken(token) {
      switch (token.type) {
        case "block-scalar": {
          let res = "";
          for (const tok of token.props)
            res += stringifyToken(tok);
          return res + token.source;
        }
        case "block-map":
        case "block-seq": {
          let res = "";
          for (const item of token.items)
            res += stringifyItem(item);
          return res;
        }
        case "flow-collection": {
          let res = token.start.source;
          for (const item of token.items)
            res += stringifyItem(item);
          for (const st of token.end)
            res += st.source;
          return res;
        }
        case "document": {
          let res = stringifyItem(token);
          if (token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
        default: {
          let res = token.source;
          if ("end" in token && token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
      }
    }
    function stringifyItem({ start, key, sep: sep2, value }) {
      let res = "";
      for (const st of start)
        res += st.source;
      if (key)
        res += stringifyToken(key);
      if (sep2)
        for (const st of sep2)
          res += st.source;
      if (value)
        res += stringifyToken(value);
      return res;
    }
    exports.stringify = stringify;
  }
});

// node_modules/yaml/dist/parse/cst-visit.js
var require_cst_visit = __commonJS({
  "node_modules/yaml/dist/parse/cst-visit.js"(exports) {
    "use strict";
    var BREAK = Symbol("break visit");
    var SKIP = Symbol("skip children");
    var REMOVE = Symbol("remove item");
    function visit(cst, visitor) {
      if ("type" in cst && cst.type === "document")
        cst = { start: cst.start, value: cst.value };
      _visit(Object.freeze([]), cst, visitor);
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    visit.itemAtPath = (cst, path) => {
      let item = cst;
      for (const [field, index] of path) {
        const tok = item?.[field];
        if (tok && "items" in tok) {
          item = tok.items[index];
        } else
          return void 0;
      }
      return item;
    };
    visit.parentCollection = (cst, path) => {
      const parent = visit.itemAtPath(cst, path.slice(0, -1));
      const field = path[path.length - 1][0];
      const coll = parent?.[field];
      if (coll && "items" in coll)
        return coll;
      throw new Error("Parent collection not found");
    };
    function _visit(path, item, visitor) {
      let ctrl = visitor(item, path);
      if (typeof ctrl === "symbol")
        return ctrl;
      for (const field of ["key", "value"]) {
        const token = item[field];
        if (token && "items" in token) {
          for (let i = 0; i < token.items.length; ++i) {
            const ci = _visit(Object.freeze(path.concat([[field, i]])), token.items[i], visitor);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              token.items.splice(i, 1);
              i -= 1;
            }
          }
          if (typeof ctrl === "function" && field === "key")
            ctrl = ctrl(item, path);
        }
      }
      return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
    }
    exports.visit = visit;
  }
});

// node_modules/yaml/dist/parse/cst.js
var require_cst = __commonJS({
  "node_modules/yaml/dist/parse/cst.js"(exports) {
    "use strict";
    var cstScalar = require_cst_scalar();
    var cstStringify = require_cst_stringify();
    var cstVisit = require_cst_visit();
    var BOM = "\uFEFF";
    var DOCUMENT = "";
    var FLOW_END = "";
    var SCALAR = "";
    var isCollection = (token) => !!token && "items" in token;
    var isScalar = (token) => !!token && (token.type === "scalar" || token.type === "single-quoted-scalar" || token.type === "double-quoted-scalar" || token.type === "block-scalar");
    function prettyToken(token) {
      switch (token) {
        case BOM:
          return "<BOM>";
        case DOCUMENT:
          return "<DOC>";
        case FLOW_END:
          return "<FLOW_END>";
        case SCALAR:
          return "<SCALAR>";
        default:
          return JSON.stringify(token);
      }
    }
    function tokenType(source) {
      switch (source) {
        case BOM:
          return "byte-order-mark";
        case DOCUMENT:
          return "doc-mode";
        case FLOW_END:
          return "flow-error-end";
        case SCALAR:
          return "scalar";
        case "---":
          return "doc-start";
        case "...":
          return "doc-end";
        case "":
        case "\n":
        case "\r\n":
          return "newline";
        case "-":
          return "seq-item-ind";
        case "?":
          return "explicit-key-ind";
        case ":":
          return "map-value-ind";
        case "{":
          return "flow-map-start";
        case "}":
          return "flow-map-end";
        case "[":
          return "flow-seq-start";
        case "]":
          return "flow-seq-end";
        case ",":
          return "comma";
      }
      switch (source[0]) {
        case " ":
        case "	":
          return "space";
        case "#":
          return "comment";
        case "%":
          return "directive-line";
        case "*":
          return "alias";
        case "&":
          return "anchor";
        case "!":
          return "tag";
        case "'":
          return "single-quoted-scalar";
        case '"':
          return "double-quoted-scalar";
        case "|":
        case ">":
          return "block-scalar-header";
      }
      return null;
    }
    exports.createScalarToken = cstScalar.createScalarToken;
    exports.resolveAsScalar = cstScalar.resolveAsScalar;
    exports.setScalarValue = cstScalar.setScalarValue;
    exports.stringify = cstStringify.stringify;
    exports.visit = cstVisit.visit;
    exports.BOM = BOM;
    exports.DOCUMENT = DOCUMENT;
    exports.FLOW_END = FLOW_END;
    exports.SCALAR = SCALAR;
    exports.isCollection = isCollection;
    exports.isScalar = isScalar;
    exports.prettyToken = prettyToken;
    exports.tokenType = tokenType;
  }
});

// node_modules/yaml/dist/parse/lexer.js
var require_lexer = __commonJS({
  "node_modules/yaml/dist/parse/lexer.js"(exports) {
    "use strict";
    var cst = require_cst();
    function isEmpty(ch) {
      switch (ch) {
        case void 0:
        case " ":
        case "\n":
        case "\r":
        case "	":
          return true;
        default:
          return false;
      }
    }
    var hexDigits = new Set("0123456789ABCDEFabcdef");
    var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
    var flowIndicatorChars = new Set(",[]{}");
    var invalidAnchorChars = new Set(" ,[]{}\n\r	");
    var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
    var Lexer = class {
      constructor() {
        this.atEnd = false;
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        this.buffer = "";
        this.flowKey = false;
        this.flowLevel = 0;
        this.indentNext = 0;
        this.indentValue = 0;
        this.lineEndPos = null;
        this.next = null;
        this.pos = 0;
      }
      /**
       * Generate YAML tokens from the `source` string. If `incomplete`,
       * a part of the last line may be left as a buffer for the next call.
       *
       * @returns A generator of lexical tokens
       */
      *lex(source, incomplete = false) {
        if (source) {
          if (typeof source !== "string")
            throw TypeError("source is not a string");
          this.buffer = this.buffer ? this.buffer + source : source;
          this.lineEndPos = null;
        }
        this.atEnd = !incomplete;
        let next = this.next ?? "stream";
        while (next && (incomplete || this.hasChars(1)))
          next = yield* this.parseNext(next);
      }
      atLineEnd() {
        let i = this.pos;
        let ch = this.buffer[i];
        while (ch === " " || ch === "	")
          ch = this.buffer[++i];
        if (!ch || ch === "#" || ch === "\n")
          return true;
        if (ch === "\r")
          return this.buffer[i + 1] === "\n";
        return false;
      }
      charAt(n) {
        return this.buffer[this.pos + n];
      }
      continueScalar(offset) {
        let ch = this.buffer[offset];
        if (this.indentNext > 0) {
          let indent = 0;
          while (ch === " ")
            ch = this.buffer[++indent + offset];
          if (ch === "\r") {
            const next = this.buffer[indent + offset + 1];
            if (next === "\n" || !next && !this.atEnd)
              return offset + indent + 1;
          }
          return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
        }
        if (ch === "-" || ch === ".") {
          const dt = this.buffer.substr(offset, 3);
          if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
            return -1;
        }
        return offset;
      }
      getLine() {
        let end = this.lineEndPos;
        if (typeof end !== "number" || end !== -1 && end < this.pos) {
          end = this.buffer.indexOf("\n", this.pos);
          this.lineEndPos = end;
        }
        if (end === -1)
          return this.atEnd ? this.buffer.substring(this.pos) : null;
        if (this.buffer[end - 1] === "\r")
          end -= 1;
        return this.buffer.substring(this.pos, end);
      }
      hasChars(n) {
        return this.pos + n <= this.buffer.length;
      }
      setNext(state) {
        this.buffer = this.buffer.substring(this.pos);
        this.pos = 0;
        this.lineEndPos = null;
        this.next = state;
        return null;
      }
      peek(n) {
        return this.buffer.substr(this.pos, n);
      }
      *parseNext(next) {
        switch (next) {
          case "stream":
            return yield* this.parseStream();
          case "line-start":
            return yield* this.parseLineStart();
          case "block-start":
            return yield* this.parseBlockStart();
          case "doc":
            return yield* this.parseDocument();
          case "flow":
            return yield* this.parseFlowCollection();
          case "quoted-scalar":
            return yield* this.parseQuotedScalar();
          case "block-scalar":
            return yield* this.parseBlockScalar();
          case "plain-scalar":
            return yield* this.parsePlainScalar();
        }
      }
      *parseStream() {
        let line = this.getLine();
        if (line === null)
          return this.setNext("stream");
        if (line[0] === cst.BOM) {
          yield* this.pushCount(1);
          line = line.substring(1);
        }
        if (line[0] === "%") {
          let dirEnd = line.length;
          let cs = line.indexOf("#");
          while (cs !== -1) {
            const ch = line[cs - 1];
            if (ch === " " || ch === "	") {
              dirEnd = cs - 1;
              break;
            } else {
              cs = line.indexOf("#", cs + 1);
            }
          }
          while (true) {
            const ch = line[dirEnd - 1];
            if (ch === " " || ch === "	")
              dirEnd -= 1;
            else
              break;
          }
          const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
          yield* this.pushCount(line.length - n);
          this.pushNewline();
          return "stream";
        }
        if (this.atLineEnd()) {
          const sp = yield* this.pushSpaces(true);
          yield* this.pushCount(line.length - sp);
          yield* this.pushNewline();
          return "stream";
        }
        yield cst.DOCUMENT;
        return yield* this.parseLineStart();
      }
      *parseLineStart() {
        const ch = this.charAt(0);
        if (!ch && !this.atEnd)
          return this.setNext("line-start");
        if (ch === "-" || ch === ".") {
          if (!this.atEnd && !this.hasChars(4))
            return this.setNext("line-start");
          const s = this.peek(3);
          if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
            yield* this.pushCount(3);
            this.indentValue = 0;
            this.indentNext = 0;
            return s === "---" ? "doc" : "stream";
          }
        }
        this.indentValue = yield* this.pushSpaces(false);
        if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
          this.indentNext = this.indentValue;
        return yield* this.parseBlockStart();
      }
      *parseBlockStart() {
        const [ch0, ch1] = this.peek(2);
        if (!ch1 && !this.atEnd)
          return this.setNext("block-start");
        if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
          const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
          this.indentNext = this.indentValue + 1;
          this.indentValue += n;
          return "block-start";
        }
        return "doc";
      }
      *parseDocument() {
        yield* this.pushSpaces(true);
        const line = this.getLine();
        if (line === null)
          return this.setNext("doc");
        let n = yield* this.pushIndicators();
        switch (line[n]) {
          case "#":
            yield* this.pushCount(line.length - n);
          // fallthrough
          case void 0:
            yield* this.pushNewline();
            return yield* this.parseLineStart();
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel = 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            return "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "doc";
          case '"':
          case "'":
            return yield* this.parseQuotedScalar();
          case "|":
          case ">":
            n += yield* this.parseBlockScalarHeader();
            n += yield* this.pushSpaces(true);
            yield* this.pushCount(line.length - n);
            yield* this.pushNewline();
            return yield* this.parseBlockScalar();
          default:
            return yield* this.parsePlainScalar();
        }
      }
      *parseFlowCollection() {
        let nl, sp;
        let indent = -1;
        do {
          nl = yield* this.pushNewline();
          if (nl > 0) {
            sp = yield* this.pushSpaces(false);
            this.indentValue = indent = sp;
          } else {
            sp = 0;
          }
          sp += yield* this.pushSpaces(true);
        } while (nl + sp > 0);
        const line = this.getLine();
        if (line === null)
          return this.setNext("flow");
        if (indent !== -1 && indent < this.indentNext && line[0] !== "#" || indent === 0 && (line.startsWith("---") || line.startsWith("...")) && isEmpty(line[3])) {
          const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line[0] === "]" || line[0] === "}");
          if (!atFlowEndMarker) {
            this.flowLevel = 0;
            yield cst.FLOW_END;
            return yield* this.parseLineStart();
          }
        }
        let n = 0;
        while (line[n] === ",") {
          n += yield* this.pushCount(1);
          n += yield* this.pushSpaces(true);
          this.flowKey = false;
        }
        n += yield* this.pushIndicators();
        switch (line[n]) {
          case void 0:
            return "flow";
          case "#":
            yield* this.pushCount(line.length - n);
            return "flow";
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel += 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            this.flowKey = true;
            this.flowLevel -= 1;
            return this.flowLevel ? "flow" : "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "flow";
          case '"':
          case "'":
            this.flowKey = true;
            return yield* this.parseQuotedScalar();
          case ":": {
            const next = this.charAt(1);
            if (this.flowKey || isEmpty(next) || next === ",") {
              this.flowKey = false;
              yield* this.pushCount(1);
              yield* this.pushSpaces(true);
              return "flow";
            }
          }
          // fallthrough
          default:
            this.flowKey = false;
            return yield* this.parsePlainScalar();
        }
      }
      *parseQuotedScalar() {
        const quote = this.charAt(0);
        let end = this.buffer.indexOf(quote, this.pos + 1);
        if (quote === "'") {
          while (end !== -1 && this.buffer[end + 1] === "'")
            end = this.buffer.indexOf("'", end + 2);
        } else {
          while (end !== -1) {
            let n = 0;
            while (this.buffer[end - 1 - n] === "\\")
              n += 1;
            if (n % 2 === 0)
              break;
            end = this.buffer.indexOf('"', end + 1);
          }
        }
        const qb = this.buffer.substring(0, end);
        let nl = qb.indexOf("\n", this.pos);
        if (nl !== -1) {
          while (nl !== -1) {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = qb.indexOf("\n", cs);
          }
          if (nl !== -1) {
            end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
          }
        }
        if (end === -1) {
          if (!this.atEnd)
            return this.setNext("quoted-scalar");
          end = this.buffer.length;
        }
        yield* this.pushToIndex(end + 1, false);
        return this.flowLevel ? "flow" : "doc";
      }
      *parseBlockScalarHeader() {
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        let i = this.pos;
        while (true) {
          const ch = this.buffer[++i];
          if (ch === "+")
            this.blockScalarKeep = true;
          else if (ch > "0" && ch <= "9")
            this.blockScalarIndent = Number(ch) - 1;
          else if (ch !== "-")
            break;
        }
        return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
      }
      *parseBlockScalar() {
        let nl = this.pos - 1;
        let indent = 0;
        let ch;
        loop: for (let i2 = this.pos; ch = this.buffer[i2]; ++i2) {
          switch (ch) {
            case " ":
              indent += 1;
              break;
            case "\n":
              nl = i2;
              indent = 0;
              break;
            case "\r": {
              const next = this.buffer[i2 + 1];
              if (!next && !this.atEnd)
                return this.setNext("block-scalar");
              if (next === "\n")
                break;
            }
            // fallthrough
            default:
              break loop;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("block-scalar");
        if (indent >= this.indentNext) {
          if (this.blockScalarIndent === -1)
            this.indentNext = indent;
          else {
            this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
          }
          do {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = this.buffer.indexOf("\n", cs);
          } while (nl !== -1);
          if (nl === -1) {
            if (!this.atEnd)
              return this.setNext("block-scalar");
            nl = this.buffer.length;
          }
        }
        let i = nl + 1;
        ch = this.buffer[i];
        while (ch === " ")
          ch = this.buffer[++i];
        if (ch === "	") {
          while (ch === "	" || ch === " " || ch === "\r" || ch === "\n")
            ch = this.buffer[++i];
          nl = i - 1;
        } else if (!this.blockScalarKeep) {
          do {
            let i2 = nl - 1;
            let ch2 = this.buffer[i2];
            if (ch2 === "\r")
              ch2 = this.buffer[--i2];
            const lastChar = i2;
            while (ch2 === " ")
              ch2 = this.buffer[--i2];
            if (ch2 === "\n" && i2 >= this.pos && i2 + 1 + indent > lastChar)
              nl = i2;
            else
              break;
          } while (true);
        }
        yield cst.SCALAR;
        yield* this.pushToIndex(nl + 1, true);
        return yield* this.parseLineStart();
      }
      *parsePlainScalar() {
        const inFlow = this.flowLevel > 0;
        let end = this.pos - 1;
        let i = this.pos - 1;
        let ch;
        while (ch = this.buffer[++i]) {
          if (ch === ":") {
            const next = this.buffer[i + 1];
            if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
              break;
            end = i;
          } else if (isEmpty(ch)) {
            let next = this.buffer[i + 1];
            if (ch === "\r") {
              if (next === "\n") {
                i += 1;
                ch = "\n";
                next = this.buffer[i + 1];
              } else
                end = i;
            }
            if (next === "#" || inFlow && flowIndicatorChars.has(next))
              break;
            if (ch === "\n") {
              const cs = this.continueScalar(i + 1);
              if (cs === -1)
                break;
              i = Math.max(i, cs - 2);
            }
          } else {
            if (inFlow && flowIndicatorChars.has(ch))
              break;
            end = i;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("plain-scalar");
        yield cst.SCALAR;
        yield* this.pushToIndex(end + 1, true);
        return inFlow ? "flow" : "doc";
      }
      *pushCount(n) {
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos += n;
          return n;
        }
        return 0;
      }
      *pushToIndex(i, allowEmpty) {
        const s = this.buffer.slice(this.pos, i);
        if (s) {
          yield s;
          this.pos += s.length;
          return s.length;
        } else if (allowEmpty)
          yield "";
        return 0;
      }
      *pushIndicators() {
        let n = 0;
        loop: while (true) {
          switch (this.charAt(0)) {
            case "!":
              n += yield* this.pushTag();
              n += yield* this.pushSpaces(true);
              continue loop;
            case "&":
              n += yield* this.pushUntil(isNotAnchorChar);
              n += yield* this.pushSpaces(true);
              continue loop;
            case "-":
            // this is an error
            case "?":
            // this is an error outside flow collections
            case ":": {
              const inFlow = this.flowLevel > 0;
              const ch1 = this.charAt(1);
              if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
                if (!inFlow)
                  this.indentNext = this.indentValue + 1;
                else if (this.flowKey)
                  this.flowKey = false;
                n += yield* this.pushCount(1);
                n += yield* this.pushSpaces(true);
                continue loop;
              }
            }
          }
          break loop;
        }
        return n;
      }
      *pushTag() {
        if (this.charAt(1) === "<") {
          let i = this.pos + 2;
          let ch = this.buffer[i];
          while (!isEmpty(ch) && ch !== ">")
            ch = this.buffer[++i];
          return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
        } else {
          let i = this.pos + 1;
          let ch = this.buffer[i];
          while (ch) {
            if (tagChars.has(ch))
              ch = this.buffer[++i];
            else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
              ch = this.buffer[i += 3];
            } else
              break;
          }
          return yield* this.pushToIndex(i, false);
        }
      }
      *pushNewline() {
        const ch = this.buffer[this.pos];
        if (ch === "\n")
          return yield* this.pushCount(1);
        else if (ch === "\r" && this.charAt(1) === "\n")
          return yield* this.pushCount(2);
        else
          return 0;
      }
      *pushSpaces(allowTabs) {
        let i = this.pos - 1;
        let ch;
        do {
          ch = this.buffer[++i];
        } while (ch === " " || allowTabs && ch === "	");
        const n = i - this.pos;
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos = i;
        }
        return n;
      }
      *pushUntil(test) {
        let i = this.pos;
        let ch = this.buffer[i];
        while (!test(ch))
          ch = this.buffer[++i];
        return yield* this.pushToIndex(i, false);
      }
    };
    exports.Lexer = Lexer;
  }
});

// node_modules/yaml/dist/parse/line-counter.js
var require_line_counter = __commonJS({
  "node_modules/yaml/dist/parse/line-counter.js"(exports) {
    "use strict";
    var LineCounter = class {
      constructor() {
        this.lineStarts = [];
        this.addNewLine = (offset) => this.lineStarts.push(offset);
        this.linePos = (offset) => {
          let low = 0;
          let high = this.lineStarts.length;
          while (low < high) {
            const mid = low + high >> 1;
            if (this.lineStarts[mid] < offset)
              low = mid + 1;
            else
              high = mid;
          }
          if (this.lineStarts[low] === offset)
            return { line: low + 1, col: 1 };
          if (low === 0)
            return { line: 0, col: offset };
          const start = this.lineStarts[low - 1];
          return { line: low, col: offset - start + 1 };
        };
      }
    };
    exports.LineCounter = LineCounter;
  }
});

// node_modules/yaml/dist/parse/parser.js
var require_parser = __commonJS({
  "node_modules/yaml/dist/parse/parser.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var cst = require_cst();
    var lexer = require_lexer();
    function includesToken(list, type) {
      for (let i = 0; i < list.length; ++i)
        if (list[i].type === type)
          return true;
      return false;
    }
    function findNonEmptyIndex(list) {
      for (let i = 0; i < list.length; ++i) {
        switch (list[i].type) {
          case "space":
          case "comment":
          case "newline":
            break;
          default:
            return i;
        }
      }
      return -1;
    }
    function isFlowToken(token) {
      switch (token?.type) {
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "flow-collection":
          return true;
        default:
          return false;
      }
    }
    function getPrevProps(parent) {
      switch (parent.type) {
        case "document":
          return parent.start;
        case "block-map": {
          const it = parent.items[parent.items.length - 1];
          return it.sep ?? it.start;
        }
        case "block-seq":
          return parent.items[parent.items.length - 1].start;
        /* istanbul ignore next should not happen */
        default:
          return [];
      }
    }
    function getFirstKeyStartProps(prev) {
      if (prev.length === 0)
        return [];
      let i = prev.length;
      loop: while (--i >= 0) {
        switch (prev[i].type) {
          case "doc-start":
          case "explicit-key-ind":
          case "map-value-ind":
          case "seq-item-ind":
          case "newline":
            break loop;
        }
      }
      while (prev[++i]?.type === "space") {
      }
      return prev.splice(i, prev.length);
    }
    function arrayPushArray(target, source) {
      if (source.length < 1e5)
        Array.prototype.push.apply(target, source);
      else
        for (let i = 0; i < source.length; ++i)
          target.push(source[i]);
    }
    function fixFlowSeqItems(fc) {
      if (fc.start.type === "flow-seq-start") {
        for (const it of fc.items) {
          if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
            if (it.key)
              it.value = it.key;
            delete it.key;
            if (isFlowToken(it.value)) {
              if (it.value.end)
                arrayPushArray(it.value.end, it.sep);
              else
                it.value.end = it.sep;
            } else
              arrayPushArray(it.start, it.sep);
            delete it.sep;
          }
        }
      }
    }
    var Parser = class {
      /**
       * @param onNewLine - If defined, called separately with the start position of
       *   each new line (in `parse()`, including the start of input).
       */
      constructor(onNewLine) {
        this.atNewLine = true;
        this.atScalar = false;
        this.indent = 0;
        this.offset = 0;
        this.onKeyLine = false;
        this.stack = [];
        this.source = "";
        this.type = "";
        this.lexer = new lexer.Lexer();
        this.onNewLine = onNewLine;
      }
      /**
       * Parse `source` as a YAML stream.
       * If `incomplete`, a part of the last line may be left as a buffer for the next call.
       *
       * Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
       *
       * @returns A generator of tokens representing each directive, document, and other structure.
       */
      *parse(source, incomplete = false) {
        if (this.onNewLine && this.offset === 0)
          this.onNewLine(0);
        for (const lexeme of this.lexer.lex(source, incomplete))
          yield* this.next(lexeme);
        if (!incomplete)
          yield* this.end();
      }
      /**
       * Advance the parser by the `source` of one lexical token.
       */
      *next(source) {
        this.source = source;
        if (node_process.env.LOG_TOKENS)
          console.log("|", cst.prettyToken(source));
        if (this.atScalar) {
          this.atScalar = false;
          yield* this.step();
          this.offset += source.length;
          return;
        }
        const type = cst.tokenType(source);
        if (!type) {
          const message = `Not a YAML token: ${source}`;
          yield* this.pop({ type: "error", offset: this.offset, message, source });
          this.offset += source.length;
        } else if (type === "scalar") {
          this.atNewLine = false;
          this.atScalar = true;
          this.type = "scalar";
        } else {
          this.type = type;
          yield* this.step();
          switch (type) {
            case "newline":
              this.atNewLine = true;
              this.indent = 0;
              if (this.onNewLine)
                this.onNewLine(this.offset + source.length);
              break;
            case "space":
              if (this.atNewLine && source[0] === " ")
                this.indent += source.length;
              break;
            case "explicit-key-ind":
            case "map-value-ind":
            case "seq-item-ind":
              if (this.atNewLine)
                this.indent += source.length;
              break;
            case "doc-mode":
            case "flow-error-end":
              return;
            default:
              this.atNewLine = false;
          }
          this.offset += source.length;
        }
      }
      /** Call at end of input to push out any remaining constructions */
      *end() {
        while (this.stack.length > 0)
          yield* this.pop();
      }
      get sourceToken() {
        const st = {
          type: this.type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
        return st;
      }
      *step() {
        const top = this.peek(1);
        if (this.type === "doc-end" && top?.type !== "doc-end") {
          while (this.stack.length > 0)
            yield* this.pop();
          this.stack.push({
            type: "doc-end",
            offset: this.offset,
            source: this.source
          });
          return;
        }
        if (!top)
          return yield* this.stream();
        switch (top.type) {
          case "document":
            return yield* this.document(top);
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return yield* this.scalar(top);
          case "block-scalar":
            return yield* this.blockScalar(top);
          case "block-map":
            return yield* this.blockMap(top);
          case "block-seq":
            return yield* this.blockSequence(top);
          case "flow-collection":
            return yield* this.flowCollection(top);
          case "doc-end":
            return yield* this.documentEnd(top);
        }
        yield* this.pop();
      }
      peek(n) {
        return this.stack[this.stack.length - n];
      }
      *pop(error) {
        const token = error ?? this.stack.pop();
        if (!token) {
          const message = "Tried to pop an empty stack";
          yield { type: "error", offset: this.offset, source: "", message };
        } else if (this.stack.length === 0) {
          yield token;
        } else {
          const top = this.peek(1);
          if (token.type === "block-scalar") {
            token.indent = "indent" in top ? top.indent : 0;
          } else if (token.type === "flow-collection" && top.type === "document") {
            token.indent = 0;
          }
          if (token.type === "flow-collection")
            fixFlowSeqItems(token);
          switch (top.type) {
            case "document":
              top.value = token;
              break;
            case "block-scalar":
              top.props.push(token);
              break;
            case "block-map": {
              const it = top.items[top.items.length - 1];
              if (it.value) {
                top.items.push({ start: [], key: token, sep: [] });
                this.onKeyLine = true;
                return;
              } else if (it.sep) {
                it.value = token;
              } else {
                Object.assign(it, { key: token, sep: [] });
                this.onKeyLine = !it.explicitKey;
                return;
              }
              break;
            }
            case "block-seq": {
              const it = top.items[top.items.length - 1];
              if (it.value)
                top.items.push({ start: [], value: token });
              else
                it.value = token;
              break;
            }
            case "flow-collection": {
              const it = top.items[top.items.length - 1];
              if (!it || it.value)
                top.items.push({ start: [], key: token, sep: [] });
              else if (it.sep)
                it.value = token;
              else
                Object.assign(it, { key: token, sep: [] });
              return;
            }
            /* istanbul ignore next should not happen */
            default:
              yield* this.pop();
              yield* this.pop(token);
          }
          if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
            const last = token.items[token.items.length - 1];
            if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
              if (top.type === "document")
                top.end = last.start;
              else
                top.items.push({ start: last.start });
              token.items.splice(-1, 1);
            }
          }
        }
      }
      *stream() {
        switch (this.type) {
          case "directive-line":
            yield { type: "directive", offset: this.offset, source: this.source };
            return;
          case "byte-order-mark":
          case "space":
          case "comment":
          case "newline":
            yield this.sourceToken;
            return;
          case "doc-mode":
          case "doc-start": {
            const doc = {
              type: "document",
              offset: this.offset,
              start: []
            };
            if (this.type === "doc-start")
              doc.start.push(this.sourceToken);
            this.stack.push(doc);
            return;
          }
        }
        yield {
          type: "error",
          offset: this.offset,
          message: `Unexpected ${this.type} token in YAML stream`,
          source: this.source
        };
      }
      *document(doc) {
        if (doc.value)
          return yield* this.lineEnd(doc);
        switch (this.type) {
          case "doc-start": {
            if (findNonEmptyIndex(doc.start) !== -1) {
              yield* this.pop();
              yield* this.step();
            } else
              doc.start.push(this.sourceToken);
            return;
          }
          case "anchor":
          case "tag":
          case "space":
          case "comment":
          case "newline":
            doc.start.push(this.sourceToken);
            return;
        }
        const bv = this.startBlockValue(doc);
        if (bv)
          this.stack.push(bv);
        else {
          yield {
            type: "error",
            offset: this.offset,
            message: `Unexpected ${this.type} token in YAML document`,
            source: this.source
          };
        }
      }
      *scalar(scalar) {
        if (this.type === "map-value-ind") {
          const prev = getPrevProps(this.peek(2));
          const start = getFirstKeyStartProps(prev);
          let sep2;
          if (scalar.end) {
            sep2 = scalar.end;
            sep2.push(this.sourceToken);
            delete scalar.end;
          } else
            sep2 = [this.sourceToken];
          const map = {
            type: "block-map",
            offset: scalar.offset,
            indent: scalar.indent,
            items: [{ start, key: scalar, sep: sep2 }]
          };
          this.onKeyLine = true;
          this.stack[this.stack.length - 1] = map;
        } else
          yield* this.lineEnd(scalar);
      }
      *blockScalar(scalar) {
        switch (this.type) {
          case "space":
          case "comment":
          case "newline":
            scalar.props.push(this.sourceToken);
            return;
          case "scalar":
            scalar.source = this.source;
            this.atNewLine = true;
            this.indent = 0;
            if (this.onNewLine) {
              let nl = this.source.indexOf("\n") + 1;
              while (nl !== 0) {
                this.onNewLine(this.offset + nl);
                nl = this.source.indexOf("\n", nl) + 1;
              }
            }
            yield* this.pop();
            break;
          /* istanbul ignore next should not happen */
          default:
            yield* this.pop();
            yield* this.step();
        }
      }
      *blockMap(map) {
        const it = map.items[map.items.length - 1];
        switch (this.type) {
          case "newline":
            this.onKeyLine = false;
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              it.start.push(this.sourceToken);
            }
            return;
          case "space":
          case "comment":
            if (it.value) {
              map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              if (this.atIndentedComment(it.start, map.indent)) {
                const prev = map.items[map.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  map.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
        }
        if (this.indent >= map.indent) {
          const atMapIndent = !this.onKeyLine && this.indent === map.indent;
          const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
          let start = [];
          if (atNextItem && it.sep && !it.value) {
            const nl = [];
            for (let i = 0; i < it.sep.length; ++i) {
              const st = it.sep[i];
              switch (st.type) {
                case "newline":
                  nl.push(i);
                  break;
                case "space":
                  break;
                case "comment":
                  if (st.indent > map.indent)
                    nl.length = 0;
                  break;
                default:
                  nl.length = 0;
              }
            }
            if (nl.length >= 2)
              start = it.sep.splice(nl[1]);
          }
          switch (this.type) {
            case "anchor":
            case "tag":
              if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start });
                this.onKeyLine = true;
              } else if (it.sep) {
                it.sep.push(this.sourceToken);
              } else {
                it.start.push(this.sourceToken);
              }
              return;
            case "explicit-key-ind":
              if (!it.sep && !it.explicitKey) {
                it.start.push(this.sourceToken);
                it.explicitKey = true;
              } else if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start, explicitKey: true });
              } else {
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: [this.sourceToken], explicitKey: true }]
                });
              }
              this.onKeyLine = true;
              return;
            case "map-value-ind":
              if (it.explicitKey) {
                if (!it.sep) {
                  if (includesToken(it.start, "newline")) {
                    Object.assign(it, { key: null, sep: [this.sourceToken] });
                  } else {
                    const start2 = getFirstKeyStartProps(it.start);
                    this.stack.push({
                      type: "block-map",
                      offset: this.offset,
                      indent: this.indent,
                      items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                    });
                  }
                } else if (it.value) {
                  map.items.push({ start: [], key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start, key: null, sep: [this.sourceToken] }]
                  });
                } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
                  const start2 = getFirstKeyStartProps(it.start);
                  const key = it.key;
                  const sep2 = it.sep;
                  sep2.push(this.sourceToken);
                  delete it.key;
                  delete it.sep;
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: start2, key, sep: sep2 }]
                  });
                } else if (start.length > 0) {
                  it.sep = it.sep.concat(start, this.sourceToken);
                } else {
                  it.sep.push(this.sourceToken);
                }
              } else {
                if (!it.sep) {
                  Object.assign(it, { key: null, sep: [this.sourceToken] });
                } else if (it.value || atNextItem) {
                  map.items.push({ start, key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: [], key: null, sep: [this.sourceToken] }]
                  });
                } else {
                  it.sep.push(this.sourceToken);
                }
              }
              this.onKeyLine = true;
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (atNextItem || it.value) {
                map.items.push({ start, key: fs, sep: [] });
                this.onKeyLine = true;
              } else if (it.sep) {
                this.stack.push(fs);
              } else {
                Object.assign(it, { key: fs, sep: [] });
                this.onKeyLine = true;
              }
              return;
            }
            default: {
              const bv = this.startBlockValue(map);
              if (bv) {
                if (bv.type === "block-seq") {
                  if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                    yield* this.pop({
                      type: "error",
                      offset: this.offset,
                      message: "Unexpected block-seq-ind on same line with key",
                      source: this.source
                    });
                    return;
                  }
                } else if (atMapIndent) {
                  map.items.push({ start });
                }
                this.stack.push(bv);
                return;
              }
            }
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *blockSequence(seq) {
        const it = seq.items[seq.items.length - 1];
        switch (this.type) {
          case "newline":
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                seq.items.push({ start: [this.sourceToken] });
            } else
              it.start.push(this.sourceToken);
            return;
          case "space":
          case "comment":
            if (it.value)
              seq.items.push({ start: [this.sourceToken] });
            else {
              if (this.atIndentedComment(it.start, seq.indent)) {
                const prev = seq.items[seq.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  seq.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
          case "anchor":
          case "tag":
            if (it.value || this.indent <= seq.indent)
              break;
            it.start.push(this.sourceToken);
            return;
          case "seq-item-ind":
            if (this.indent !== seq.indent)
              break;
            if (it.value || includesToken(it.start, "seq-item-ind"))
              seq.items.push({ start: [this.sourceToken] });
            else
              it.start.push(this.sourceToken);
            return;
        }
        if (this.indent > seq.indent) {
          const bv = this.startBlockValue(seq);
          if (bv) {
            this.stack.push(bv);
            return;
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *flowCollection(fc) {
        const it = fc.items[fc.items.length - 1];
        if (this.type === "flow-error-end") {
          let top;
          do {
            yield* this.pop();
            top = this.peek(1);
          } while (top?.type === "flow-collection");
        } else if (fc.end.length === 0) {
          switch (this.type) {
            case "comma":
            case "explicit-key-ind":
              if (!it || it.sep)
                fc.items.push({ start: [this.sourceToken] });
              else
                it.start.push(this.sourceToken);
              return;
            case "map-value-ind":
              if (!it || it.value)
                fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              return;
            case "space":
            case "comment":
            case "newline":
            case "anchor":
            case "tag":
              if (!it || it.value)
                fc.items.push({ start: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                it.start.push(this.sourceToken);
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (!it || it.value)
                fc.items.push({ start: [], key: fs, sep: [] });
              else if (it.sep)
                this.stack.push(fs);
              else
                Object.assign(it, { key: fs, sep: [] });
              return;
            }
            case "flow-map-end":
            case "flow-seq-end":
              fc.end.push(this.sourceToken);
              return;
          }
          const bv = this.startBlockValue(fc);
          if (bv)
            this.stack.push(bv);
          else {
            yield* this.pop();
            yield* this.step();
          }
        } else {
          const parent = this.peek(2);
          if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
            yield* this.pop();
            yield* this.step();
          } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            fixFlowSeqItems(fc);
            const sep2 = fc.end.splice(1, fc.end.length);
            sep2.push(this.sourceToken);
            const map = {
              type: "block-map",
              offset: fc.offset,
              indent: fc.indent,
              items: [{ start, key: fc, sep: sep2 }]
            };
            this.onKeyLine = true;
            this.stack[this.stack.length - 1] = map;
          } else {
            yield* this.lineEnd(fc);
          }
        }
      }
      flowScalar(type) {
        if (this.onNewLine) {
          let nl = this.source.indexOf("\n") + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf("\n", nl) + 1;
          }
        }
        return {
          type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
      }
      startBlockValue(parent) {
        switch (this.type) {
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return this.flowScalar(this.type);
          case "block-scalar-header":
            return {
              type: "block-scalar",
              offset: this.offset,
              indent: this.indent,
              props: [this.sourceToken],
              source: ""
            };
          case "flow-map-start":
          case "flow-seq-start":
            return {
              type: "flow-collection",
              offset: this.offset,
              indent: this.indent,
              start: this.sourceToken,
              items: [],
              end: []
            };
          case "seq-item-ind":
            return {
              type: "block-seq",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken] }]
            };
          case "explicit-key-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            start.push(this.sourceToken);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, explicitKey: true }]
            };
          }
          case "map-value-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, key: null, sep: [this.sourceToken] }]
            };
          }
        }
        return null;
      }
      atIndentedComment(start, indent) {
        if (this.type !== "comment")
          return false;
        if (this.indent <= indent)
          return false;
        return start.every((st) => st.type === "newline" || st.type === "space");
      }
      *documentEnd(docEnd) {
        if (this.type !== "doc-mode") {
          if (docEnd.end)
            docEnd.end.push(this.sourceToken);
          else
            docEnd.end = [this.sourceToken];
          if (this.type === "newline")
            yield* this.pop();
        }
      }
      *lineEnd(token) {
        switch (this.type) {
          case "comma":
          case "doc-start":
          case "doc-end":
          case "flow-seq-end":
          case "flow-map-end":
          case "map-value-ind":
            yield* this.pop();
            yield* this.step();
            break;
          case "newline":
            this.onKeyLine = false;
          // fallthrough
          case "space":
          case "comment":
          default:
            if (token.end)
              token.end.push(this.sourceToken);
            else
              token.end = [this.sourceToken];
            if (this.type === "newline")
              yield* this.pop();
        }
      }
    };
    exports.Parser = Parser;
  }
});

// node_modules/yaml/dist/public-api.js
var require_public_api = __commonJS({
  "node_modules/yaml/dist/public-api.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var errors = require_errors();
    var log = require_log();
    var identity = require_identity();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    function parseOptions(options) {
      const prettyErrors = options.prettyErrors !== false;
      const lineCounter$1 = options.lineCounter || prettyErrors && new lineCounter.LineCounter() || null;
      return { lineCounter: lineCounter$1, prettyErrors };
    }
    function parseAllDocuments(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      const docs = Array.from(composer$1.compose(parser$1.parse(source)));
      if (prettyErrors && lineCounter2)
        for (const doc of docs) {
          doc.errors.forEach(errors.prettifyError(source, lineCounter2));
          doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
        }
      if (docs.length > 0)
        return docs;
      return Object.assign([], { empty: true }, composer$1.streamInfo());
    }
    function parseDocument(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      let doc = null;
      for (const _doc of composer$1.compose(parser$1.parse(source), true, source.length)) {
        if (!doc)
          doc = _doc;
        else if (doc.options.logLevel !== "silent") {
          doc.errors.push(new errors.YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
          break;
        }
      }
      if (prettyErrors && lineCounter2) {
        doc.errors.forEach(errors.prettifyError(source, lineCounter2));
        doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
      }
      return doc;
    }
    function parse(src, reviver, options) {
      let _reviver = void 0;
      if (typeof reviver === "function") {
        _reviver = reviver;
      } else if (options === void 0 && reviver && typeof reviver === "object") {
        options = reviver;
      }
      const doc = parseDocument(src, options);
      if (!doc)
        return null;
      doc.warnings.forEach((warning) => log.warn(doc.options.logLevel, warning));
      if (doc.errors.length > 0) {
        if (doc.options.logLevel !== "silent")
          throw doc.errors[0];
        else
          doc.errors = [];
      }
      return doc.toJS(Object.assign({ reviver: _reviver }, options));
    }
    function stringify(value, replacer, options) {
      let _replacer = null;
      if (typeof replacer === "function" || Array.isArray(replacer)) {
        _replacer = replacer;
      } else if (options === void 0 && replacer) {
        options = replacer;
      }
      if (typeof options === "string")
        options = options.length;
      if (typeof options === "number") {
        const indent = Math.round(options);
        options = indent < 1 ? void 0 : indent > 8 ? { indent: 8 } : { indent };
      }
      if (value === void 0) {
        const { keepUndefined } = options ?? replacer ?? {};
        if (!keepUndefined)
          return void 0;
      }
      if (identity.isDocument(value) && !_replacer)
        return value.toString(options);
      return new Document.Document(value, _replacer, options).toString(options);
    }
    exports.parse = parse;
    exports.parseAllDocuments = parseAllDocuments;
    exports.parseDocument = parseDocument;
    exports.stringify = stringify;
  }
});

// node_modules/yaml/dist/index.js
var require_dist = __commonJS({
  "node_modules/yaml/dist/index.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var Schema = require_Schema();
    var errors = require_errors();
    var Alias = require_Alias();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var cst = require_cst();
    var lexer = require_lexer();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    var publicApi = require_public_api();
    var visit = require_visit();
    exports.Composer = composer.Composer;
    exports.Document = Document.Document;
    exports.Schema = Schema.Schema;
    exports.YAMLError = errors.YAMLError;
    exports.YAMLParseError = errors.YAMLParseError;
    exports.YAMLWarning = errors.YAMLWarning;
    exports.Alias = Alias.Alias;
    exports.isAlias = identity.isAlias;
    exports.isCollection = identity.isCollection;
    exports.isDocument = identity.isDocument;
    exports.isMap = identity.isMap;
    exports.isNode = identity.isNode;
    exports.isPair = identity.isPair;
    exports.isScalar = identity.isScalar;
    exports.isSeq = identity.isSeq;
    exports.Pair = Pair.Pair;
    exports.Scalar = Scalar.Scalar;
    exports.YAMLMap = YAMLMap.YAMLMap;
    exports.YAMLSeq = YAMLSeq.YAMLSeq;
    exports.CST = cst;
    exports.Lexer = lexer.Lexer;
    exports.LineCounter = lineCounter.LineCounter;
    exports.Parser = parser.Parser;
    exports.parse = publicApi.parse;
    exports.parseAllDocuments = publicApi.parseAllDocuments;
    exports.parseDocument = publicApi.parseDocument;
    exports.stringify = publicApi.stringify;
    exports.visit = visit.visit;
    exports.visitAsync = visit.visitAsync;
  }
});

// src/cli.ts
var import_yaml3 = __toESM(require_dist(), 1);
import { parseArgs } from "node:util";
import { copyFileSync, existsSync as existsSync3, mkdirSync as mkdirSync3, readFileSync as readFileSync3, readdirSync as readdirSync3, realpathSync as realpathSync2, statSync as statSync2, writeFileSync as writeFileSync3 } from "node:fs";
import { dirname as dirname3, join as join3, relative, resolve as resolve2 } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync as execFileSync3 } from "node:child_process";
import { homedir as homedir2, userInfo } from "node:os";

// src/model/validate.ts
var ValidationError = class extends Error {
  constructor(where, problems) {
    super(`${where} is not valid:
  - ${problems.join("\n  - ")}`);
    this.where = where;
    this.problems = problems;
  }
};
var isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var DATE = /^\d{4}-\d{2}-\d{2}$/;
var ID = /^[a-z0-9][a-z0-9-]{0,62}$/;
var Checker = class {
  problems = [];
  req(o, k, type, path = "") {
    const v = o[k];
    const p = path + k;
    if (v === void 0 || v === null) {
      this.problems.push(`${p} is required`);
      return false;
    }
    const ok = type === "array" ? Array.isArray(v) : type === "object" ? isObj(v) : typeof v === type;
    if (!ok) {
      this.problems.push(`${p} must be a ${type}`);
      return false;
    }
    if (type === "number" && !Number.isFinite(v)) {
      this.problems.push(`${p} must be a finite number`);
      return false;
    }
    if (type === "string" && v.trim() === "") {
      this.problems.push(`${p} must not be empty`);
      return false;
    }
    return true;
  }
  opt(o, k, type, path = "") {
    const v = o[k];
    if (v === void 0 || v === null) return;
    if (typeof v !== type || type === "number" && !Number.isFinite(v)) this.problems.push(`${path + k} must be a ${type}`);
  }
  oneOf(o, k, values, path = "") {
    if (typeof o[k] === "string" && !values.includes(o[k])) {
      this.problems.push(`${path + k} must be one of: ${values.join(", ")} (got "${o[k]}")`);
    }
  }
  date(o, k, path = "") {
    const v = o[k];
    if (typeof v === "string" && !DATE.test(v)) this.problems.push(`${path + k} must be a date like 2027-01-15 (got "${v}")`);
  }
};
var KINDS = ["rate", "count", "mean", "custom"];
var DIRS = ["increase", "decrease"];
var STATUSES = ["draft", "open", "live", "in_review", "decided"];
var METHODS = ["experiment", "flag_comparison", "before_after", "manual", "ad_test"];
var STAGES = ["build", "demand"];
var DECISIONS = ["keep", "iterate", "kill", "extend"];
var ORIGINS = ["forward", "retro"];
var EVIDENCE = ["observed", "assumed"];
var REASONING_HELD = ["held", "partly", "wrong"];
function metric(c, m, path) {
  c.req(m, "name", "string", path);
  if (c.req(m, "kind", "string", path)) c.oneOf(m, "kind", KINDS, path);
  if (c.req(m, "direction", "string", path)) c.oneOf(m, "direction", DIRS, path);
  for (const k of ["query", "event", "denominator_event"]) c.opt(m, k, "string", path);
}
function validateBet(raw, where = "bet") {
  const c = new Checker();
  if (!isObj(raw)) throw new ValidationError(where, ["file must contain a YAML mapping"]);
  const b = raw;
  if (c.req(b, "id", "string") && !ID.test(b.id)) c.problems.push(`id must be lowercase letters, digits and dashes (got "${b.id}")`);
  for (const k of ["title", "owner", "created_at", "hypothesis", "kill_rule", "effort_from"]) c.req(b, k, "string");
  if (c.req(b, "status", "string")) c.oneOf(b, "status", STATUSES);
  if (c.req(b, "primary_metric", "object")) {
    const m = b.primary_metric;
    metric(c, m, "primary_metric.");
    c.req(m, "threshold", "number", "primary_metric.");
    if (c.req(m, "kill_threshold", "number", "primary_metric.") && typeof m.threshold === "number") {
      const kt = m.kill_threshold, t = m.threshold;
      if (m.direction === "increase" && kt > t) c.problems.push("primary_metric.kill_threshold must not be above threshold for an increase metric");
      if (m.direction === "decrease" && kt < t) c.problems.push("primary_metric.kill_threshold must not be below threshold for a decrease metric");
    }
  }
  if (c.req(b, "guardrail", "object")) {
    const g = b.guardrail;
    metric(c, g, "guardrail.");
    c.opt(g, "limit", "number", "guardrail.");
    c.opt(g, "tolerance", "number", "guardrail.");
    if (g.limit == null && g.tolerance == null) c.problems.push("guardrail needs a limit (absolute) or a tolerance (relative to baseline), or both");
    if (typeof g.tolerance === "number" && (g.tolerance < 0 || g.tolerance > 10)) c.problems.push("guardrail.tolerance is a fraction, e.g. 0.1 for 10%");
  }
  if (c.req(b, "window_days", "number") && (b.window_days < 1 || !Number.isInteger(b.window_days))) c.problems.push("window_days must be a whole number of days, at least 1");
  if (c.req(b, "review_date", "string")) c.date(b, "review_date");
  if (b.origin != null) c.oneOf(b, "origin", ORIGINS);
  if (b.origin === "retro") {
    if (b.prediction != null) c.problems.push("a retro bet has no prediction (prediction: null): the outcome may already be visible");
    if (b.ai_prediction != null) c.problems.push("a retro bet has no AI forecast (ai_prediction: null)");
    if (!isObj(b.retro)) c.problems.push("a retro bet needs retro: { units, shipped_at, lines_changed, ai_marked, estimate }");
    else {
      c.req(b.retro, "units", "array", "retro.");
      if (c.req(b.retro, "shipped_at", "string", "retro.")) c.date(b.retro, "shipped_at", "retro.");
      if (b.retro.estimate != null) {
        if (!isObj(b.retro.estimate)) c.problems.push("retro.estimate must be a mapping or null");
        else for (const k of ["cost_usd", "low_usd", "high_usd"]) c.req(b.retro.estimate, k, "number", "retro.estimate.");
      }
    }
  } else if (c.req(b, "prediction", "number")) {
    const p = b.prediction;
    if (p < 0.05 || p > 0.95) c.problems.push(`prediction must be between 0.05 and 0.95 (got ${p})`);
  }
  if (b.ai_prediction != null) {
    if (!isObj(b.ai_prediction)) c.problems.push("ai_prediction must be a mapping or null");
    else {
      const a = b.ai_prediction;
      if (c.req(a, "p", "number", "ai_prediction.") && (a.p < 0.05 || a.p > 0.95)) c.problems.push(`ai_prediction.p must be between 0.05 and 0.95 (got ${a.p})`);
      c.req(a, "model", "string", "ai_prediction.");
      c.req(a, "at", "string", "ai_prediction.");
    }
  }
  if (b.reasoning != null) {
    if (!isObj(b.reasoning)) c.problems.push("reasoning must be a mapping or null");
    else {
      const r = b.reasoning;
      if (c.req(r, "why", "string", "reasoning.") && !r.why.trim()) c.problems.push("reasoning.why must not be empty");
      if (c.req(r, "evidence", "string", "reasoning.")) c.oneOf(r, "evidence", EVIDENCE, "reasoning.");
      c.opt(r, "riskiest_assumption", "string", "reasoning.");
      c.opt(r, "premortem", "string", "reasoning.");
      if (r.ai_challenges != null && (!Array.isArray(r.ai_challenges) || r.ai_challenges.length > 5 || r.ai_challenges.some((x) => typeof x !== "string"))) c.problems.push("reasoning.ai_challenges must be a list of at most 5 strings");
    }
  }
  if (b.stage != null) c.oneOf(b, "stage", STAGES);
  if (b.stage === "demand") {
    if (b.origin === "retro") c.problems.push("a demand test can't be a retro bet: it runs before anything is built");
    if (!isObj(b.demand)) c.problems.push("a demand bet needs demand: { control, budget_usd, plan, readings }");
    else {
      if (c.req(b.demand, "control", "string", "demand.") && !b.demand.control.trim()) c.problems.push("demand.control must say what the control ad says");
      if (c.req(b.demand, "budget_usd", "number", "demand.") && !(b.demand.budget_usd > 0)) c.problems.push("demand.budget_usd must be above 0");
      if (b.demand.readings != null && !Array.isArray(b.demand.readings)) c.problems.push("demand.readings must be a list");
    }
    if (isObj(b.primary_metric) && typeof b.primary_metric.threshold === "number" && b.primary_metric.threshold <= 1) c.problems.push("a demand test's threshold is a lift over the control, so it must be above 1 (e.g. 2 = twice the signups per dollar)");
  } else if (b.demand != null) c.problems.push("demand is only for bets with stage: demand");
  if (b.agent_budget_usd != null) {
    if (typeof b.agent_budget_usd !== "number" || !(b.agent_budget_usd > 0)) c.problems.push("agent_budget_usd must be a number above 0, or null");
    if (b.origin === "retro") c.problems.push("a retro bet has no agent budget: its work was done before the bet");
  }
  if (b.feature_record != null && (!isObj(b.feature_record) || typeof b.feature_record.file !== "string")) c.problems.push("feature_record must be { file, updated_at, source } or null");
  if (c.req(b, "links", "object")) {
    const l = b.links;
    c.req(l, "branches", "array", "links.");
    c.req(l, "sessions", "array", "links.");
  }
  if (b.live_at != null) {
    c.opt(b, "live_at", "string");
    c.date(b, "live_at");
  }
  c.req(b, "policy_confirmations", "array");
  c.req(b, "evidence", "array");
  c.req(b, "reviews", "array");
  if (Array.isArray(b.evidence)) {
    b.evidence.forEach((e, i) => {
      if (!isObj(e)) {
        c.problems.push(`evidence[${i}] must be a mapping`);
        return;
      }
      const p = `evidence[${i}].`;
      c.req(e, "metric", "string", p);
      if (c.req(e, "method", "string", p)) c.oneOf(e, "method", METHODS, p);
      c.opt(e, "value", "number", p);
      c.opt(e, "n", "number", p);
      c.opt(e, "baseline", "number", p);
    });
  }
  if (b.decision != null) {
    if (!isObj(b.decision)) c.problems.push("decision must be a mapping or null");
    else {
      const d = b.decision;
      if (c.req(d, "value", "string", "decision.")) c.oneOf(d, "value", DECISIONS, "decision.");
      c.req(d, "why", "string", "decision.");
      c.req(d, "by", "string", "decision.");
      if (d.reasoning_held != null) c.oneOf(d, "reasoning_held", REASONING_HELD, "decision.");
    }
  }
  if (c.problems.length) throw new ValidationError(where, c.problems);
  b.links = { branches: [], sessions: [], flag: null, experiment: null, follows: null, ...b.links };
  b.sensitive_areas ??= [];
  b.extends ??= 0;
  b.effort ??= { updated_at: null, sessions: {} };
  b.decision ??= null;
  b.ai_prediction ??= null;
  b.origin ??= "forward";
  b.reasoning ??= null;
  if (isObj(b.reasoning)) {
    b.reasoning.riskiest_assumption ??= null;
    b.reasoning.premortem ??= null;
    b.reasoning.sharpened ??= false;
    b.reasoning.ai_challenges ??= [];
  }
  if (isObj(b.decision)) b.decision.reasoning_held ??= null;
  b.feature_record ??= null;
  b.retro ??= null;
  b.stage ??= "build";
  b.demand ??= null;
  b.agent_budget_usd ??= null;
  if (isObj(b.demand)) {
    b.demand.plan ??= null;
    b.demand.readings ??= [];
  }
  b.decided_at ??= null;
  b.live_at ??= null;
  return b;
}
function validatePolicy(raw, where = "policy.yaml") {
  const c = new Checker();
  if (!isObj(raw)) throw new ValidationError(where, ["file must contain a YAML mapping"]);
  const p = raw;
  c.opt(p, "min_sample", "number");
  c.opt(p, "max_extends_without_force", "number");
  const never = p.never_test ?? [];
  if (!Array.isArray(never)) c.problems.push("never_test must be a list");
  else never.forEach((r, i) => {
    if (!isObj(r)) {
      c.problems.push(`never_test[${i}] must be a mapping with id and rule`);
      return;
    }
    c.req(r, "id", "string", `never_test[${i}].`);
    c.req(r, "rule", "string", `never_test[${i}].`);
  });
  const areas = p.sensitive_areas ?? [];
  if (!Array.isArray(areas) || areas.some((a) => typeof a !== "string")) c.problems.push("sensitive_areas must be a list of words");
  if (c.problems.length) throw new ValidationError(where, c.problems);
  return {
    version: p.version ?? 1,
    min_sample: p.min_sample ?? 100,
    require_guardrail: p.require_guardrail ?? true,
    max_extends_without_force: p.max_extends_without_force ?? 1,
    never_test: never,
    sensitive_areas: areas
  };
}
function validateConfig(raw, where = "config.yaml") {
  const c = new Checker();
  if (!isObj(raw)) throw new ValidationError(where, ["file must contain a YAML mapping"]);
  const o = raw;
  c.oneOf(o, "adapter", ["manual", "posthog"]);
  c.opt(o, "idle_gap_minutes", "number");
  c.opt(o, "default_window_days", "number");
  if (o.repo_paths != null && !Array.isArray(o.repo_paths)) c.problems.push("repo_paths must be a list of paths");
  if (c.problems.length) throw new ValidationError(where, c.problems);
  return {
    version: o.version ?? 1,
    owner: o.owner ?? null,
    adapter: o.adapter ?? "manual",
    repo_paths: o.repo_paths ?? [],
    transcripts_dir: o.transcripts_dir ?? null,
    pricing: o.pricing ?? null,
    idle_gap_minutes: o.idle_gap_minutes ?? 5,
    default_window_days: o.default_window_days ?? 21
  };
}
function validatePricing(raw, where = "pricing") {
  const c = new Checker();
  if (!isObj(raw)) throw new ValidationError(where, ["file must contain a YAML mapping"]);
  c.req(raw, "as_of", "string");
  if (c.req(raw, "models", "object")) {
    for (const [model, e] of Object.entries(raw.models)) {
      if (!isObj(e)) {
        c.problems.push(`models.${model} must be a mapping`);
        continue;
      }
      for (const k of ["input", "output", "cache_write_5m", "cache_write_1h", "cache_read"]) c.req(e, k, "number", `models.${model}.`);
      if (e.fast != null && !isObj(e.fast)) c.problems.push(`models.${model}.fast must be a mapping`);
    }
  }
  if (c.problems.length) throw new ValidationError(where, c.problems);
  return { currency: "USD", ...raw };
}

// src/review/wilson.ts
function wilson(p, n, z = 1.96) {
  const denom = 1 + z * z / n;
  const centre = p + z * z / (2 * n);
  const half = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [Math.max(0, (centre - half) / denom), Math.min(1, (centre + half) / denom)];
}

// src/demand/demand.ts
function binomUpperTail(k, n, p) {
  if (k <= 0) return 1;
  if (k > n) return 0;
  let logC = 0;
  for (let i = 1; i <= k; i++) logC += Math.log(n - k + i) - Math.log(i);
  let t = 0;
  for (let i = k; i <= n; i++) {
    t += Math.exp(logC + i * Math.log(p) + (n - i) * Math.log1p(-p));
    logC += Math.log(n - i) - Math.log(i + 1);
  }
  return Math.min(1, t);
}
function interval(kF, kC, sF, sC) {
  const k = kF + kC;
  const [lo, hi] = wilson(kF / k, k);
  const toLift = (pi) => pi / (1 - pi) * (sC / sF);
  return [toLift(lo), hi >= 1 ? null : toLift(hi)];
}
function isDemandHit(kF, kC, sF, sC, bar) {
  if (kC === 0 || kF === 0) return false;
  return kF / sF / (kC / sC) >= bar && interval(kF, kC, sF, sC)[0] > 1;
}
function liftOf(feature, control) {
  for (const [name, a] of [["feature", feature], ["control", control]]) {
    if (!(a.spend_usd > 0)) throw new RangeError(`${name} spend must be above 0`);
    if (!Number.isInteger(a.signups) || a.signups < 0) throw new RangeError(`${name} signups must be a whole number, 0 or more`);
  }
  if (control.signups === 0) throw new RangeError("The control got no signups, so there's nothing to compare against. Check tracking, or the control needs more budget.");
  const sF = feature.spend_usd, sC = control.spend_usd;
  const [lo, hi] = interval(feature.signups, control.signups, sF, sC);
  const r = (x) => Math.round(x * 1e3) / 1e3;
  return {
    lift: r(feature.signups / sF / (control.signups / sC)),
    low: r(lo),
    high: hi === null ? null : r(hi),
    p_value: r(binomUpperTail(feature.signups, feature.signups + control.signups, sF / (sF + sC))),
    signups: feature.signups + control.signups,
    spend_usd: Math.round((sF + sC) * 100) / 100,
    cost_per_signup: { feature: feature.signups ? Math.round(sF / feature.signups * 100) / 100 : null, control: Math.round(sC / control.signups * 100) / 100 }
  };
}
function poisson(m, max) {
  const out = [];
  let lp = -m;
  for (let k = 0; k <= max; k++) {
    if (k > 0) lp += Math.log(m) - Math.log(k);
    out.push(Math.exp(lp));
  }
  return out;
}
function hitChance({ control_cpa, lift, bar, spend_per_arm }) {
  const mC = spend_per_arm / control_cpa, mF = lift * mC;
  const maxC = Math.ceil(mC + 10 * Math.sqrt(mC) + 10), maxF = Math.ceil(mF + 10 * Math.sqrt(mF) + 10);
  const pC = poisson(mC, maxC), pF = poisson(mF, maxF);
  const tailF = new Array(maxF + 2).fill(0);
  for (let k = maxF; k >= 0; k--) tailF[k] = tailF[k + 1] + pF[k];
  let p = 0;
  for (let kC = 1; kC <= maxC; kC++) {
    let kF = Math.max(1, Math.ceil(bar * kC));
    while (kF <= maxF && !isDemandHit(kF, kC, spend_per_arm, spend_per_arm, bar)) kF++;
    if (kF <= maxF) p += pC[kC] * tailF[kF];
  }
  return p;
}
var r2 = (x) => Math.round(x * 100) / 100;
function plan({ control_cpa, lift, bar, power = 0.8 }) {
  if (!(control_cpa > 0)) throw new RangeError("control_cpa must be above 0");
  if (!(bar > 1)) throw new RangeError("the bar must be above 1: the test asks whether the feature does better than the control");
  if (!(lift > bar)) return null;
  const chance = (s) => hitChance({ control_cpa, lift, bar, spend_per_arm: s });
  let hi = control_cpa * 5;
  while (chance(hi) < power) {
    hi *= 2;
    if (hi > control_cpa * 2e3) return null;
  }
  let lo = 0;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (chance(mid) >= power) hi = mid;
    else lo = mid;
  }
  return {
    control_cpa,
    lift,
    bar,
    power,
    spend_per_arm_usd: r2(hi),
    total_usd: r2(2 * hi),
    expected_signups: { control: r2(hi / control_cpa), feature: r2(lift * hi / control_cpa) }
  };
}
function detectableLift({ control_cpa, total_usd, bar, power = 0.8 }) {
  const chance = (l) => hitChance({ control_cpa, lift: l, bar, spend_per_arm: total_usd / 2 });
  if (chance(20) < power) return null;
  let lo = bar, hi = 20;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (chance(mid) >= power) hi = mid;
    else lo = mid;
  }
  return Math.round(hi * 100) / 100;
}

// src/demand/bet.ts
var DEMAND_METRIC = "signups_per_dollar_vs_control";
var DEMAND_GUARDRAIL = "ad_spend_usd";
var DEMAND_SPENT_SHARE = 0.9;
function adSpend(bet) {
  const r = bet.demand?.readings.at(-1);
  return r ? Math.round((r.feature.spend_usd + r.control.spend_usd) * 100) / 100 : 0;
}
function demandLift(bet) {
  const r = bet.demand?.readings.at(-1);
  if (!r) return null;
  try {
    return liftOf(r.feature, r.control);
  } catch {
    return null;
  }
}

// src/review/memo.ts
var NUM = /(?<![\w.])[-+]?\$?\d[\d,]*(?:\.\d+)?%?/g;
function numbersIn(text) {
  const cleaned = text.replace(/\b\d{4}-\d{2}-\d{2}(T[\d:.]+Z)?\b/g, " ").replace(/\b[a-z][a-z0-9]*(?:-[a-z0-9]+)+\b/g, " ");
  return cleaned.match(NUM) ?? [];
}
function decimals(s) {
  const m = s.replace(/[%$,]/g, "").match(/\.(\d+)$/);
  return m ? m[1].length : 0;
}
function factNumbers(value, out = []) {
  if (typeof value === "number" && Number.isFinite(value)) out.push(value);
  else if (typeof value === "string") for (const n of numbersIn(value)) out.push(parseFloat(n.replace(/[$,%]/g, "")));
  else if (Array.isArray(value)) value.forEach((v) => factNumbers(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => factNumbers(v, out));
  return out;
}
function checkMemoNumbers(memo, facts) {
  const known = factNumbers(facts);
  const bad = [];
  for (const raw of numbersIn(memo)) {
    const v = parseFloat(raw.replace(/[$,%+]/g, ""));
    if (!Number.isFinite(v)) continue;
    if (Number.isInteger(v) && Math.abs(v) <= 10 && !raw.includes("%") && !raw.includes("$")) continue;
    const tol = 0.5 * 10 ** -decimals(raw) + 1e-9;
    const pct2 = raw.endsWith("%");
    const ok = known.some((k) => Math.abs(k - v) <= tol || pct2 && Math.abs(k * 100 - v) <= tol || Math.abs(Math.abs(k) - Math.abs(v)) <= tol);
    if (!ok) bad.push(raw);
  }
  return bad;
}
var fmt = (v) => v == null ? "unknown" : String(v);
var usd = (v) => `$${v.toFixed(2)}`;
function templateMemo(bet, ev, rec, effort, humanHours) {
  const p = ev.inputs.primary;
  const g = ev.inputs.guardrail;
  const lines = [];
  const word = { hit: "hit", miss: "missed", guardrail_breach: "breached its guardrail", inconclusive: "is inconclusive" }[ev.outcome];
  lines.push(`**Result.** The bet ${word}: ${p.name} = ${fmt(p.value)} against a threshold of ${p.threshold} (baseline ${fmt(p.baseline)}, n = ${fmt(p.n)}, method ${p.method ?? "none"}). Guardrail ${g.name} = ${fmt(g.value)}.`);
  lines.push("");
  lines.push(`**Recommendation: ${rec.value ?? "wait"}.**`);
  for (const r of [...ev.reasons, ...rec.reasons]) lines.push(`- ${r}`);
  lines.push("");
  const cost = effort.unpriced_models.length ? `${usd(effort.cost_usd)} plus unpriced use of ${effort.unpriced_models.join(", ")}` : usd(effort.cost_usd);
  lines.push(`**What it cost.** Agent: ${cost} API-equivalent, ${effort.total_tokens.toLocaleString("en-US")} tokens, ${effort.active_minutes} active minutes over ${effort.sessions} session(s). Your time: ${humanHours == null ? "not recorded yet" : `${humanHours} hours`}.${bet.agent_budget_usd ? ` Agent budget: ${usd(bet.agent_budget_usd)}, of which it spent ${Math.round(effort.cost_usd / bet.agent_budget_usd * 100)}%.` : ""}`);
  lines.push("");
  lines.push(`**Caveats.** ${ev.caveats.length ? ev.caveats.join(" ") : "None recorded with the evidence."}`);
  lines.push("");
  const flip = ev.outcome === "hit" ? `A later reading below ${p.threshold}, or a guardrail breach.` : ev.outcome === "inconclusive" ? `A reading with n of at least ${ev.inputs.min_sample} after the window ends.` : ev.outcome === "guardrail_breach" ? `A change that brings ${g.name} back inside its bound.` : `A reading at or past ${p.threshold}.`;
  lines.push(`**What would change this.** ${flip}`);
  return lines.join("\n");
}
var KILL_CHECKLIST = [
  "Turn off the feature flag (or remove the entry point) for everyone.",
  "Remove the code paths behind it, and any migrations or jobs it added.",
  "Remove docs, help text and UI entry points that mention it.",
  "Remove tracking events that only existed for it, so dashboards don't go stale.",
  "Tell anyone who used it, if anyone did."
];

// src/record/record.ts
var RECORD_SECTIONS = ["What it's for", "What was built", "How it's measured", "What it cost", "How it turned out"];
var RECORD_MAX_WORDS = 450;
var RECORD_RULES = [
  `Use exactly these sections as "## " headings: ${RECORD_SECTIONS.join(", ")}.`,
  `Under "What it's for", quote the hypothesis word for word, and the owner's why word for word if there is one. Do not rewrite intent from the code.`,
  "Describe what was built from the commit subjects and changed files. Name files in backticks; every file you name must be in built.files or exist in the repo.",
  "Use only numbers that appear in these facts. If something is unknown, say so.",
  `Plain words, under ${RECORD_MAX_WORDS} words. Write for the next person or agent who has to change or remove this feature.`
];
var norm = (s) => s.replace(/[>*_`]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
function sectionText(md, name) {
  const lines = md.split("\n");
  const start = lines.findIndex((l) => l.trim().toLowerCase() === `## ${name.toLowerCase()}`);
  if (start < 0) return null;
  const end = lines.findIndex((l, i) => i > start && /^##\s/.test(l));
  return lines.slice(start + 1, end < 0 ? void 0 : end).join("\n");
}
function pathsIn(md) {
  return [...md.matchAll(/`([^`\s]+)`/g)].map((m) => m[1]).filter((p) => (p.includes("/") || /\.[A-Za-z0-9]{1,8}$/.test(p)) && !/^(branch|commit):/.test(p) && !/^https?:/.test(p));
}
function checkRecord(md, facts, fileExists) {
  const problems = [];
  const body = md.replace(/^---\n[\s\S]*?\n---\n/, "");
  for (const s of RECORD_SECTIONS) if (sectionText(body, s) === null) problems.push(`Missing the section "## ${s}".`);
  const intent = sectionText(body, RECORD_SECTIONS[0]);
  if (intent !== null) {
    if (!norm(intent).includes(norm(facts.bet.hypothesis))) problems.push(`"What it's for" must quote the hypothesis word for word: "${facts.bet.hypothesis}"`);
    if (facts.bet.reasoning && !norm(intent).includes(norm(facts.bet.reasoning.why))) problems.push(`"What it's for" must quote the owner's why word for word: "${facts.bet.reasoning.why}"`);
  }
  const known = new Set(facts.built.files.map((f2) => f2.path));
  const missing = pathsIn(body).filter((p) => !known.has(p) && !fileExists(p));
  if (missing.length) problems.push(`Names files that aren't in this feature's changes or the repo: ${[...new Set(missing)].join(", ")}.`);
  const bad = checkMemoNumbers(body.replace(/`[^`]*`/g, " "), facts);
  if (bad.length) problems.push(`Cites numbers that are not in the facts: ${[...new Set(bad)].join(", ")}. Use only numbers from \`${facts.write_with.split(" --write")[0]}\`, or say it's unknown.`);
  const words2 = body.split(/\s+/).filter(Boolean).length;
  if (words2 > RECORD_MAX_WORDS) problems.push(`Too long: ${words2} words. Keep it under ${RECORD_MAX_WORDS}.`);
  return problems;
}
var usd2 = (v) => `$${v.toFixed(2)}`;
var fmt2 = (v) => v == null ? "unknown" : String(v);
function templateRecord(f2) {
  const b = f2.bet, out = [];
  out.push(`# ${b.title}`, "");
  out.push(`## ${RECORD_SECTIONS[0]}`, "", `> ${b.hypothesis.trim()}`, "");
  if (b.reasoning) {
    out.push(`Why, in ${b.owner}'s words (${b.reasoning.evidence === "observed" ? "based on something observed" : "an assumption"}):`, "", `> ${b.reasoning.why.trim()}`, "");
    if (b.reasoning.riskiest_assumption) out.push(`Riskiest assumption: ${b.reasoning.riskiest_assumption}`, "");
    if (b.reasoning.premortem) out.push(`If it missed, the likely reason given in advance: ${b.reasoning.premortem}`, "");
  }
  if (b.origin === "retro") out.push("This is a retro bet: it was opened after the feature shipped, so the intent above was written in hindsight.", "");
  out.push(`## ${RECORD_SECTIONS[1]}`, "");
  if (!f2.built.units.length && !f2.built.commit_subjects.length) out.push("Nothing linked yet: no merged branch or commits were found for this bet.");
  for (const u of f2.built.units) out.push(`- ${u.title} (${u.shipped_at ? `shipped ${u.shipped_at}` : "not merged"}${u.lines_changed != null ? `, ${u.lines_changed} lines changed` : ""}${u.pr != null ? `, PR ${u.pr}` : ""})`);
  for (const s of f2.built.commit_subjects.slice(0, 8)) out.push(`- ${s}`);
  if (f2.built.files.length) {
    out.push("", `Files changed (${f2.built.files_count}):`, "");
    for (const x of f2.built.files.slice(0, 15)) out.push(`- \`${x.path}\`${x.status === "D" ? " (removed)" : x.status === "A" ? " (added)" : ""}`);
    if (f2.built.files_count > 15) out.push(`- and more; see the facts from \`aikyu-bets doc ${b.id}\``);
  }
  out.push("", `## ${RECORD_SECTIONS[2]}`, "");
  const pm = b.primary_metric, g = b.guardrail;
  out.push(`- Win: ${pm.name} ${pm.direction === "increase" ? "at or above" : "at or below"} ${pm.threshold} within ${b.window_days} days of launch.`);
  out.push(`- Kill: ${b.kill_rule}`);
  out.push(`- Guardrail: ${g.name}${g.limit != null ? ` must stay ${g.direction === "decrease" ? "at or below" : "at or above"} ${g.limit}` : ""}${g.tolerance != null ? `${g.limit != null ? " and" : ""} may not move more than ${g.tolerance} (as a fraction) the wrong way` : ""}.`);
  out.push("", `## ${RECORD_SECTIONS[3]}`, "");
  out.push(`Agent: ${usd2(f2.cost.measured_usd)} API-equivalent, measured over ${f2.cost.sessions} session(s) and ${f2.cost.active_minutes} active minutes${f2.cost.unpriced_models.length ? `, plus unpriced use of ${f2.cost.unpriced_models.join(", ")}` : ""}.`);
  if (f2.cost.estimated) out.push("", `Older work with no transcripts left: about ${usd2(f2.cost.estimated.cost_usd)} (range ${usd2(f2.cost.estimated.low_usd)} to ${usd2(f2.cost.estimated.high_usd)}), estimated and not included above.`);
  out.push("", `## ${RECORD_SECTIONS[4]}`, "");
  const r = f2.result;
  if (!r.latest_review) out.push(`Not reviewed yet. Review date: ${b.review_date}.`);
  else {
    out.push(`Latest review (${r.latest_review.at.slice(0, 10)}): ${r.latest_review.outcome.replace("_", " ")}, recommending ${r.latest_review.recommendation ?? "waiting"}.`);
    for (const x of r.readings) out.push(`- ${x.metric}: ${fmt2(x.value)} (n = ${fmt2(x.n)}, baseline ${fmt2(x.baseline)}, ${x.method.replace("_", " ")})`);
  }
  if (r.decision) {
    out.push("", `Decision: **${r.decision.value}**, by ${r.decision.by} on ${r.decision.at.slice(0, 10)}. "${r.decision.why}"`);
    if (r.decision.reasoning_held) out.push("", `Did the reason hold? ${r.decision.reasoning_held === "held" ? "Yes" : r.decision.reasoning_held === "partly" ? "Partly" : "No"}, by the owner's account.`);
  }
  return out.join("\n") + "\n";
}
var escHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
function recordToHtml(md) {
  const inline = (s) => escHtml(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  const out = [];
  let list = false;
  const close = () => {
    if (list) {
      out.push("</ul>");
      list = false;
    }
  };
  for (const raw of md.replace(/^---\n[\s\S]*?\n---\n/, "").split("\n")) {
    const l = raw.trimEnd();
    if (/^#\s/.test(l)) {
      close();
      continue;
    }
    if (/^##\s/.test(l)) {
      close();
      out.push(`<h4>${inline(l.replace(/^##\s+/, ""))}</h4>`);
      continue;
    }
    if (/^>\s?/.test(l)) {
      close();
      out.push(`<blockquote>${inline(l.replace(/^>\s?/, ""))}</blockquote>`);
      continue;
    }
    if (/^[-*]\s/.test(l)) {
      if (!list) {
        out.push("<ul>");
        list = true;
      }
      out.push(`<li>${inline(l.replace(/^[-*]\s+/, ""))}</li>`);
      continue;
    }
    if (!l.trim()) {
      close();
      continue;
    }
    close();
    out.push(`<p>${inline(l)}</p>`);
  }
  close();
  return out.join("\n");
}

// src/record/lookup.ts
var import_yaml = __toESM(require_dist(), 1);
function splitRecord(text) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) return { front: {}, body: text };
  let front = {};
  try {
    const y = import_yaml.default.parse(m[1]);
    if (y && typeof y === "object") front = y;
  } catch {
  }
  return { front, body: text.slice(m[0].length) };
}
function recordFiles(text) {
  const { front, body } = splitRecord(text);
  if (Array.isArray(front.files)) return front.files.filter((f2) => typeof f2 === "string");
  return pathsIn(sectionText(body, "What was built") ?? "");
}
function featuresForPath(path, records) {
  const p = path.replace(/^\.\//, "");
  return records.filter((r) => recordFiles(r.text).includes(p)).map((r) => ({ bet: r.bet, record: r.file }));
}
function contextNote(path, matches) {
  const parts = matches.map(({ bet, record }) => {
    const state = bet.decision ? `decided: ${bet.decision.value}` : bet.status;
    const lines = [
      `${path} is part of the feature "${bet.title}" (bet ${bet.id}, ${state}).`,
      `What it's for: ${bet.hypothesis.trim()}`,
      ...bet.reasoning ? [`Why, in ${bet.owner}'s words: ${bet.reasoning.why}`] : [],
      `It's judged on ${bet.primary_metric.name} (win at ${bet.primary_metric.threshold}). ${bet.kill_rule}`,
      `Must not get worse: ${bet.guardrail.name}.`,
      ...bet.decision ? [`Decision: ${bet.decision.value}, "${bet.decision.why}"`] : [],
      ...bet.decision?.value === "kill" ? ["It was killed, so removing it is expected. Don't build on it without asking the user."] : [],
      `Full record: ${record}`
    ];
    return lines.join("\n");
  });
  return [
    ...parts,
    "Keep the change consistent with this intent. If it changes what the feature is for, what it's measured on, or works against the guardrail, say so to the user before going ahead."
  ].join("\n\n");
}
var STOP = new Set("a an and are as at be but by can do does for from get has have how if in into is it its just let make more most not of on or our out over so than that the their them then there these they this to up us use was we were when which while who why will with would you your feature users user people".split(" "));
function words(text) {
  const out = /* @__PURE__ */ new Set();
  for (const raw of text.toLowerCase().split(/[^a-z0-9]+/)) {
    if (raw.length < 3 || STOP.has(raw) || /^\d+$/.test(raw)) continue;
    out.add(raw.length > 4 && raw.endsWith("s") && !raw.endsWith("ss") ? raw.slice(0, -1) : raw);
  }
  return out;
}
var betText = (b) => [b.title, b.description ?? "", b.hypothesis, b.reasoning?.why ?? "", b.primary_metric.name, b.decision?.why ?? ""].join(" ");
function similarBets(query, bets, { limit = 5, min = 1.5 } = {}) {
  const q = words(query);
  const docs = bets.map((b) => ({ bet: b, w: words(betText(b)) }));
  const n = docs.length;
  const df = /* @__PURE__ */ new Map();
  for (const d of docs) for (const w of d.w) df.set(w, (df.get(w) ?? 0) + 1);
  return docs.map((d) => {
    const shared = [...q].filter((w) => d.w.has(w));
    const score = shared.reduce((s, w) => s + Math.log(1 + n / df.get(w)), 0);
    return { bet: d.bet, score: Math.round(score * 100) / 100, shared };
  }).filter((r) => r.score >= min).sort((a, b) => b.score - a.score || a.bet.id.localeCompare(b.bet.id)).slice(0, limit);
}

// src/store/store.ts
var import_yaml2 = __toESM(require_dist(), 1);
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { homedir } from "node:os";
import { execFileSync } from "node:child_process";

// src/effort/receipts.ts
var RECEIPTS_DIR = "effort";
var RECEIPT_VERSION = 3;
var SINCE_ALWAYS = "1970-01-01T00:00:00.000Z";
function receiptFileName(session) {
  const safe = session.replace(/[^A-Za-z0-9_-]/g, "");
  if (!safe) throw new Error(`unusable session id "${session}"`);
  return `${safe}.json`;
}
function cloudId(id) {
  if (!id) return null;
  return id.replace(/^cse_/, "session_");
}
var isObj2 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var num = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;
var time = (v) => typeof v === "string" && !Number.isNaN(Date.parse(v));
function effortProblems(e, at) {
  if (e === null) return [];
  if (!isObj2(e)) return [`${at} must be an object or null`];
  const p = [];
  for (const k of ["calls", "input_tokens", "output_tokens", "cache_write_tokens", "cache_read_tokens", "cost_usd", "active_minutes"]) {
    if (!num(e[k])) p.push(`${at}.${k} must be a number >= 0`);
  }
  for (const k of ["first", "last"]) if (typeof e[k] !== "string") p.push(`${at}.${k} must be a string`);
  for (const k of ["models", "unpriced_models"]) if (!Array.isArray(e[k])) p.push(`${at}.${k} must be a list`);
  return p;
}
function isNewerReceipt(v) {
  return isObj2(v) && typeof v.version === "number" && v.version > RECEIPT_VERSION;
}
function receiptProblems(v) {
  if (!isObj2(v)) return ["not a JSON object"];
  const p = [];
  if (v.version !== 1 && v.version !== 2 && v.version !== 3) return ["version must be 1, 2 or 3"];
  for (const k of ["session", "where", "updated_at"]) if (typeof v[k] !== "string" || !v[k]) p.push(`${k} must be a non-empty string`);
  for (const k of ["who", "branch"]) if (v[k] !== null && typeof v[k] !== "string") p.push(`${k} must be a string or null`);
  if (v.version === 1) {
    if (typeof v.bet !== "string" || !v.bet) p.push("bet must be a non-empty string");
    p.push(...effortProblems(v.effort, "effort"));
    return p;
  }
  if (!Array.isArray(v.claims) || v.version === 2 && !v.claims.length) p.push(v.version === 2 ? "claims must be a non-empty list" : "claims must be a list");
  else {
    let last = -Infinity;
    v.claims.forEach((c, i) => {
      if (!isObj2(c) || typeof c.bet !== "string" || !c.bet || !time(c.from)) {
        p.push(`claims[${i}] must have a bet and an ISO from time`);
        return;
      }
      if (Date.parse(c.from) < last) p.push(`claims[${i}] is earlier than the claim before it`);
      last = Date.parse(c.from);
    });
  }
  if (!isObj2(v.effort)) p.push("effort must be an object keyed by bet id");
  else for (const [k, e] of Object.entries(v.effort)) p.push(...effortProblems(e, `effort.${k}`));
  if (v.version === 2) return p;
  if (v.cloud_session !== null && typeof v.cloud_session !== "string") p.push("cloud_session must be a string or null");
  if (!Array.isArray(v.spans)) p.push("spans must be a list");
  else v.spans.forEach((sp, i) => {
    if (!isObj2(sp) || sp.branch !== null && typeof sp.branch !== "string" || !time(sp.from) || !time(sp.to) || !num(sp.calls) || !num(sp.cost_usd) || !Array.isArray(sp.unpriced_models)) {
      p.push(`spans[${i}] must have branch, from, to, calls, cost_usd and unpriced_models`);
    }
  });
  if (v.record !== null) {
    const r = v.record;
    if (!isObj2(r)) p.push("record must be an object or null");
    else {
      if (!time(r.read_at) || !time(r.from) || !time(r.to)) p.push("record.read_at, from and to must be ISO times");
      for (const k of ["title", "branch", "model"]) if (r[k] !== null && typeof r[k] !== "string") p.push(`record.${k} must be a string or null`);
      for (const k of ["cost_usd", "input_tokens", "output_tokens", "cache_write_tokens", "cache_read_tokens"]) if (!num(r[k])) p.push(`record.${k} must be a number >= 0`);
      if (r.repos !== void 0 && !(Array.isArray(r.repos) && r.repos.every((x) => typeof x === "string"))) p.push("record.repos must be a list of owner/name");
    }
  }
  return p;
}
function asReceipt(v) {
  if (v.version === 3) return v;
  if (v.version === 2) return { ...v, version: 3, cloud_session: null, spans: [], record: null };
  const { bet, effort, ...rest } = v;
  return { ...rest, version: 3, claims: [{ bet, from: SINCE_ALWAYS }], effort: { [bet]: effort }, cloud_session: null, spans: [], record: null };
}
function currentBet(r) {
  return r.claims.at(-1)?.bet ?? null;
}
function withClaims(receipts) {
  return new Map([...receipts].filter(([, r]) => r.claims.length > 0));
}
function claims(r, betId) {
  return r.claims.some((c) => c.bet === betId);
}
function segments(r, betId) {
  const out = [];
  r.claims.forEach((c, i) => {
    if (c.bet !== betId) return;
    const next = r.claims[i + 1];
    out.push([Date.parse(c.from), next ? Date.parse(next.from) : Infinity]);
  });
  return out;
}
function inSegments(segs, ts) {
  return segs.some(([a, b]) => ts >= a && ts < b);
}
function applyReceipts(betId, sessions, receipts) {
  const out = {};
  for (const [id, s] of Object.entries(sessions)) {
    const r = receipts.get(id);
    if (r && !claims(r, betId)) continue;
    out[id] = r ? tag(s, r) : s;
  }
  for (const r of receipts.values()) {
    const e = r.effort[betId];
    if (!claims(r, betId) || !e) continue;
    const prev = out[r.session];
    if (!prev || e.calls >= prev.calls) out[r.session] = tag(e, r);
  }
  return out;
}
function tag(s, r) {
  return { ...s, who: r.who, where: r.where };
}
function withoutReceipted(betId, sessions, receipts) {
  const out = {};
  for (const [id, s] of Object.entries(sessions)) {
    const r = receipts.get(id);
    const e = r?.effort[betId];
    if (r && (!claims(r, betId) || e && s.calls <= e.calls)) continue;
    out[id] = s;
  }
  return out;
}
function effortBy(sessions, key) {
  const seen = /* @__PURE__ */ new Set();
  const groups = /* @__PURE__ */ new Map();
  for (const [k0, s] of sessions) {
    if (seen.has(k0)) continue;
    seen.add(k0);
    const k = s[key] === void 0 ? null : s[key] ?? "unknown";
    const g = groups.get(k) ?? { ids: /* @__PURE__ */ new Set(), cost_usd: 0, active_minutes: 0 };
    g.ids.add(k0.slice(k0.lastIndexOf("/") + 1));
    g.cost_usd += s.cost_usd;
    g.active_minutes += s.active_minutes;
    groups.set(k, g);
  }
  return [...groups.entries()].map(([name, g]) => ({ name, sessions: g.ids.size, cost_usd: Math.round(g.cost_usd * 100) / 100, active_minutes: Math.round(g.active_minutes * 10) / 10 })).sort((a, b) => b.cost_usd - a.cost_usd || String(a.name).localeCompare(String(b.name)));
}

// src/store/store.ts
var UserError = class extends Error {
};
function findRepoRoot(start = process.cwd()) {
  let dir = resolve(start);
  for (; ; ) {
    if (existsSync(join(dir, ".bets")) || existsSync(join(dir, ".git"))) return dir;
    const up = dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}
function currentBranch(cwd) {
  const git = (args) => execFileSync("git", args, { cwd, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  try {
    return git(["symbolic-ref", "--short", "-q", "HEAD"]) || null;
  } catch {
    try {
      return git(["rev-parse", "--abbrev-ref", "HEAD"]) || null;
    } catch {
      return null;
    }
  }
}
function readYaml(path) {
  try {
    return import_yaml2.default.parse(readFileSync(path, "utf8"));
  } catch (e) {
    throw new ValidationError(path, [`could not parse YAML: ${e.message.split("\n")[0]}`]);
  }
}
var Store = class _Store {
  constructor(root) {
    this.root = root;
    this.dir = join(root, ".bets");
  }
  dir;
  static open(cwd = process.cwd()) {
    const root = findRepoRoot(cwd);
    if (!root || !existsSync(join(root, ".bets"))) {
      throw new UserError("No .bets/ folder found here or above. Run `aikyu-bets init` in your product repo first.");
    }
    return new _Store(root);
  }
  get initialized() {
    return existsSync(this.dir);
  }
  config() {
    const p = join(this.dir, "config.yaml");
    return validateConfig(existsSync(p) ? readYaml(p) ?? {} : {}, p);
  }
  policy() {
    const p = join(this.dir, "policy.yaml");
    return validatePolicy(existsSync(p) ? readYaml(p) ?? {} : {}, p);
  }
  betPath(id) {
    return join(this.dir, "bets", `${id}.yaml`);
  }
  hasBet(id) {
    return existsSync(this.betPath(id));
  }
  /** A bet with its sessions' cost files (.bets/effort/) applied. */
  bet(id) {
    const p = this.betPath(id);
    if (!existsSync(p)) throw new UserError(`No bet called "${id}". Run \`aikyu-bets list\` to see bet ids.`);
    return this.withReceipts(validateBet(readYaml(p), p), withClaims(this.receipts()));
  }
  bets() {
    const d = join(this.dir, "bets");
    if (!existsSync(d)) return [];
    const receipts = withClaims(this.receipts());
    return readdirSync(d).filter((f2) => f2.endsWith(".yaml")).sort().map((f2) => this.withReceipts(validateBet(readYaml(join(d, f2)), join(d, f2)), receipts));
  }
  withReceipts(bet, receipts) {
    if (receipts.size) bet.effort.sessions = applyReceipts(bet.id, bet.effort.sessions, receipts);
    return bet;
  }
  /** Sessions held in a cost file stay out of the YAML, so people don't edit the same lines. */
  saveBet(bet) {
    mkdirSync(join(this.dir, "bets"), { recursive: true });
    const receipts = withClaims(this.receipts());
    const out = receipts.size ? { ...bet, effort: { ...bet.effort, sessions: withoutReceipted(bet.id, bet.effort.sessions, receipts) } } : bet;
    writeFileSync(this.betPath(bet.id), import_yaml2.default.stringify(out, { lineWidth: 100 }));
  }
  receiptsDir() {
    return join(this.dir, RECEIPTS_DIR);
  }
  /** Cost files written by a newer aikyu-bets, skipped by the last receipts() call. */
  newerReceipts = [];
  /**
   * Every session cost file, by session id, as version 3. A malformed file is an error, like a
   * malformed bet. A file from a newer version is skipped (and listed in newerReceipts), so one
   * teammate's upgrade doesn't stop everyone else.
   */
  receipts() {
    const d = this.receiptsDir();
    const out = /* @__PURE__ */ new Map();
    this.newerReceipts = [];
    if (!existsSync(d)) return out;
    for (const f2 of readdirSync(d).filter((x) => x.endsWith(".json")).sort()) {
      const p = join(d, f2);
      let v;
      try {
        v = JSON.parse(readFileSync(p, "utf8"));
      } catch (e) {
        throw new ValidationError(p, [`could not parse JSON: ${e.message.split("\n")[0]}`]);
      }
      if (isNewerReceipt(v)) {
        this.newerReceipts.push(p);
        continue;
      }
      const problems = receiptProblems(v);
      if (problems.length) throw new ValidationError(p, problems);
      const r = asReceipt(v);
      out.set(r.session, r);
    }
    return out;
  }
  /** Writes the cost file. Returns its path, and whether its content changed (ignoring updated_at). */
  saveReceipt(r) {
    const p = join(this.receiptsDir(), receiptFileName(r.session));
    let changed = true;
    if (existsSync(p)) {
      try {
        const prev = JSON.parse(readFileSync(p, "utf8"));
        changed = JSON.stringify({ ...prev, updated_at: null }) !== JSON.stringify({ ...r, updated_at: null });
      } catch {
      }
    }
    if (changed) {
      mkdirSync(this.receiptsDir(), { recursive: true });
      writeFileSync(p, JSON.stringify(r, null, 2) + "\n");
    }
    return { path: p, changed };
  }
  writeReview(name, content) {
    mkdirSync(join(this.dir, "reviews"), { recursive: true });
    const p = join(this.dir, "reviews", name);
    writeFileSync(p, content);
    return p;
  }
  event(type, betId, actor2, data = {}) {
    mkdirSync(this.dir, { recursive: true });
    const line = JSON.stringify({ at: (/* @__PURE__ */ new Date()).toISOString(), type, bet: betId, actor: actor2, ...data });
    appendFileSync(join(this.dir, "events.jsonl"), line + "\n");
  }
  /** The paths a transcript's cwd may be under for this repo to count. */
  repoPaths() {
    const paths = /* @__PURE__ */ new Set([this.root]);
    try {
      paths.add(realpathSync(this.root));
    } catch {
    }
    for (const p of this.config().repo_paths) paths.add(resolve(this.root, p));
    return [...paths];
  }
};
function aikyuHome() {
  return process.env.AIKYU_HOME ?? join(homedir(), ".aikyu");
}
function transcriptsDir(config) {
  if (process.env.AIKYU_BETS_TRANSCRIPTS) return process.env.AIKYU_BETS_TRANSCRIPTS;
  if (config?.transcripts_dir) return config.transcripts_dir.replace(/^~(?=\/|$)/, homedir());
  const base = process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude");
  return join(base, "projects");
}
function loadPricing(store, packageDir) {
  const candidates = [];
  if (store) {
    const cfg = store.config();
    if (cfg.pricing) candidates.push(resolve(store.root, cfg.pricing.replace(/^~(?=\/|$)/, homedir())));
    candidates.push(join(store.dir, "pricing.yaml"));
  }
  candidates.push(join(aikyuHome(), "bets-pricing.yaml"));
  for (const p of candidates) {
    if (existsSync(p)) return { pricing: validatePricing(readYaml(p), p), path: p, bundled: false };
  }
  const bundled = join(packageDir, "templates", "pricing.example.yaml");
  return { pricing: validatePricing(readYaml(bundled), bundled), path: bundled, bundled: true };
}

// src/effort/claude-code.ts
import { createReadStream, existsSync as existsSync2, mkdirSync as mkdirSync2, readdirSync as readdirSync2, readFileSync as readFileSync2, statSync, writeFileSync as writeFileSync2 } from "node:fs";
import { createHash } from "node:crypto";
import { basename, dirname as dirname2, join as join2 } from "node:path";
import { createInterface } from "node:readline";
function listTranscripts(dir) {
  const out = [];
  if (!existsSync2(dir)) return out;
  const walk = (d, depth) => {
    if (depth > 6) return;
    let entries;
    try {
      entries = readdirSync2(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const p = join2(d, e.name);
      if (e.isDirectory()) walk(p, depth + 1);
      else if (e.isFile() && e.name.endsWith(".jsonl")) out.push(p);
    }
  };
  walk(dir, 0);
  return out.sort();
}
var num2 = (v) => typeof v === "number" && Number.isFinite(v) ? v : 0;
function parseLine(line) {
  if (!line.includes('"assistant"')) return null;
  let e;
  try {
    e = JSON.parse(line);
  } catch {
    return null;
  }
  if (!e || e.type !== "assistant" || !e.message || !e.message.usage) return null;
  const ts = Date.parse(e.timestamp);
  if (!Number.isFinite(ts)) return null;
  const u = e.message.usage;
  const model = typeof e.message.model === "string" ? e.message.model : "unknown";
  if (model === "<synthetic>") return null;
  const cw = num2(u.cache_creation_input_tokens);
  const cc = u.cache_creation ?? {};
  const has1h = typeof cc.ephemeral_1h_input_tokens === "number" || typeof cc.ephemeral_5m_input_tokens === "number";
  const cw1h = has1h ? num2(cc.ephemeral_1h_input_tokens) : 0;
  const cw5m = has1h ? num2(cc.ephemeral_5m_input_tokens) : cw;
  const key = e.message.id ?? e.requestId ?? e.uuid;
  if (!key || !e.sessionId) return null;
  return {
    key: String(key),
    session: String(e.sessionId),
    ts,
    cwd: typeof e.cwd === "string" ? e.cwd : "",
    branch: typeof e.gitBranch === "string" && e.gitBranch ? e.gitBranch : null,
    sidechain: e.isSidechain === true,
    model,
    speed: typeof u.speed === "string" ? u.speed : null,
    input: num2(u.input_tokens),
    output: num2(u.output_tokens),
    cache_write_5m: cw5m,
    cache_write_1h: cw1h,
    cache_read: num2(u.cache_read_input_tokens)
  };
}
function dedupe(calls) {
  const byKey = /* @__PURE__ */ new Map();
  for (const c of calls) {
    const prev = byKey.get(c.key);
    if (!prev) byKey.set(c.key, c);
    else if (c.output > prev.output) byKey.set(c.key, { ...c, ts: Math.min(c.ts, prev.ts) });
    else if (c.ts < prev.ts) byKey.set(c.key, { ...prev, ts: c.ts });
  }
  return [...byKey.values()].sort((a, b) => a.ts - b.ts);
}
async function readTranscript(path) {
  const calls = [];
  const rl = createInterface({ input: createReadStream(path, { encoding: "utf8" }), crlfDelay: Infinity });
  for await (const line of rl) {
    const c = parseLine(line);
    if (c) calls.push(c);
  }
  return dedupe(calls);
}
var ClaudeCodeSource = class {
  constructor(dir, cacheDir) {
    this.dir = dir;
    this.cacheDir = cacheDir;
  }
  name = "claude-code";
  files = 0;
  async calls() {
    const all = [];
    const files = listTranscripts(this.dir);
    this.files = files.length;
    if (this.cacheDir) mkdirSync2(this.cacheDir, { recursive: true });
    for (const f2 of files) all.push(...await this.cached(f2));
    return dedupe(all);
  }
  async cached(path) {
    let st;
    try {
      st = statSync(path);
    } catch {
      return [];
    }
    const cachePath = this.cacheDir ? join2(this.cacheDir, createHash("sha1").update(path).digest("hex") + ".json") : null;
    if (cachePath && existsSync2(cachePath)) {
      try {
        const c = JSON.parse(readFileSync2(cachePath, "utf8"));
        if (c.v === 1 && c.size === st.size && c.mtimeMs === st.mtimeMs) return c.calls;
      } catch {
      }
    }
    const calls = await readTranscript(path);
    if (cachePath) {
      try {
        writeFileSync2(cachePath, JSON.stringify({ v: 1, size: st.size, mtimeMs: st.mtimeMs, calls }));
      } catch {
      }
    }
    return calls;
  }
};
async function sessionCalls(dir, session, transcriptPath) {
  let main2 = transcriptPath && existsSync2(transcriptPath) ? transcriptPath : null;
  if (!main2) main2 = listTranscripts(dir).find((f2) => basename(f2) === `${session}.jsonl`) ?? null;
  if (!main2) return { calls: [], found: false };
  const files = [main2, ...listTranscripts(join2(dirname2(main2), session))];
  const all = [];
  for (const f2 of files) all.push(...await readTranscript(f2));
  return { calls: dedupe(all).filter((c) => c.session === session), found: true };
}

// src/effort/rollup.ts
import { sep } from "node:path";
var NEVER_AUTO_BRANCHES = /* @__PURE__ */ new Set(["main", "master", "trunk", "develop", "HEAD"]);
function priceFor(pricing, model, speed) {
  let entry = pricing.models[model];
  if (!entry) {
    const pats = Object.keys(pricing.models).filter((k) => k.endsWith("*") && model.startsWith(k.slice(0, -1)));
    pats.sort((a, b) => b.length - a.length);
    if (pats[0]) entry = pricing.models[pats[0]];
  }
  if (!entry) return null;
  if (speed === "fast") {
    if (!entry.fast) return null;
    return { ...entry, ...entry.fast };
  }
  return entry;
}
function callCost(pricing, c) {
  if (c.usd !== void 0) return c.usd;
  const p = priceFor(pricing, c.model, c.speed);
  if (!p) return null;
  return (c.input * p.input + c.output * p.output + c.cache_write_5m * p.cache_write_5m + c.cache_write_1h * p.cache_write_1h + c.cache_read * p.cache_read) / 1e6;
}
function isUnder(path, roots) {
  if (!path) return false;
  return roots.some((r) => path === r || path.startsWith(r.endsWith(sep) ? r : r + sep));
}
function attribute(calls, bet, repoPaths, now = Date.now()) {
  const from = Date.parse(bet.effort_from);
  const to = bet.decided_at ? Date.parse(bet.decided_at) : now;
  const branches = new Set(bet.links.branches.filter((b) => !NEVER_AUTO_BRANCHES.has(b)));
  const sessions = new Set(bet.links.sessions);
  return calls.filter((c) => {
    if (sessions.has(c.session)) return true;
    return c.branch !== null && branches.has(c.branch) && isUnder(c.cwd, repoPaths) && c.ts >= from && c.ts <= to;
  });
}
function activeMinutes(calls, idleGapMinutes) {
  const gap = idleGapMinutes * 6e4;
  const bySession = /* @__PURE__ */ new Map();
  for (const c of calls) {
    const list = bySession.get(c.session) ?? [];
    list.push(c.ts);
    bySession.set(c.session, list);
  }
  let ms = 0;
  for (const ts of bySession.values()) {
    ts.sort((a, b) => a - b);
    for (let i = 1; i < ts.length; i++) {
      const d = ts[i] - ts[i - 1];
      if (d <= gap) ms += d;
    }
  }
  return ms / 6e4;
}
var round = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
function sessionEfforts(calls, pricing, idleGapMinutes) {
  const groups = /* @__PURE__ */ new Map();
  for (const c of calls) {
    const g = groups.get(c.session) ?? [];
    g.push(c);
    groups.set(c.session, g);
  }
  const out = {};
  for (const [session, cs] of [...groups.entries()].sort()) {
    let cost = 0;
    const unpriced = /* @__PURE__ */ new Set();
    for (const c of cs) {
      const k = callCost(pricing, c);
      if (k === null) unpriced.add(c.speed === "fast" ? `${c.model} (fast)` : c.model);
      else cost += k;
    }
    const ts = cs.map((c) => c.ts);
    out[session] = {
      calls: cs.reduce((s, c) => s + (c.n ?? 1), 0),
      input_tokens: cs.reduce((s, c) => s + c.input, 0),
      output_tokens: cs.reduce((s, c) => s + c.output, 0),
      cache_write_tokens: cs.reduce((s, c) => s + c.cache_write_5m + c.cache_write_1h, 0),
      cache_read_tokens: cs.reduce((s, c) => s + c.cache_read, 0),
      cost_usd: round(cost, 6),
      active_minutes: round(activeMinutes(cs, idleGapMinutes), 2),
      first: new Date(Math.min(...ts)).toISOString(),
      last: new Date(Math.max(...ts)).toISOString(),
      models: [...new Set(cs.map((c) => c.model))].sort(),
      unpriced_models: [...unpriced].sort()
    };
  }
  return out;
}
function mergeSnapshot(stored, fresh) {
  const sessions = { ...stored };
  let changed = false;
  for (const [id, s] of Object.entries(fresh)) {
    const prev = sessions[id];
    if (prev && s.calls < prev.calls) continue;
    const next = prev && prev.who !== void 0 && s.who === void 0 ? { ...s, who: prev.who, where: prev.where } : s;
    if (!prev || JSON.stringify(prev) !== JSON.stringify(next)) changed = true;
    sessions[id] = next;
  }
  return { sessions, changed };
}
function totals(sessions) {
  const ss = Object.values(sessions);
  const t = {
    sessions: ss.length,
    calls: 0,
    input_tokens: 0,
    output_tokens: 0,
    cache_write_tokens: 0,
    cache_read_tokens: 0,
    total_tokens: 0,
    cost_usd: 0,
    unpriced_models: [],
    active_minutes: 0,
    first: null,
    last: null
  };
  const unpriced = /* @__PURE__ */ new Set();
  for (const s of ss) {
    t.calls += s.calls;
    t.input_tokens += s.input_tokens;
    t.output_tokens += s.output_tokens;
    t.cache_write_tokens += s.cache_write_tokens;
    t.cache_read_tokens += s.cache_read_tokens;
    t.cost_usd += s.cost_usd;
    t.active_minutes += s.active_minutes;
    s.unpriced_models.forEach((m) => unpriced.add(m));
    if (!t.first || s.first < t.first) t.first = s.first;
    if (!t.last || s.last > t.last) t.last = s.last;
  }
  t.total_tokens = t.input_tokens + t.output_tokens + t.cache_write_tokens + t.cache_read_tokens;
  t.cost_usd = round(t.cost_usd, 4);
  t.active_minutes = round(t.active_minutes, 1);
  t.unpriced_models = [...unpriced].sort();
  return t;
}
var EFFORT_CAVEAT = "Agent cost is the API-equivalent price of Claude Code sessions on linked branches only (on a subscription plan you pay a flat fee, not this). It excludes your own time (unless entered), code review, maintenance after launch, and other tools.";

// src/effort/spans.ts
var round2 = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
function newSpans(calls, cuts, pricing) {
  const sorted = [...calls].sort((a, b) => a.ts - b.ts);
  const cutList = [...cuts].sort((a, b) => a - b);
  const groups = /* @__PURE__ */ new Map();
  for (const c of sorted) {
    const seg = cutList.filter((t) => t < c.ts).length;
    const k = `${seg}\0${c.branch ?? ""}`;
    groups.set(k, [...groups.get(k) ?? [], c]);
  }
  return [...groups.values()].map((cs) => {
    let cost = 0;
    const unpriced = /* @__PURE__ */ new Set();
    for (const c of cs) {
      const k = callCost(pricing, c);
      if (k === null) unpriced.add(c.model);
      else cost += k;
    }
    return {
      branch: cs[0].branch,
      from: new Date(cs[0].ts).toISOString(),
      to: new Date(cs.at(-1).ts).toISOString(),
      calls: cs.length,
      cost_usd: round2(cost, 6),
      unpriced_models: [...unpriced].sort()
    };
  }).sort((a, b) => a.to.localeCompare(b.to));
}
function spannedUntil(spans) {
  return spans.reduce((m, s) => Math.max(m, Date.parse(s.to)), -Infinity);
}
function standIns(r, session, cwd, which) {
  const base = { session, cwd, sidechain: false, speed: null, input: 0, output: 0, cache_write_5m: 0, cache_write_1h: 0, cache_read: 0 };
  if (which === "record") {
    const rec = r.record;
    if (!rec) return [];
    return [{ ...base, key: `record:${r.session}`, ts: Date.parse(rec.to), branch: rec.branch, model: rec.model ?? "unknown", usd: rec.cost_usd, n: 1, lump: true }];
  }
  return r.spans.map((sp, i) => ({ ...base, key: `span:${r.session}:${i}`, ts: Date.parse(sp.to), branch: sp.branch, model: "recorded", usd: sp.cost_usd, n: sp.calls }));
}

// src/history/sessions.ts
var r22 = (x) => Math.round(x * 100) / 100;
var costOf = (calls, pricing) => calls.reduce((s, c) => s + (callCost(pricing, c) ?? 0), 0);
function sessionCosts(transcriptCalls, receipts, pricing, cwd, here) {
  const files = /* @__PURE__ */ new Map();
  const alias = /* @__PURE__ */ new Map();
  for (const r of receipts) {
    const key = r.cloud_session ?? r.session;
    alias.set(r.session, key);
    files.set(key, [...files.get(key) ?? [], r]);
  }
  const transcripts = /* @__PURE__ */ new Map();
  for (const c of transcriptCalls) {
    const key = alias.get(c.session) ?? c.session;
    transcripts.set(key, [...transcripts.get(key) ?? [], { ...c, session: key }]);
  }
  const out = [];
  for (const key of /* @__PURE__ */ new Set([...files.keys(), ...transcripts.keys()])) {
    const rs = files.get(key) ?? [];
    const withRecord = rs.filter((r) => r.record).sort((a, b) => b.record.cost_usd - a.record.cost_usd)[0];
    const options = [
      { source: "transcript", calls: transcripts.get(key) ?? [] },
      { source: "cost file", calls: rs.flatMap((r) => standIns(r, key, cwd, "spans")) },
      { source: "session record", calls: withRecord ? standIns(withRecord, key, cwd, "record") : [] }
    ];
    const priced = options.filter((o) => o.calls.length).map((o) => ({ ...o, cost: costOf(o.calls, pricing) }));
    if (!priced.length) continue;
    const best = priced.reduce((a, b) => b.cost > a.cost ? b : a);
    const ts = best.calls.map((c) => c.ts);
    const rec = withRecord?.record ?? null;
    const lump = best.source === "session record" && rec;
    out.push({
      key,
      title: rec?.title ?? null,
      who: rs.find((r) => r.who)?.who ?? (rs.length ? null : here.who),
      where: rs[0]?.where ?? here.where,
      branches: [...new Set(best.calls.map((c) => c.branch).filter((b) => !!b))],
      first: lump ? rec.from : new Date(Math.min(...ts)).toISOString(),
      last: lump ? rec.to : new Date(Math.max(...ts)).toISOString(),
      cost_usd: r22(best.cost),
      source: best.source,
      repos: lump ? rec.repos ?? [] : [],
      also: priced.filter((o) => o !== best).map((o) => ({ source: o.source, cost_usd: r22(o.cost) })),
      calls: best.calls
    });
  }
  return out.sort((a, b) => (b.last ?? "").localeCompare(a.last ?? ""));
}

// src/effort/budget.ts
var PUBLISHED_RATE = {
  usd_per_active_day: 13,
  p90_usd_per_active_day: 30,
  source: "Claude Code docs (code.claude.com/docs/en/costs), checked 2026-12-09: average across enterprise deployments; model and plan not stated"
};
function rateOf(calls, pricing, idleGapMinutes) {
  if (!calls.length) return null;
  let cost = 0;
  const unpriced = /* @__PURE__ */ new Set();
  for (const c of calls) {
    const k = callCost(pricing, c);
    if (k === null) unpriced.add(c.model);
    else cost += k;
  }
  const days2 = new Set(calls.map((c) => new Date(c.ts).toISOString().slice(0, 10))).size;
  const minutes = activeMinutes(calls, idleGapMinutes);
  return {
    active_days: days2,
    cost_usd: Math.round(cost * 100) / 100,
    usd_per_active_day: Math.round(cost / days2 * 100) / 100,
    usd_per_active_hour: minutes > 0 ? Math.round(cost / (minutes / 60) * 100) / 100 : null,
    unpriced_models: [...unpriced].sort()
  };
}
var round22 = (x) => Math.round(x * 100) / 100;
function quantile(sorted, q) {
  const i = (sorted.length - 1) * q;
  const lo = Math.floor(i), hi = Math.ceil(i);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
}
function spread(costs) {
  const s = costs.filter((c) => Number.isFinite(c) && c > 0).sort((a, b) => a - b);
  if (!s.length) return null;
  return {
    n: s.length,
    median_usd: round22(quantile(s, 0.5)),
    p25_usd: round22(quantile(s, 0.25)),
    p75_usd: round22(quantile(s, 0.75)),
    low_usd: round22(s[0]),
    high_usd: round22(s.at(-1))
  };
}
function spreadLine(s) {
  return s.n === 1 ? `$${s.median_usd.toFixed(2)}` : `median $${s.median_usd.toFixed(2)}, middle half $${s.p25_usd.toFixed(2)} to $${s.p75_usd.toFixed(2)}, range $${s.low_usd.toFixed(2)} to $${s.high_usd.toFixed(2)}`;
}
function budgetUsed(spentUsd, budgetUsd) {
  return Math.round(spentUsd / budgetUsd * 100) / 100;
}
var BUDGET_TRIPWIRE = 2;
function budgetLine(spentUsd, budgetUsd) {
  const used = budgetUsd > 0 ? spentUsd / budgetUsd : 0;
  const base = `Agent budget: $${budgetUsd.toFixed(2)} \xB7 spent $${spentUsd.toFixed(2)} (${Math.round(used * 100)}%)`;
  if (used >= BUDGET_TRIPWIRE) return `${base}. Past ${BUDGET_TRIPWIRE}\xD7 its budget: stop and decide whether it's still worth building.`;
  if (used > 1) return `${base}. Over budget.`;
  return base;
}
function budgetRecord(rows) {
  const ratios = rows.map((r) => ({ id: r.id, ratio: r.spent_usd / r.budget_usd })).sort((a, b) => a.ratio - b.ratio);
  const over = ratios.filter((r) => r.ratio > 1);
  return {
    bets: rows.length,
    within: ratios.length - over.length,
    median_ratio: ratios.length ? round22(quantile(ratios.map((r) => r.ratio), 0.5)) : null,
    worst: over.length ? { id: over.at(-1).id, ratio: round22(over.at(-1).ratio) } : null
  };
}

// src/review/evaluate.ts
function addDays(date2, days2) {
  const d = /* @__PURE__ */ new Date(date2 + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days2);
  return d.toISOString().slice(0, 10);
}
function today() {
  return (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
}
function latestEvidence(bet, metric2) {
  const list = bet.evidence.filter((e) => e.metric === metric2 && e.note === void 0);
  return list.length ? list[list.length - 1] : null;
}
var meets = (v, t, dir) => dir === "increase" ? v >= t : v <= t;
function evaluate(bet, policy, on = today()) {
  const pm = bet.primary_metric;
  const g = bet.guardrail;
  const pe = latestEvidence(bet, pm.name);
  const ge = latestEvidence(bet, g.name);
  const windowEnds = bet.live_at ? addDays(bet.live_at, bet.window_days) : null;
  const reasons = [];
  const caveats = [];
  for (const e of [pe, ge]) for (const c of e?.caveats ?? []) if (!caveats.includes(c)) caveats.push(c);
  const isDemand = bet.stage === "demand";
  const dl = isDemand ? demandLift(bet) : null;
  let interval2 = null;
  if (dl) {
    if (dl.high !== null) interval2 = [dl.low, dl.high];
    caveats.push(`The lift is ${dl.lift}\xD7 (95% interval ${dl.low}\xD7 to ${dl.high === null ? "unbounded" : `${dl.high}\xD7`}; one-sided p = ${dl.p_value}) from ${dl.signups} signups on $${dl.spend_usd} of ads.`);
  } else if (pm.kind === "rate" && pe?.value != null && pe.n != null && pe.n > 0 && pe.value >= 0 && pe.value <= 1) {
    interval2 = wilson(pe.value, pe.n);
    if (pm.threshold >= interval2[0] && pm.threshold <= interval2[1]) {
      caveats.push(`The threshold ${pm.threshold} is inside the 95% interval for this reading (${interval2[0].toFixed(3)} to ${interval2[1].toFixed(3)}), so a result this close could be noise.`);
    }
  }
  let relChange = null;
  if (ge?.value != null && ge.baseline != null && ge.baseline !== 0) relChange = (ge.value - ge.baseline) / Math.abs(ge.baseline);
  const inputs = {
    evaluated_on: on,
    min_sample: policy.min_sample,
    window_ends: windowEnds,
    primary: { name: pm.name, direction: pm.direction, threshold: pm.threshold, kill_threshold: pm.kill_threshold, value: pe?.value ?? null, baseline: pe?.baseline ?? null, n: pe?.n ?? null, method: pe?.method ?? null, interval_95: interval2 },
    guardrail: { name: g.name, direction: g.direction, limit: g.limit ?? null, tolerance: g.tolerance ?? null, value: ge?.value ?? null, baseline: ge?.baseline ?? null, n: ge?.n ?? null, method: ge?.method ?? null, relative_change: relChange }
  };
  const killMet = pe?.value != null && (pm.direction === "increase" ? pe.value < pm.kill_threshold : pe.value > pm.kill_threshold);
  const done = (outcome) => ({ outcome, reasons, caveats, kill_rule_met: outcome !== "inconclusive" && killMet, inputs });
  if (!bet.live_at) reasons.push("The bet has not gone live (run `aikyu-bets live`).");
  else if (windowEnds && on < windowEnds) reasons.push(`The measurement window has not ended (ends ${windowEnds}).`);
  if (!pe || pe.value == null) reasons.push(`No reading for the primary metric ${pm.name}.`);
  else if (isDemand) {
    const spent = adSpend(bet), budget = bet.demand.budget_usd;
    if (spent < budget * DEMAND_SPENT_SHARE) reasons.push(`Only $${spent} of the $${budget} ad budget is spent. The test ends when the budget is spent, as set before it started.`);
    if (!dl) reasons.push("The control has no signups yet, so there's nothing to compare against. Check tracking on the control's links.");
  } else if (pe.n == null || pe.n < policy.min_sample) reasons.push(`Primary metric sample n=${pe.n ?? "unknown"} is below the minimum of ${policy.min_sample}.`);
  if (!ge || ge.value == null) reasons.push(`No reading for the guardrail ${g.name}.`);
  else {
    if (!isDemand && (ge.n == null || ge.n < policy.min_sample)) reasons.push(`Guardrail sample n=${ge.n ?? "unknown"} is below the minimum of ${policy.min_sample}.`);
    if (g.tolerance != null && relChange === null) reasons.push(`The guardrail has a tolerance but no usable baseline to compare against.`);
  }
  if (reasons.length) return done("inconclusive");
  const gv = ge.value;
  if (g.limit != null && !meets(gv, g.limit, g.direction)) {
    reasons.push(`Guardrail ${g.name} is ${gv}, past its limit of ${g.limit} (good direction: ${g.direction}).`);
  }
  if (g.tolerance != null && relChange !== null) {
    const wrongWay = g.direction === "increase" ? -relChange : relChange;
    if (wrongWay > g.tolerance) reasons.push(`Guardrail ${g.name} moved ${(Math.abs(relChange) * 100).toFixed(1)}% the wrong way from its baseline ${ge.baseline}, more than the ${(g.tolerance * 100).toFixed(1)}% tolerance.`);
  }
  if (reasons.length) return done("guardrail_breach");
  const pv = pe.value;
  if (isDemand) {
    const r = bet.demand.readings.at(-1);
    if (isDemandHit(r.feature.signups, r.control.signups, r.feature.spend_usd, r.control.spend_usd, pm.threshold)) {
      reasons.push(`The feature ads brought ${pv}\xD7 the control's signups per dollar, at least the ${pm.threshold}\xD7 bar, and the 95% interval starts above 1\xD7 (at ${dl.low}\xD7).`);
      return done("hit");
    }
    if (meets(pv, pm.threshold, pm.direction)) {
      reasons.push(`The feature ads reached ${pv}\xD7 the control's signups per dollar, but the 95% interval starts at ${dl.low}\xD7: at this spend it can't be told apart from the control.`);
      return done("inconclusive");
    }
  }
  if (meets(pv, pm.threshold, pm.direction)) {
    reasons.push(`${pm.name} is ${pv}, which meets the threshold of ${pm.threshold} (${pm.direction}).`);
    return done("hit");
  }
  reasons.push(`${pm.name} is ${pv}, which misses the threshold of ${pm.threshold} (${pm.direction}).`);
  return done("miss");
}
function recommend(bet, ev, policy) {
  const r = [];
  switch (ev.outcome) {
    case "inconclusive": {
      if (!bet.live_at || ev.inputs.window_ends && ev.inputs.evaluated_on < ev.inputs.window_ends) {
        return { value: null, reasons: ["Not due yet: come back when the window has ended."] };
      }
      if (bet.extends < policy.max_extends_without_force) {
        r.push("The reading can't decide the bet yet. Give it more time once, with a new review date.");
        return { value: "extend", reasons: r };
      }
      r.push(`Still inconclusive after ${bet.extends} extension(s). At this traffic the metric may never be readable: decide on the qualitative evidence, or make a bigger change that would show up.`);
      return { value: "iterate", reasons: r };
    }
    case "guardrail_breach":
      r.push("A guardrail was breached, so the feature is doing harm it was not allowed to do.");
      if (ev.kill_rule_met) {
        r.push(`The kill rule is also met: ${bet.kill_rule}`);
        return { value: "kill", reasons: r };
      }
      r.push("The primary metric did not cross the kill line, so fixing the harm may be worth trying first.");
      return { value: "iterate", reasons: r };
    case "hit":
      r.push("The primary metric met the threshold without breaching the guardrail.");
      return { value: "keep", reasons: r };
    case "miss":
      if (ev.kill_rule_met) {
        r.push(`The kill rule is met: ${bet.kill_rule}`);
        return { value: "kill", reasons: r };
      }
      r.push("It missed the threshold but did not cross the kill line, so there is something to iterate on.");
      return { value: "iterate", reasons: r };
  }
}

// src/report/calibration.ts
function aiRevealed(bet) {
  return bet.reviews.some((r) => r.recommendation !== null) || bet.decision !== null;
}
function vsAi(resolved) {
  const paired = resolved.filter((r) => r.ai !== null);
  let you = 0, ai = 0, ties = 0;
  for (const r of paired) {
    const o = r.hit ? 1 : 0;
    const dy = Math.abs(r.prediction - o), da = Math.abs(r.ai.p - o);
    if (Math.abs(dy - da) < 1e-9) ties++;
    else if (dy < da) you++;
    else ai++;
  }
  const models = [...new Set(paired.map((r) => r.ai.model))].sort();
  return {
    paired: paired.length,
    your_brier: brier(paired.map((r) => ({ p: r.prediction, hit: r.hit }))),
    ai_brier: brier(paired.map((r) => ({ p: r.ai.p, hit: r.hit }))),
    you_closer: you,
    ai_closer: ai,
    ties,
    by_model: models.map((m) => {
      const rs = paired.filter((r) => r.ai.model === m);
      return { model: m, n: rs.length, brier: brier(rs.map((r) => ({ p: r.ai.p, hit: r.hit }))) };
    })
  };
}
var round3 = (x, d = 3) => Math.round(x * 10 ** d) / 10 ** d;
var mean = (xs) => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
var days = (a, b) => Math.round((Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / 864e5);
function median(xs) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function brier(pairs) {
  const m = mean(pairs.map(({ p, hit }) => (p - (hit ? 1 : 0)) ** 2));
  return m == null ? null : round3(m, 4);
}
function buildReport(all, opts) {
  const bets = all.filter((b) => (!opts.since || b.created_at.slice(0, 10) >= opts.since) && (!opts.owner || b.owner === opts.owner));
  const latest = (b) => b.reviews[b.reviews.length - 1];
  const resolved = bets.filter((b) => {
    const o = latest(b)?.outcome;
    return b.origin !== "retro" && b.prediction !== null && (o === "hit" || o === "miss" || o === "guardrail_breach");
  });
  const pairs = resolved.map((b) => ({ p: b.prediction, hit: latest(b).outcome === "hit" }));
  const retro = bets.filter((b) => b.origin === "retro");
  const est = (k) => round3(retro.reduce((s, b) => s + (b.retro?.estimate?.[k] ?? 0), 0), 2);
  const hits = pairs.filter((x) => x.hit).length;
  const hitRate = resolved.length ? hits / resolved.length : null;
  const ranges = [[0.05, 0.35, "5-34%"], [0.35, 0.65, "35-64%"], [0.65, 0.951, "65-95%"]];
  const buckets = ranges.map(([lo, hi, label]) => {
    const inB = pairs.filter((x) => x.p >= lo && x.p < hi);
    const mp = mean(inB.map((x) => x.p));
    return { range: label, n: inB.length, mean_prediction: mp == null ? null : round3(mp), hit_rate: inB.length ? round3(inB.filter((x) => x.hit).length / inB.length) : null };
  });
  const cost = (b) => totals(b.effort.sessions).cost_usd;
  const unpriced = /* @__PURE__ */ new Set();
  bets.forEach((b) => totals(b.effort.sessions).unpriced_models.forEach((m) => unpriced.add(m)));
  const decidedAs = (v) => bets.filter((b) => b.stage !== "demand" && b.decision?.value === v);
  const totalCost = bets.reduce((s, b) => s + cost(b), 0);
  const kept = decidedAs("keep").length;
  const decided = bets.filter((b) => b.decision && b.decided_at);
  const reviews = bets.flatMap((b) => b.reviews.filter((r) => r.due).map((r) => ({ at: r.at, due: r.due })));
  const onTime = reviews.filter((r) => r.at.slice(0, 10) <= addDays(r.due, 7)).length;
  const overdue2 = bets.filter((b) => !b.decision && b.status !== "draft" && opts.today > addDays(b.review_date, 7)).map((b) => b.id);
  const withRec = decided.filter((b) => b.decision.recommendation != null);
  const matched = withRec.filter((b) => b.decision.value === b.decision.recommendation).length;
  const split = (bs) => {
    const ps = bs.map((b) => ({ p: b.prediction, hit: latest(b).outcome === "hit" }));
    return { n: ps.length, hit_rate: ps.length ? round3(ps.filter((x) => x.hit).length / ps.length) : null, brier: brier(ps) };
  };
  const reasoned = resolved.filter((b) => b.reasoning);
  const checked = bets.filter((b) => b.decision?.reasoning_held && ["hit", "miss", "guardrail_breach"].includes(latest(b)?.outcome ?? ""));
  const cell = (hit, held) => checked.filter((b) => latest(b).outcome === "hit" === hit && b.decision.reasoning_held === held).length;
  const pastOpen = bets.filter((b) => b.stage !== "demand" && (b.status === "live" || b.status === "in_review" || b.status === "decided"));
  const demandBets = bets.filter((b) => b.stage === "demand");
  const isResolved = (b) => ["hit", "miss", "guardrail_breach"].includes(latest(b)?.outcome ?? "");
  const isHit = (b) => latest(b)?.outcome === "hit";
  const adTotal = demandBets.reduce((s, b) => s + adSpend(b), 0);
  const pairsDB = bets.flatMap((b) => {
    const d = b.links.follows ? all.find((x) => x.id === b.links.follows && x.stage === "demand") : void 0;
    return b.stage !== "demand" && d && isResolved(d) && isResolved(b) ? [{ d: isHit(d), b: isHit(b) }] : [];
  });
  const countDB = (d, b) => pairsDB.filter((x) => x.d === d && x.b === b).length;
  return {
    generated_on: opts.today,
    filters: { since: opts.since ?? null, owner: opts.owner ?? null },
    bets: bets.length,
    resolved: resolved.length,
    inconclusive: bets.filter((b) => latest(b)?.outcome === "inconclusive").length,
    early_signal: resolved.length < 10,
    hit_rate: hitRate == null ? null : round3(hitRate),
    brier: brier(pairs),
    brier_base_rate_reference: hitRate == null ? null : round3(hitRate * (1 - hitRate), 4),
    overconfidence: hitRate == null ? null : round3(mean(pairs.map((x) => x.p)) - hitRate),
    buckets,
    decided: { keep: kept, iterate: decidedAs("iterate").length, kill: decidedAs("kill").length },
    total_agent_cost_usd: round3(totalCost, 2),
    cost_per_kept_bet_usd: kept ? round3(totalCost / kept, 2) : null,
    spend_on_killed_usd: round3(decidedAs("kill").reduce((s, b) => s + cost(b), 0), 2),
    unpriced_models: [...unpriced].sort(),
    median_days_to_decision: median(decided.map((b) => days(b.review_date, b.decided_at))),
    review_discipline: { reviews: reviews.length, on_time: onTime, share: reviews.length ? round3(onTime / reviews.length) : null, overdue: overdue2 },
    decision_agreement: { decisions: withRec.length, matched, share: withRec.length ? round3(matched / withRec.length) : null },
    vs_ai: vsAi(resolved.map((b) => ({ prediction: b.prediction, ai: b.ai_prediction ?? null, hit: latest(b).outcome === "hit" }))),
    retro: { bets: retro.length, measured_cost_usd: round3(retro.reduce((s, b) => s + cost(b), 0), 2), estimated_cost_usd: est("cost_usd"), estimated_low_usd: est("low_usd"), estimated_high_usd: est("high_usd") },
    reasons: {
      with_reasoning: reasoned.length,
      without_reasoning: resolved.length - reasoned.length,
      by_evidence: { observed: split(reasoned.filter((b) => b.reasoning.evidence === "observed")), assumed: split(reasoned.filter((b) => b.reasoning.evidence === "assumed")) },
      by_sharpening: { sharpened: split(reasoned.filter((b) => b.reasoning.sharpened)), not_sharpened: split(reasoned.filter((b) => !b.reasoning.sharpened)) },
      reasoning_check: { checked: checked.length, hit_held: cell(true, "held"), hit_partly: cell(true, "partly"), hit_wrong: cell(true, "wrong"), miss_held: cell(false, "held"), miss_partly: cell(false, "partly"), miss_wrong: cell(false, "wrong") }
    },
    records: { needed: pastOpen.length, written: pastOpen.filter((b) => b.feature_record).length, missing: pastOpen.filter((b) => !b.feature_record).map((b) => b.id) },
    demand: {
      tests: demandBets.length,
      resolved: demandBets.filter(isResolved).length,
      hits: demandBets.filter(isHit).length,
      ad_spend_usd: round3(adTotal, 2),
      followed: { pairs: pairsDB.length, demand_hit_build_hit: countDB(true, true), demand_hit_build_miss: countDB(true, false), demand_miss_build_hit: countDB(false, true), demand_miss_build_miss: countDB(false, false) },
      all_in_cost_per_kept_usd: kept ? round3((totalCost + adTotal) / kept, 2) : null
    },
    agent_budgets: budgetRecord(decided.filter((b) => b.agent_budget_usd).map((b) => ({ id: b.id, spent_usd: cost(b), budget_usd: b.agent_budget_usd }))),
    effort_by: (() => {
      const sessions = bets.flatMap((b) => Object.entries(b.effort.sessions).map(([id, s]) => [s.who !== void 0 ? `${b.id}/${id}` : id, s]));
      if (!sessions.some(([, s]) => s.who !== void 0)) return null;
      return { who: effortBy(sessions, "who"), where: effortBy(sessions, "where") };
    })(),
    rows: bets.map((b) => {
      const t = totals(b.effort.sessions);
      const shown = b.ai_prediction && aiRevealed(b) ? { p: b.ai_prediction.p, model: b.ai_prediction.model } : null;
      return {
        id: b.id,
        title: b.title,
        status: b.status,
        origin: b.origin ?? "forward",
        stage: b.stage ?? "build",
        review_date: b.review_date,
        prediction: b.prediction,
        ai_prediction: shown,
        ai_sealed: !!b.ai_prediction && !shown,
        outcome: latest(b)?.outcome ?? null,
        decision: b.decision?.value ?? null,
        why: b.reasoning?.why ?? null,
        evidence: b.reasoning?.evidence ?? null,
        sharpened: !!b.reasoning?.sharpened,
        reasoning_held: b.decision?.reasoning_held ?? null,
        record: b.feature_record?.file ?? null,
        cost_usd: round3(t.cost_usd, 2),
        ad_usd: b.stage === "demand" ? adSpend(b) : null,
        estimated_usd: b.retro?.estimate?.cost_usd ?? null,
        unpriced_models: t.unpriced_models
      };
    })
  };
}

// src/report/render.ts
var usd3 = (v) => v == null ? "n/a" : `$${v.toFixed(2)}`;
var pct = (v) => v == null ? "n/a" : `${Math.round(v * 100)}%`;
var int = (v) => v.toLocaleString("en-US");
function table(headers, rows) {
  const all = [headers, ...rows.map((r) => r.map(String))];
  const w = headers.map((_, i) => Math.max(...all.map((r) => (r[i] ?? "").length)));
  const line = (r) => r.map((c, i) => c.padEnd(w[i])).join("  ").trimEnd();
  return [line(headers), line(w.map((n) => "-".repeat(n))), ...all.slice(1).map(line)].join("\n");
}
function mdTable(headers, rows) {
  return [`| ${headers.join(" | ")} |`, `|${headers.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
}
function effortLine(t) {
  const unpriced = t.unpriced_models.length ? ` + unpriced: ${t.unpriced_models.join(", ")}` : "";
  return `${usd3(t.cost_usd)}${unpriced} \xB7 ${int(t.total_tokens)} tokens \xB7 ${t.active_minutes} active min \xB7 ${t.sessions} session(s)`;
}
function renderReport(r) {
  const n = `(n=${r.resolved})`;
  const out = [];
  out.push(`# Track record`);
  out.push("");
  out.push(`Generated ${r.generated_on}${r.filters.owner ? ` \xB7 owner ${r.filters.owner}` : ""}${r.filters.since ? ` \xB7 since ${r.filters.since}` : ""} \xB7 ${r.bets} bet(s), ${r.resolved} resolved, ${r.inconclusive} inconclusive`);
  if (r.early_signal) out.push("", `> Fewer than 10 resolved bets: treat these as early signals, not a verdict.`);
  out.push("", "## How good are your calls?", "");
  out.push(mdTable(["Measure", "Value", "Based on"], [
    ["Hit rate", pct(r.hit_rate), n],
    ["Brier score (lower is better; 0.25 = always saying 50%)", r.brier ?? "n/a", n],
    ["Brier if you always predicted your own hit rate", r.brier_base_rate_reference ?? "n/a", n],
    ["Overconfidence (mean prediction - hit rate)", r.overconfidence == null ? "n/a" : `${r.overconfidence > 0 ? "+" : ""}${Math.round(r.overconfidence * 100)} pts`, n]
  ]));
  out.push("", "Calibration: when you said X, how often did it hit?", "");
  out.push(mdTable(["You said", "Bets", "Mean prediction", "Actually hit"], r.buckets.map((b) => [b.range, b.n, pct(b.mean_prediction), pct(b.hit_rate)])));
  const v = r.vs_ai;
  if (v.paired) {
    out.push("", "## You vs the AI", "");
    out.push(`On ${v.paired} resolved bet(s), an AI made its own forecast without seeing yours.`, "");
    out.push(mdTable(["Measure", "You", "AI", "Based on"], [
      ["Brier score (lower is better)", v.your_brier ?? "n/a", v.ai_brier ?? "n/a", `(n=${v.paired})`],
      ["Closer to what happened", v.you_closer, v.ai_closer, `${v.ties} tie(s)`]
    ]));
    if (v.by_model.length > 1) out.push("", mdTable(["AI model", "Bets", "Brier"], v.by_model.map((m) => [m.model, m.n, m.brier ?? "n/a"])));
    if (v.paired < 10) out.push("", "Fewer than 10 paired bets: too early to say who calls it better.");
  }
  const rs = r.reasons;
  if (rs.with_reasoning) {
    const row = (label, x) => [label, x.n, pct(x.hit_rate), x.brier ?? "n/a"];
    out.push("", "## What your reasons tell you", "");
    out.push(mdTable(["Your reason was", "Bets", "Hit rate", "Brier"], [row("Observed (you'd seen users do or ask for it)", rs.by_evidence.observed), row("Assumed", rs.by_evidence.assumed)]));
    if (rs.by_sharpening.sharpened.n) out.push("", mdTable(["Before building", "Bets", "Hit rate", "Brier"], [row("Sharpened (your answers, then AI pushback)", rs.by_sharpening.sharpened), row("Not sharpened", rs.by_sharpening.not_sharpened)]));
    const c = rs.reasoning_check;
    if (c.checked) {
      out.push("", "Did the reason hold? (your own account at decision)", "");
      out.push(mdTable(["", "Reason held", "Partly", "Reason wrong"], [["Hit", c.hit_held, c.hit_partly, c.hit_wrong], ["Missed", c.miss_held, c.miss_partly, c.miss_wrong]]));
      out.push("", "A hit with the wrong reason was luck. A miss with the right reason can still have been a good call.");
    }
    if (rs.with_reasoning < 10) out.push("", `Based on ${rs.with_reasoning} resolved bet(s) with a recorded reason: patterns this early can be noise.`);
  }
  const dm = r.demand;
  if (dm.tests) {
    const f2 = dm.followed;
    out.push("", "## Demand tests", "", `Before building, the feature's ads ran against your current pitch at the same budget. Does interest from ads predict that the built feature works?`, "");
    out.push(mdTable(["Measure", "Value", "Based on"], [
      ["Demand tests that hit (clearly beat the current pitch)", dm.resolved ? `${dm.hits} of ${dm.resolved}` : "n/a", `${dm.tests} test(s)`],
      ["Ad spend on demand tests", usd3(dm.ad_spend_usd), ""]
    ]));
    if (f2.pairs) {
      out.push("", "Did the demand test predict the built feature?", "");
      out.push(mdTable(["", "Built feature hit", "Built feature missed"], [["Demand test hit", f2.demand_hit_build_hit, f2.demand_hit_build_miss], ["Demand test missed", f2.demand_miss_build_hit, f2.demand_miss_build_miss]]));
      out.push("", `Based on ${f2.pairs} feature(s) built after a demand test. If hits don't predict hits, the ads are measuring the ad, not the feature.`);
    }
  }
  out.push("", "## What did it cost?", "");
  out.push(mdTable(["Measure", "Value", "Based on"], [
    ["Agent spend, all bets (API-equivalent)", usd3(r.total_agent_cost_usd), `${r.bets} bet(s)`],
    ["Cost per kept bet", usd3(r.cost_per_kept_bet_usd), `${r.decided.keep} kept`],
    ["Spend on killed bets", usd3(r.spend_on_killed_usd), `${r.decided.kill} killed`],
    ...r.demand.tests ? [["All-in cost per kept bet (agent + ads)", usd3(r.demand.all_in_cost_per_kept_usd), `${usd3(r.demand.ad_spend_usd)} of ads`]] : [],
    ...r.agent_budgets.bets ? [
      ["Decided bets that stayed within their agent budget", `${r.agent_budgets.within} of ${r.agent_budgets.bets}`, ""],
      ["Median spend as a multiple of budget", `${r.agent_budgets.median_ratio}\xD7`, r.agent_budgets.worst ? `furthest over: ${r.agent_budgets.worst.id}, ${r.agent_budgets.worst.ratio}\xD7` : "none went over"]
    ] : []
  ]));
  if (r.effort_by) {
    const rows = (gs) => gs.map((g) => [g.name ?? "not recorded", usd3(g.cost_usd), g.sessions, g.active_minutes]);
    out.push("", "Who built it, and where (from session cost files in .bets/effort/; older sessions show as not recorded):", "");
    out.push(mdTable(["Person", "Agent spend", "Sessions", "Active minutes"], rows(r.effort_by.who)));
    out.push("", mdTable(["Environment", "Agent spend", "Sessions", "Active minutes"], rows(r.effort_by.where)));
  }
  if (r.unpriced_models.length) out.push("", `Cost excludes models with no price entry: ${r.unpriced_models.join(", ")}.`);
  if (r.retro.bets) out.push("", `Includes ${r.retro.bets} retro bet(s), backfilled for features that had already shipped: ${usd3(r.retro.measured_cost_usd)} measured${r.retro.estimated_cost_usd ? `, plus an estimated ${usd3(r.retro.estimated_cost_usd)} (range ${usd3(r.retro.estimated_low_usd)} to ${usd3(r.retro.estimated_high_usd)}) for older work whose transcripts were gone, not included above` : ""}. Retro bets never count toward calibration.`);
  out.push("", "## Discipline", "");
  out.push(mdTable(["Measure", "Value", "Based on"], [
    ["Reviews done within 7 days of the review date", pct(r.review_discipline.share), `${r.review_discipline.reviews} review(s)`],
    ["Overdue now", r.review_discipline.overdue.length ? r.review_discipline.overdue.join(", ") : "none", ""],
    ["Median days from review date to decision", r.median_days_to_decision ?? "n/a", `${r.decided.keep + r.decided.iterate + r.decided.kill} decision(s)`],
    ["Decisions that matched the recommendation", pct(r.decision_agreement.share), `${r.decision_agreement.decisions} decision(s)`],
    ["Shipped bets with a feature record", r.records.needed ? `${r.records.written} of ${r.records.needed}` : "n/a", r.records.missing.length ? `missing: ${r.records.missing.join(", ")}` : ""]
  ]));
  out.push("", "High agreement is not automatically good: it can mean the rules were right, or that nobody pushed back.");
  out.push("", "Calibration is informative only. It does not change any AIKyu AI-Q score.");
  return out.join("\n") + "\n";
}

// src/report/html.ts
var esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var f = (x) => (Math.round(x * 100) / 100).toString();
var RESOLVED = /* @__PURE__ */ new Set(["hit", "miss", "guardrail_breach"]);
var OUTCOME_LABEL = { hit: "\u2713 hit", miss: "\u2715 miss", guardrail_breach: "\u2715 guardrail breach", inconclusive: "? inconclusive" };
function tile(label, value, note) {
  return `<div class="tile"><div class="tile-label">${esc(label)}</div><div class="tile-value">${esc(value)}</div><div class="tile-note">${esc(note)}</div></div>`;
}
function tableView(caption, headers, rows) {
  return `<details class="table-view"><summary>Show as a table</summary><table><caption>${esc(caption)}</caption><thead><tr>${headers.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => i === 0 ? `<th scope="row">${esc(c)}</th>` : `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></details>`;
}
function forecastStrip(rows) {
  const res = rows.filter((r) => r.outcome && RESOLVED.has(r.outcome) && r.origin !== "retro" && r.prediction !== null);
  if (!res.length) return `<p class="empty">No resolved bets yet. Each one appears here after its review.</p>`;
  const hasAi = res.some((r) => r.ai_prediction);
  const W = 720, L = 190, R = 600, rowH = 34, top = 30;
  const H = top + res.length * rowH + 8;
  const x = (p) => L + p * (R - L);
  const grid = [0, 0.25, 0.5, 0.75, 1].map((t) => `<line class="grid" x1="${f(x(t))}" x2="${f(x(t))}" y1="${top - 6}" y2="${H - 6}"/><text class="tick" x="${f(x(t))}" y="${top - 12}" text-anchor="middle">${t * 100}%</text>`).join("");
  const body = res.map((r, i) => {
    const y = top + i * rowH + rowH / 2;
    const hit = r.outcome === "hit";
    const end = x(hit ? 1 : 0);
    const you = x(r.prediction);
    const ai = r.ai_prediction ? x(r.ai_prediction.p) : null;
    const label = r.title.length > 26 ? r.title.slice(0, 25) + "\u2026" : r.title;
    const dot = (cx, cls, tip) => `<g class="hit" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}"><circle class="hit-area" cx="${f(cx)}" cy="${y}" r="12"/><circle class="${cls}" cx="${f(cx)}" cy="${y}" r="6"/></g>`;
    return `<line class="row-rule" x1="${L}" x2="${R}" y1="${y}" y2="${y}"/>
<text class="row-label" x="${L - 12}" y="${y + 4}" text-anchor="end">${esc(label)}</text>
<rect class="outcome-mark" x="${f(end - 4)}" y="${y - 9}" width="8" height="18" rx="2"/>
${ai !== null ? dot(ai, "ai", `${r.title}: AI said ${pct(r.ai_prediction.p)} (${r.ai_prediction.model}); it ${hit ? "hit" : "did not hit"}`) : ""}
${dot(you, "you", `${r.title}: you said ${pct(r.prediction)}; it ${hit ? "hit" : "did not hit"}`)}
<text class="row-outcome" x="${R + 14}" y="${y + 4}">${esc(OUTCOME_LABEL[r.outcome])}</text>`;
  }).join("\n");
  const legend = `<div class="legend"><span><i class="key you"></i>You</span>${hasAi ? `<span><i class="key ai"></i>AI (blind)</span>` : ""}<span><i class="key outcome"></i>What happened (0% = didn't hit, 100% = hit)</span></div>`;
  return `${legend}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Forecasts for each resolved bet, with the outcome">${grid}${body}</svg>
${tableView("Forecasts and outcomes", ["Bet", "You said", ...hasAi ? ["AI said"] : [], "Outcome"], res.map((r) => [r.title, pct(r.prediction), ...hasAi ? [r.ai_prediction ? `${pct(r.ai_prediction.p)} (${r.ai_prediction.model})` : "none"] : [], r.outcome.replace("_", " ")]))}`;
}
function calibrationChart(r) {
  const bs = r.buckets.filter((b) => b.n > 0 && b.mean_prediction != null && b.hit_rate != null);
  if (!bs.length) return `<p class="empty">Calibration needs resolved bets.</p>`;
  const S = 260, pad = 64, W = S + pad + 24, H = S + 12 + 48;
  const x = (p) => pad + p * S;
  const y = (p) => 12 + (1 - p) * S;
  const ticks = [0, 0.5, 1].map((t) => `<line class="grid" x1="${f(x(t))}" x2="${f(x(t))}" y1="12" y2="${12 + S}"/><line class="grid" x1="${pad}" x2="${pad + S}" y1="${f(y(t))}" y2="${f(y(t))}"/>
<text class="tick" x="${f(x(t))}" y="${S + 30}" text-anchor="middle">${t * 100}%</text><text class="tick" x="${pad - 8}" y="${f(y(t) + 4)}" text-anchor="end">${t * 100}%</text>`).join("");
  const dots = bs.map((b) => {
    const tip = `When you said ${b.range} (mean ${pct(b.mean_prediction)}), ${pct(b.hit_rate)} hit, n=${b.n}`;
    return `<g class="hit" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}"><circle class="hit-area" cx="${f(x(b.mean_prediction))}" cy="${f(y(b.hit_rate))}" r="12"/><circle class="you" cx="${f(x(b.mean_prediction))}" cy="${f(y(b.hit_rate))}" r="6"/></g>
<text class="dot-label" x="${f(x(b.mean_prediction) + 11)}" y="${f(y(b.hit_rate) + 4)}">n=${b.n}</text>`;
  }).join("");
  return `<div class="calib"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Calibration: what you said against how often it hit">${ticks}
<line class="diagonal" x1="${x(0)}" y1="${y(0)}" x2="${x(1)}" y2="${y(1)}"/>
<text class="tick" x="${f(x(0.3) - 6)}" y="${f(y(0.3) - 6)}" transform="rotate(-45 ${f(x(0.3) - 6)} ${f(y(0.3) - 6)})" text-anchor="middle">perfectly calibrated</text>
${dots}
<text class="axis-title" x="${pad + S / 2}" y="${H - 2}" text-anchor="middle">You said</text>
<text class="axis-title" x="14" y="${12 + S / 2}" text-anchor="middle" transform="rotate(-90 14 ${12 + S / 2})">Actually hit</text></svg>
<p class="side-note">Dots below the line mean you were overconfident in that range; above it, underconfident. With few bets per range, one result moves a dot a long way.</p></div>
${tableView("Calibration by range", ["You said", "Bets", "Mean prediction", "Actually hit"], r.buckets.map((b) => [b.range, b.n, pct(b.mean_prediction), pct(b.hit_rate)]))}`;
}
function costBars(rows) {
  const rs = [...rows].sort((a, b) => b.cost_usd - a.cost_usd);
  if (!rs.length || rs.every((r) => r.cost_usd === 0)) return `<p class="empty">No agent spend recorded on any bet yet.</p>`;
  const W = 720, L = 190, R = 540, rowH = 28, top = 4;
  const max = Math.max(...rs.map((r) => r.cost_usd));
  const H = top + rs.length * rowH + 4;
  const bars = rs.map((r, i) => {
    const y = top + i * rowH;
    const w = max ? Math.max(2, r.cost_usd / max * (R - L)) : 2;
    const label = (r.origin === "retro" ? "\u21BA " : "") + (r.title.length > 24 ? r.title.slice(0, 23) + "\u2026" : r.title);
    const state = r.decision ?? (r.outcome ? r.outcome.replace("_", " ") : r.status);
    const tip = `${r.title}: ${usd3(r.cost_usd)}${r.unpriced_models.length ? " plus unpriced models" : ""}${r.estimated_usd ? `, plus about ${usd3(r.estimated_usd)} estimated` : ""} \xB7 ${state}${r.origin === "retro" ? " \xB7 retro" : ""}`;
    return `<text class="row-label" x="${L - 12}" y="${y + 18}" text-anchor="end">${esc(label)}</text>
<g class="hit" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}"><rect class="hit-area" x="${L}" y="${y}" width="${R - L}" height="${rowH - 2}"/><rect class="bar${r.decision === "kill" ? " killed" : ""}" x="${L}" y="${y + 6}" width="${f(w)}" height="${rowH - 12}" rx="3"/></g>
<text class="bar-value" x="${f(L + w + 8)}" y="${y + 18}">${esc(usd3(r.cost_usd))}${r.unpriced_models.length ? "+?" : ""}${r.estimated_usd ? ` (+~${esc(usd3(r.estimated_usd))})` : ""}</text>
<text class="row-outcome" x="${R + 80}" y="${y + 18}">${esc(state)}</text>`;
  }).join("\n");
  return `<div class="legend"><span><i class="key bar"></i>Agent spend</span><span><i class="key bar killed"></i>Killed: spend that bought a lesson, not a feature</span></div>
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Agent spend per bet">${bars}</svg>
${tableView("Agent spend per bet", ["Bet", "Agent spend (measured)", "Estimated, older work", "Status", "Decision"], rs.map((r) => [r.title + (r.origin === "retro" ? " (retro)" : ""), usd3(r.cost_usd) + (r.unpriced_models.length ? " + unpriced" : ""), r.estimated_usd == null ? "-" : usd3(r.estimated_usd), r.status, r.decision ?? "-"]))}`;
}
function meterList(caption, rows) {
  const W = 720, L = 250, R = 560, rowH = 30;
  const body = rows.map(([name, x], i) => {
    const y = i * rowH;
    const w = x.hit_rate == null ? 0 : x.hit_rate * (R - L);
    const fig = x.n ? `${pct(x.hit_rate)} hit \xB7 n=${x.n}${x.brier != null ? ` \xB7 Brier ${x.brier}` : ""}` : "no resolved bets";
    const tip = `${name}: ${fig}`;
    return `<text class="row-label" x="${L - 12}" y="${y + 19}" text-anchor="end">${esc(name)}</text>
<g class="hit" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}"><rect class="hit-area" x="${L}" y="${y}" width="${R - L}" height="${rowH - 2}"/><rect class="track" x="${L}" y="${y + 9}" width="${R - L}" height="10" rx="3"/>${w > 0 ? `<rect class="bar" x="${L}" y="${y + 9}" width="${f(Math.max(4, w))}" height="10" rx="3"/>` : ""}</g>
<text class="bar-value" x="${R + 10}" y="${y + 19}">${esc(fig)}</text>`;
  }).join("\n");
  return `<svg viewBox="0 0 ${W} ${rows.length * rowH}" role="img" aria-label="${esc(caption)}">${body}</svg>`;
}
function reasonsSection(r) {
  const rs = r.reasons;
  if (!rs.with_reasoning) return "";
  const groups = [["Observed: you'd seen it", rs.by_evidence.observed], ["Assumed", rs.by_evidence.assumed]];
  if (rs.by_sharpening.sharpened.n) groups.push(["Sharpened before building", rs.by_sharpening.sharpened], ["Not sharpened", rs.by_sharpening.not_sharpened]);
  const c = rs.reasoning_check;
  return `<section><h2>What your reasons tell you</h2>
<p class="lede">Every bet records why you believed in it, and whether that was something you had seen users do or something you assumed. Which kind of reason holds up?</p>
${meterList("Hit rate by kind of reason", groups)}
${tableView("Hit rate by kind of reason", ["Group", "Bets", "Hit rate", "Brier"], groups.map(([n, x]) => [n, x.n, pct(x.hit_rate), x.brier ?? "n/a"]))}
${c.checked ? `<h3>Did the reason hold?</h3><p class="lede">Your own account at decision. A hit with the wrong reason was luck; a miss with the right reason can still have been a good call.</p>
<table><thead><tr><th scope="col"></th><th scope="col">Reason held</th><th scope="col">Partly</th><th scope="col">Reason wrong</th></tr></thead><tbody>
<tr><th scope="row">Hit</th><td>${c.hit_held}</td><td>${c.hit_partly}</td><td>${c.hit_wrong}</td></tr>
<tr><th scope="row">Missed</th><td>${c.miss_held}</td><td>${c.miss_partly}</td><td>${c.miss_wrong}</td></tr></tbody></table>` : ""}
${rs.with_reasoning < 10 ? `<p class="note">Based on ${rs.with_reasoning} resolved bet(s) with a recorded reason: patterns this early can be noise.</p>` : ""}</section>`;
}
function budgets(r) {
  const a = r.agent_budgets;
  if (!a.bets) return "";
  return `<h3>Against the agent budget</h3>
<table><thead><tr><th scope="col">Measure</th><th scope="col">Value</th><th scope="col">Based on</th></tr></thead><tbody>
<tr><th scope="row">Stayed within their agent budget</th><td>${a.within} of ${a.bets}</td><td>decided bets with a budget</td></tr>
<tr><th scope="row">Median spend as a multiple of budget</th><td>${a.median_ratio}\xD7</td><td>${esc(a.worst ? `furthest over: ${a.worst.id}, ${a.worst.ratio}\xD7` : "none went over")}</td></tr></tbody></table>
<p class="note">Above 1\xD7 means budgets run short. Set the next one from what past bets actually cost: <code>aikyu-bets anchor</code>.</p>`;
}
function byWhom(r) {
  if (!r.effort_by) return "";
  const t = (head, gs) => `<table><thead><tr><th scope="col">${head}</th><th scope="col">Agent spend</th><th scope="col">Sessions</th><th scope="col">Active minutes</th></tr></thead><tbody>${gs.map((g) => `<tr><th scope="row">${esc(g.name ?? "not recorded")}</th><td>${esc(usd3(g.cost_usd))}</td><td>${g.sessions}</td><td>${g.active_minutes}</td></tr>`).join("")}</tbody></table>`;
  return `<h3>Who built it, and where</h3>
${t("Person", r.effort_by.who)}
${t("Environment", r.effort_by.where)}
<p class="note">From session cost files in .bets/effort/. Sessions from before them show as not recorded.</p>`;
}
function demandSection(r) {
  const dm = r.demand;
  if (!dm.tests) return "";
  const f2 = dm.followed;
  return `<section><h2>Demand tests</h2>
<p class="lede">Before building, the feature's ads ran against your current pitch at the same budget. Does interest from ads predict that the built feature works?</p>
<table><thead><tr><th scope="col">Measure</th><th scope="col">Value</th><th scope="col">Based on</th></tr></thead><tbody>
<tr><th scope="row">Demand tests that hit (clearly beat the current pitch)</th><td>${dm.resolved ? `${dm.hits} of ${dm.resolved}` : "n/a"}</td><td>${dm.tests} test(s)</td></tr>
<tr><th scope="row">Ad spend on demand tests</th><td>${esc(usd3(dm.ad_spend_usd))}</td><td></td></tr>
<tr><th scope="row">All-in cost per kept bet (agent + ads)</th><td>${esc(usd3(dm.all_in_cost_per_kept_usd))}</td><td>${r.decided.keep} kept</td></tr></tbody></table>
${f2.pairs ? `<h3>Did the demand test predict the built feature?</h3>
<table><thead><tr><th scope="col"></th><th scope="col">Built feature hit</th><th scope="col">Built feature missed</th></tr></thead><tbody>
<tr><th scope="row">Demand test hit</th><td>${f2.demand_hit_build_hit}</td><td>${f2.demand_hit_build_miss}</td></tr>
<tr><th scope="row">Demand test missed</th><td>${f2.demand_miss_build_hit}</td><td>${f2.demand_miss_build_miss}</td></tr></tbody></table>
<p class="note">Based on ${f2.pairs} feature(s) built after a demand test. If hits don't predict hits, the ads are measuring the ad, not the feature.</p>` : ""}</section>`;
}
function catalog(r, records) {
  if (!r.rows.length) return "";
  const items = [...r.rows].sort((a, b) => a.title.localeCompare(b.title)).map((b) => {
    const state = b.decision ?? (b.outcome ? b.outcome.replace("_", " ") : b.status);
    const rec = records[b.id];
    const demand = b.stage === "demand";
    return `<details class="feature"><summary><span class="f-title">${b.origin === "retro" ? "\u21BA " : ""}${demand ? "Demand test: " : ""}${esc(b.title)}</span><span class="f-meta">${esc(state)} \xB7 ${esc(demand ? `${usd3(b.ad_usd)} of ads` : usd3(b.cost_usd))}${rec || demand ? "" : " \xB7 no record yet"}</span></summary>
${b.why ? `<p class="f-why"><span class="tag">${esc(b.evidence === "observed" ? "observed" : "assumed")}${b.sharpened ? " \xB7 sharpened" : ""}</span> ${esc(b.why)}</p>` : ""}
${demand ? `<p class="note">Ads only: nothing was built for this test.</p>` : rec ? `<div class="record">${recordToHtml(rec)}</div>` : `<p class="note">No feature record yet. Run <code>aikyu-bets doc ${esc(b.id)}</code>, or ask the skill to write one.</p>`}</details>`;
  }).join("\n");
  return `<section><h2>Feature catalogue</h2>
<p class="lede">What each feature was for, written before it was built, and what was actually built, written from the repo. ${r.records.written} of ${r.records.needed} shipped bet(s) have a record.</p>
${items}</section>`;
}
function renderHtml(r, opts) {
  const n = `${r.resolved} resolved`;
  const v = r.vs_ai;
  const tiles = [
    tile("Hit rate", pct(r.hit_rate), n),
    tile("Brier score", r.brier == null ? "n/a" : String(r.brier), r.brier_base_rate_reference == null ? "lower is better" : `lower is better \xB7 ${r.brier_base_rate_reference} if you always said your hit rate`),
    tile("Overconfidence", r.overconfidence == null ? "n/a" : `${r.overconfidence > 0 ? "+" : ""}${Math.round(r.overconfidence * 100)} pts`, "mean prediction minus hit rate"),
    tile("Cost per kept bet", usd3(r.cost_per_kept_bet_usd), `${usd3(r.total_agent_cost_usd)} across ${r.bets} bet(s), ${r.decided.keep} kept`),
    tile("Spent on killed bets", usd3(r.spend_on_killed_usd), `${r.decided.kill} killed`)
  ].join("");
  const vsAi2 = v.paired ? `<section><h2>You vs the AI</h2>
<p class="lede">On ${v.paired} resolved bet(s) an AI made its own forecast from the brief alone, without seeing yours. Lower Brier is better.</p>
<div class="tiles two">${tile("Your Brier", v.your_brier == null ? "n/a" : String(v.your_brier), `closer on ${v.you_closer} bet(s)`)}${tile("AI's Brier", v.ai_brier == null ? "n/a" : String(v.ai_brier), `closer on ${v.ai_closer} bet(s)${v.ties ? ` \xB7 ${v.ties} tie(s)` : ""}`)}</div>
${v.by_model.length > 1 ? tableView("AI Brier by model", ["Model", "Bets", "Brier"], v.by_model.map((m) => [m.model, m.n, m.brier ?? "n/a"])) : ""}
${v.paired < 10 ? `<p class="note">Fewer than 10 paired bets: too early to say who calls it better.</p>` : ""}</section>` : "";
  const d = r.review_discipline;
  const title = opts.title ?? "Track record";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>${esc(title)}</title>
<style>
.viz-root{color-scheme:light;--page:#f9f9f9;--surface-1:#ffffff;--text-primary:#191919;--text-secondary:#666666;--grid:#e7e7e7;--axis:#c2c2c2;--border:rgba(11,11,11,.10);--series-1:#257de0;--series-2:#f47230;--killed:#9c9c9c}
@media (prefers-color-scheme:dark){:root:where(:not([data-theme="light"])) .viz-root{color-scheme:dark;--page:#0b0b0b;--surface-1:#191919;--text-primary:#efefef;--text-secondary:#9c9c9c;--grid:#303030;--axis:#474747;--border:rgba(255,255,255,.10);--series-1:#338ced;--series-2:#e76624;--killed:#666666}}
:root[data-theme="dark"] .viz-root{color-scheme:dark;--page:#0b0b0b;--surface-1:#191919;--text-primary:#efefef;--text-secondary:#9c9c9c;--grid:#303030;--axis:#474747;--border:rgba(255,255,255,.10);--series-1:#338ced;--series-2:#e76624;--killed:#666666}
*{box-sizing:border-box}
body{margin:0}
.viz-root{background:var(--page);color:var(--text-primary);font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;min-height:100vh;padding:32px 16px}
main{max-width:800px;margin:0 auto}
h1{font-size:28px;margin:0 0 4px}
h2{font-size:18px;margin:0 0 4px}
.meta,.lede,.note,.side-note,.tile-note,.tile-label,footer{color:var(--text-secondary)}
.meta{margin:0 0 20px}
.banner{border:1px solid var(--border);background:var(--surface-1);border-radius:8px;padding:10px 14px;margin:0 0 20px}
section{background:var(--surface-1);border:1px solid var(--border);border-radius:12px;padding:20px;margin:0 0 16px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:0 0 16px}
.tiles.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.tile{background:var(--surface-1);border:1px solid var(--border);border-radius:12px;padding:14px}
.tile-label{font-size:13px}
.tile-value{font-size:28px;font-weight:600;line-height:1.2;margin:2px 0}
.tile-note{font-size:12px}
.legend{display:flex;flex-wrap:wrap;gap:16px;font-size:13px;color:var(--text-secondary);margin:8px 0}
.legend span{display:inline-flex;align-items:center;gap:6px}
.key{display:inline-block;width:10px;height:10px;border-radius:50%}
.key.you{background:var(--series-1)}.key.ai{background:var(--series-2)}
.key.outcome{width:6px;height:12px;border-radius:2px;background:var(--text-primary)}
.key.bar{width:14px;height:8px;border-radius:2px;background:var(--series-1)}.key.bar.killed{background:var(--killed)}
svg{width:100%;height:auto;display:block;overflow:visible}
svg text{font:12px system-ui,-apple-system,"Segoe UI",sans-serif;fill:var(--text-secondary)}
svg .row-label{fill:var(--text-primary);font-size:13px}
svg .row-outcome,svg .bar-value,svg .dot-label{font-size:12px;fill:var(--text-secondary);font-variant-numeric:tabular-nums}
svg .tick{font-variant-numeric:tabular-nums}
svg .axis-title{font-size:12px}
.grid{stroke:var(--grid);stroke-width:1}
.row-rule{stroke:var(--grid);stroke-width:1}
.diagonal{stroke:var(--axis);stroke-width:1}
.outcome-mark{fill:var(--text-primary)}
.you{fill:var(--series-1);stroke:var(--surface-1);stroke-width:2}
.ai{fill:var(--series-2);stroke:var(--surface-1);stroke-width:2}
.bar{fill:var(--series-1)}.bar.killed{fill:var(--killed)}
.track{fill:var(--grid)}
h3{font-size:15px;margin:16px 0 4px}
details.feature{border-top:1px solid var(--grid);padding:10px 0}
details.feature summary{cursor:pointer;display:flex;justify-content:space-between;gap:12px;list-style-position:outside}
.f-title{font-weight:600}.f-meta{color:var(--text-secondary);font-size:13px;white-space:nowrap}
.f-why{margin:8px 0}
.tag{display:inline-block;font-size:12px;border:1px solid var(--border);border-radius:999px;padding:0 8px;color:var(--text-secondary);margin-right:4px}
.record h4{font-size:14px;margin:14px 0 4px}
.record blockquote{margin:6px 0;padding:2px 12px;border-left:3px solid var(--axis);color:var(--text-primary)}
.record p,.record ul{margin:6px 0}
code{font:13px ui-monospace,SFMono-Regular,Menlo,monospace;background:var(--page);border:1px solid var(--border);border-radius:4px;padding:0 4px}
.hit-area{fill:transparent}
.hit{cursor:default;outline:none}
.hit:hover .you,.hit:hover .ai,.hit:focus-visible .you,.hit:focus-visible .ai{r:8}
.hit:hover .bar,.hit:focus-visible .bar{opacity:.8}
.hit:focus-visible .hit-area{stroke:var(--text-primary);stroke-width:1}
.calib{display:grid;grid-template-columns:minmax(0,340px) 1fr;gap:16px;align-items:center}
@media (max-width:640px){.calib{grid-template-columns:1fr}}
.empty{color:var(--text-secondary);font-style:italic}
details.table-view{margin-top:10px;font-size:13px}
details.table-view summary{cursor:pointer;color:var(--text-secondary)}
table{border-collapse:collapse;width:100%;margin-top:8px;font-variant-numeric:tabular-nums}
caption{text-align:left;color:var(--text-secondary);padding-bottom:4px}
th,td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--grid)}
thead th{color:var(--text-secondary);font-weight:500}
.tooltip{position:fixed;pointer-events:none;background:var(--surface-1);color:var(--text-primary);border:1px solid var(--border);border-radius:8px;padding:6px 10px;font-size:13px;box-shadow:0 4px 16px rgba(0,0,0,.12);max-width:280px;display:none;z-index:10}
footer{font-size:13px;margin-top:24px}
</style>
</head>
<body>
<div class="viz-root">
<main>
<h1>${esc(title)}</h1>
<p class="meta">Generated ${esc(r.generated_on)}${r.filters.owner ? ` \xB7 owner ${esc(r.filters.owner)}` : ""}${r.filters.since ? ` \xB7 since ${esc(r.filters.since)}` : ""} \xB7 ${r.bets} bet(s), ${r.resolved} resolved, ${r.inconclusive} inconclusive</p>
${r.early_signal ? `<p class="banner">Fewer than 10 resolved bets: treat these as early signals, not a verdict.</p>` : ""}
<div class="tiles">${tiles}</div>
<section><h2>Every call, and what happened</h2>
<p class="lede">Each row is a resolved bet. The closer a dot sits to the dark mark, the better that forecast was.</p>
${forecastStrip(r.rows)}</section>
${vsAi2}
${reasonsSection(r)}
${demandSection(r)}
<section><h2>Calibration</h2>
<p class="lede">When you said X%, how often did it hit?</p>
${calibrationChart(r)}</section>
<section><h2>What it cost</h2>
<p class="lede">Agent spend per bet, API-equivalent. On a subscription you pay a flat fee, not this.${r.unpriced_models.length ? ` Excludes models with no price entry: ${esc(r.unpriced_models.join(", "))}.` : ""}${r.retro.bets ? ` \u21BA marks ${r.retro.bets} retro bet(s), backfilled for features that had already shipped; \u201C+~\u201D is an estimate for older work whose transcripts were gone, not included in the totals.` : ""}</p>
${costBars(r.rows)}${budgets(r)}${byWhom(r)}</section>
${catalog(r, opts.records ?? {})}
<section><h2>Discipline</h2>
<table><thead><tr><th scope="col">Measure</th><th scope="col">Value</th><th scope="col">Based on</th></tr></thead><tbody>
<tr><th scope="row">Reviews done within 7 days of the review date</th><td>${pct(d.share)}</td><td>${d.reviews} review(s)</td></tr>
<tr><th scope="row">Overdue now</th><td>${esc(d.overdue.length ? d.overdue.join(", ") : "none")}</td><td></td></tr>
<tr><th scope="row">Median days from review date to decision</th><td>${r.median_days_to_decision ?? "n/a"}</td><td>${r.decided.keep + r.decided.iterate + r.decided.kill} decision(s)</td></tr>
<tr><th scope="row">Decisions that matched the recommendation</th><td>${pct(r.decision_agreement.share)}</td><td>${r.decision_agreement.decisions} decision(s)</td></tr>
<tr><th scope="row">Shipped bets with a feature record</th><td>${r.records.needed ? `${r.records.written} of ${r.records.needed}` : "n/a"}</td><td>${esc(r.records.missing.length ? `missing: ${r.records.missing.join(", ")}` : "")}</td></tr>
</tbody></table>
<p class="note">High agreement is not automatically good: it can mean the rules were right, or that nobody pushed back.</p></section>
<footer>Made with aikyu-bets ${esc(opts.version)} from the files in .bets/. Brier score: mean of (prediction \u2212 outcome)\xB2, where outcome is 1 for a hit and 0 otherwise; always saying 50% scores 0.25. AI forecasts appear only after a bet's review is due. Calibration is informative only. It does not change any AIKyu AI-Q score.</footer>
</main>
<div class="tooltip" role="status" aria-live="polite"></div>
</div>
<script>
(function () {
  var tip = document.querySelector(".tooltip");
  function show(el, x, y) { tip.textContent = el.getAttribute("data-tip"); tip.style.display = "block"; tip.style.left = Math.min(x + 14, window.innerWidth - tip.offsetWidth - 8) + "px"; tip.style.top = (y + 14) + "px"; }
  function hide() { tip.style.display = "none"; }
  document.querySelectorAll("[data-tip]").forEach(function (el) {
    el.addEventListener("pointermove", function (e) { show(el, e.clientX, e.clientY); });
    el.addEventListener("pointerleave", hide);
    el.addEventListener("focus", function () { var b = el.getBoundingClientRect(); show(el, b.right, b.top); });
    el.addEventListener("blur", hide);
  });
})();
</script>
</body>
</html>
`;
}

// src/history/history.ts
import { execFileSync as execFileSync2 } from "node:child_process";
var AI_MARK = /co-authored-by:[^\n]*\b(claude|anthropic|cursor|copilot|codex|openai|devin|aider|gemini|jules)\b|generated with \[?claude code|claude-session:/i;
var BETWEEN_COMMITS_MAX_MS = 72 * 36e5;
var MIN_RATE_UNITS = 5;
var MIN_RATE_LINES = 20;
function parseMerge(subject) {
  let m = subject.match(/^Merge pull request #(\d+) from [^/\s]+\/(\S+)/);
  if (m) return { pr: Number(m[1]), branch: m[2] };
  m = subject.match(/^Merge (?:remote-tracking )?branch '(?:origin\/)?([^']+)'/);
  if (m) return { pr: null, branch: m[1] };
  m = subject.match(/^Merged? in (\S+) \(pull request #(\d+)\)/);
  if (m) return { pr: Number(m[2]), branch: m[1] };
  m = subject.match(/^Merge branch '([^']+)' into /);
  if (m) return { pr: null, branch: m[1] };
  return { pr: null, branch: null };
}
function prNumber(subject) {
  const m = subject.match(/\(#(\d+)\)\s*$/) ?? subject.match(/^Merge pull request #(\d+)/);
  return m ? Number(m[1]) : null;
}
function quantile2(sorted, q) {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}
var r23 = (x) => Math.round(x * 100) / 100;
var r4 = (x) => Number(x.toFixed(4));
function effortOf(calls, method, pricing, idle, keySuffix) {
  if (!calls.length) return { method: "none", sessions: {}, calls: 0, cost_usd: 0, unpriced_models: [], active_minutes: 0, first: null, last: null };
  const per = sessionEfforts(calls, pricing, idle);
  const sessions = Object.fromEntries(Object.entries(per).map(([k, v]) => [`${k}@${keySuffix}`, v]));
  const t = totals(sessions);
  return { method, sessions, calls: t.calls, cost_usd: t.cost_usd, unpriced_models: t.unpriced_models, active_minutes: t.active_minutes, first: t.first, last: t.last };
}
function buildHistory(commits, calls, opts) {
  const caveats = [];
  const firstParent = [...commits].sort((a, b) => a.date.localeCompare(b.date));
  const callsSorted = [...calls].sort((a, b) => a.ts - b.ts);
  const transcriptsFrom = callsSorted.length ? new Date(callsSorted[0].ts).toISOString() : null;
  const mainCalls = callsSorted.filter((c) => c.branch === null || NEVER_AUTO_BRANCHES.has(c.branch) || c.branch === opts.ref);
  const between = /* @__PURE__ */ new Map();
  let unassigned = 0, ci = 0;
  for (const c of mainCalls) {
    while (ci < firstParent.length && Date.parse(firstParent[ci].date) < c.ts) ci++;
    const next = firstParent[ci];
    if (!next || Date.parse(next.date) - c.ts > BETWEEN_COMMITS_MAX_MS) {
      unassigned++;
      continue;
    }
    between.set(next.sha, [...between.get(next.sha) ?? [], c]);
  }
  const byBranch = /* @__PURE__ */ new Map();
  for (const c of callsSorted) {
    if (c.branch === null || NEVER_AUTO_BRANCHES.has(c.branch) || c.branch === opts.ref) continue;
    byBranch.set(c.branch, [...byBranch.get(c.branch) ?? [], c]);
  }
  const split = /* @__PURE__ */ new Map();
  for (const [branch, shas] of opts.fastForwarded ?? []) {
    const own = firstParent.filter((g) => shas.has(g.sha));
    const all = byBranch.get(branch) ?? [];
    if (!own.length || !all.length) continue;
    const cs = all.filter((c) => !c.lump);
    let start = -Infinity;
    for (const g of own) {
      const end = Date.parse(g.date);
      split.set(g.sha, cs.filter((c) => c.ts > start && c.ts <= end));
      start = end;
    }
    const last = own.at(-1).sha;
    split.set(last, [...split.get(last), ...all.filter((c) => c.lump)]);
    const tail = cs.filter((c) => c.ts > start);
    if (tail.length) byBranch.set(branch, tail);
    else byBranch.delete(branch);
  }
  const units = [];
  const claimed = /* @__PURE__ */ new Set();
  for (const g of firstParent) {
    const isMerge = g.parents.length > 1;
    const merge = isMerge ? parseMerge(g.subject) : { branch: null, pr: null };
    const branch = merge.branch;
    const lines = g.insertions + g.deletions;
    const sha7 = g.sha.slice(0, 7);
    const id = branch && !claimed.has(branch) ? `branch:${branch}` : `commit:${sha7}`;
    if (branch) claimed.add(branch);
    const branchCalls = [...branch ? byBranch.get(branch) ?? [] : [], ...split.get(g.sha) ?? []];
    const betweenCalls = between.get(g.sha) ?? [];
    const method = branchCalls.length && betweenCalls.length ? "branch+between_commits" : branchCalls.length ? "branch" : betweenCalls.length ? "between_commits" : "none";
    units.push({
      id,
      kind: id.startsWith("branch:") ? "branch" : "commit",
      title: isMerge && branch ? g.body.split("\n").slice(1).map((l) => l.trim()).find((l) => l && !AI_MARK.test(l) && !/^[\w-]+:\s/.test(l)) ?? g.merged_subject ?? branch : g.subject,
      branch,
      pr: merge.pr ?? prNumber(g.subject),
      shipped_at: g.date.slice(0, 10),
      commits: [g.sha],
      lines_changed: lines || null,
      ai_marked: AI_MARK.test(g.body) || !!g.merged_ai_marked,
      effort: effortOf([...branchCalls, ...betweenCalls], method, opts.pricing, opts.idleGapMinutes, id),
      estimate: null,
      bets: branch ? opts.betBranches.get(branch) ?? [] : []
    });
  }
  for (const [branch, cs] of byBranch) {
    if (claimed.has(branch)) continue;
    const id = `branch:${branch}`;
    units.push({
      id,
      kind: "branch",
      title: branch,
      branch,
      pr: null,
      shipped_at: null,
      commits: [],
      lines_changed: null,
      ai_marked: false,
      effort: effortOf(cs, "branch", opts.pricing, opts.idleGapMinutes, id),
      estimate: null,
      bets: opts.betBranches.get(branch) ?? []
    });
  }
  const basis = units.filter((u) => u.effort.cost_usd > 0 && (u.lines_changed ?? 0) >= MIN_RATE_LINES && u.shipped_at);
  const rates = basis.map((u) => u.effort.cost_usd / u.lines_changed).sort((a, b) => a - b);
  const rate = rates.length >= MIN_RATE_UNITS ? { usd_per_line: quantile2(rates, 0.5), low: quantile2(rates, 0.25), high: quantile2(rates, 0.75), basis_units: rates.length } : null;
  const anyMarks = units.some((u) => u.ai_marked);
  if (rate && transcriptsFrom) {
    for (const u of units) {
      if (u.effort.calls || !u.lines_changed || !u.shipped_at || u.shipped_at >= transcriptsFrom.slice(0, 10)) continue;
      if (anyMarks && !u.ai_marked) continue;
      u.estimate = {
        cost_usd: r23(u.lines_changed * rate.usd_per_line),
        low_usd: r23(u.lines_changed * rate.low),
        high_usd: r23(u.lines_changed * rate.high),
        basis: `${u.lines_changed} lines \xD7 $${rate.usd_per_line.toFixed(4)}/line (median of ${rate.basis_units} measured units in this repo; range is the 25th-75th percentile)`
      };
    }
  }
  if (!transcriptsFrom) caveats.push("No Claude Code transcripts or session cost files for this repo, so nothing is measured and nothing can be estimated.");
  else caveats.push(`Measured cost reaches back to ${transcriptsFrom.slice(0, 10)}. Claude Code deletes local transcripts after cleanupPeriodDays (default 30): raise it in ~/.claude/settings.json to keep more history. Cloud sessions are measured from their cost files (written at each commit) and imported session records.`);
  if (!rate && transcriptsFrom) caveats.push(`Fewer than ${MIN_RATE_UNITS} measured units with ${MIN_RATE_LINES}+ changed lines, so older units are not estimated.`);
  if (rate && !anyMarks) caveats.push("No commit carries an AI co-author trailer, so estimates assume every older unit was agent-built. Treat them as an upper bound.");
  if (rate) caveats.push("Estimates assume older work cost what recent work costs per changed line. Lines are a weak proxy: a one-line fix can take an hour of agent time. Use them as a range, not a number.");
  if (unassigned) caveats.push(`${unassigned} call(s) on the default branch had no commit within 72 hours after them and are not counted.`);
  caveats.push("Cost is API-equivalent. Squash-merged PRs lose their branch name: match a commit:<sha> unit to its branch:<name> unit yourself before opening a retro bet.");
  units.sort((a, b) => (b.shipped_at ?? "9999").localeCompare(a.shipped_at ?? "9999") || b.effort.cost_usd - a.effort.cost_usd);
  const measured = units.filter((u) => u.effort.calls > 0);
  const estimated = units.filter((u) => u.estimate);
  return {
    ref: opts.ref,
    since: opts.since,
    transcripts_from: transcriptsFrom,
    units,
    rate: rate && { usd_per_line: r4(rate.usd_per_line), low: r4(rate.low), high: r4(rate.high), basis_units: rate.basis_units },
    totals: {
      units: units.length,
      measured: measured.length,
      estimated: estimated.length,
      unknown: units.length - measured.length - estimated.length,
      measured_usd: r23(measured.reduce((s, u) => s + u.effort.cost_usd, 0)),
      estimated_usd: r23(estimated.reduce((s, u) => s + u.estimate.cost_usd, 0)),
      estimated_low_usd: r23(estimated.reduce((s, u) => s + u.estimate.low_usd, 0)),
      estimated_high_usd: r23(estimated.reduce((s, u) => s + u.estimate.high_usd, 0)),
      unassigned_main_calls: unassigned
    },
    caveats
  };
}
function defaultRef(root) {
  const git = (args) => execFileSync2("git", args, { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  try {
    return git(["symbolic-ref", "--short", "refs/remotes/origin/HEAD"]).replace(/^origin\//, "");
  } catch {
  }
  for (const b of ["main", "master", "trunk", "develop"]) {
    try {
      git(["rev-parse", "--verify", "-q", `refs/heads/${b}`]);
      return b;
    } catch {
    }
  }
  try {
    return git(["rev-parse", "--abbrev-ref", "HEAD"]);
  } catch {
    return "HEAD";
  }
}
function resolveRef(root, ref) {
  const git = (args) => execFileSync2("git", args, { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  const has = (r) => {
    try {
      git(["rev-parse", "--verify", "-q", `${r}^{commit}`]);
      return true;
    } catch {
      return false;
    }
  };
  const remote = `origin/${ref}`;
  if (ref.startsWith("origin/") || !has(remote)) return ref;
  if (!has(ref)) return remote;
  try {
    git(["merge-base", "--is-ancestor", ref, remote]);
    return remote;
  } catch {
    return ref;
  }
}
function readGit(root, ref, since) {
  const args = ["log", ref, "--first-parent", "--diff-merges=first-parent", "--shortstat", "--no-color", "--format=%x1e%H%x1f%P%x1f%cI%x1f%s%x1f%B%x1d"];
  if (since) args.push(`--since=${since}`);
  let out;
  try {
    out = execFileSync2("git", args, { cwd: root, stdio: ["ignore", "pipe", "pipe"], maxBuffer: 256 * 1024 * 1024 }).toString();
  } catch (e) {
    const msg = String(e.stderr ?? e.message).trim();
    throw new Error(`git log ${ref} failed: ${msg.split("\n")[0]}`);
  }
  const merged = (p1, p2) => {
    try {
      const log = execFileSync2("git", ["log", "--format=%B%x1e", `${p1}..${p2}`], { cwd: root, stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 }).toString();
      const first = log.split("")[0]?.trim().split("\n")[0];
      return { ...first ? { merged_subject: first } : {}, merged_ai_marked: AI_MARK.test(log) };
    } catch {
      return {};
    }
  };
  return out.split("").filter((s) => s.trim()).map((chunk) => {
    const [head, stat = ""] = chunk.split("");
    const [sha, parents, date2, subject, body] = head.split("");
    const ins = stat.match(/(\d+) insertions?\(\+\)/), del = stat.match(/(\d+) deletions?\(-\)/);
    return {
      sha,
      parents: parents ? parents.split(" ").filter(Boolean) : [],
      date: date2,
      subject: subject ?? "",
      body: body ?? "",
      insertions: ins ? Number(ins[1]) : 0,
      deletions: del ? Number(del[1]) : 0,
      ...parents && parents.split(" ").filter(Boolean).length > 1 ? merged(parents.split(" ")[0], parents.split(" ").filter(Boolean)[1]) : {}
    };
  });
}

// src/policy/check.ts
function checkPolicy(policy, notApplying, applying, by, at) {
  const unknown = [...notApplying, ...applying].filter((id) => !policy.never_test.some((r) => r.id === id));
  if (unknown.length) throw new Error(`Unknown policy rule id(s): ${unknown.join(", ")}. Rules in policy.yaml: ${policy.never_test.map((r) => r.id).join(", ") || "none"}.`);
  const applies = policy.never_test.filter((r) => applying.includes(r.id));
  const unconfirmed = policy.never_test.filter((r) => !notApplying.includes(r.id) && !applying.includes(r.id));
  const confirmations = policy.never_test.filter((r) => notApplying.includes(r.id) || applying.includes(r.id)).map((r) => ({ rule: r.id, applies: applying.includes(r.id), confirmed_by: by, at }));
  return { ok: applies.length === 0 && unconfirmed.length === 0, unconfirmed, applies, confirmations };
}
function sensitiveMatches(policy, ...texts) {
  const hay = texts.filter(Boolean).join(" ").toLowerCase();
  return policy.sensitive_areas.filter((a) => hay.includes(a.toLowerCase()));
}

// src/cli.ts
var PACKAGE_DIR = join3(dirname3(fileURLToPath(import.meta.url)), "..");
var VERSION = JSON.parse(readFileSync3(join3(PACKAGE_DIR, "package.json"), "utf8")).version;
var IOError = class extends Error {
};
var todayStr = () => process.env.AIKYU_BETS_TODAY ?? (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
var nowIso = () => process.env.AIKYU_BETS_TODAY ? `${process.env.AIKYU_BETS_TODAY}T12:00:00.000Z` : (/* @__PURE__ */ new Date()).toISOString();
var DATE2 = /^\d{4}-\d{2}-\d{2}$/;
function actor(store, by) {
  if (by) return by;
  const owner = store?.config().owner;
  if (owner) return owner;
  try {
    const n = execFileSync3("git", ["config", "user.name"], { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    if (n) return n;
  } catch {
  }
  return userInfo().username;
}
function num3(v, name) {
  if (v === void 0) return void 0;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new UserError(`--${name} must be a number (got "${v}").`);
  return n;
}
function need(v, msg) {
  if (v === void 0 || v === "") throw new UserError(msg);
  return v;
}
function date(v, name) {
  if (v !== void 0 && !DATE2.test(v)) throw new UserError(`--${name} must be a date like 2027-01-15 (got "${v}").`);
  return v;
}
function oneOf(v, allowed, name) {
  if (v !== void 0 && !allowed.includes(v)) throw new UserError(`--${name} must be one of: ${allowed.join(", ")} (got "${v}").`);
  return v;
}
var slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "bet";
async function loadCalls(store) {
  const dir = transcriptsDir(store?.config());
  const src = new ClaudeCodeSource(dir, process.env.AIKYU_BETS_NO_CACHE ? null : join3(aikyuHome(), "bets-cache"));
  const calls = await src.calls();
  return { calls, dir, files: src.files };
}
async function refreshEffort(store, bet, calls) {
  const { pricing } = loadPricing(store, PACKAGE_DIR);
  const all = calls ?? (await loadCalls(store)).calls;
  const receipts = withClaims(store.receipts());
  const mine = [
    ...attribute(all.filter((c) => !receipts.has(c.session)), bet, store.repoPaths(), Date.parse(nowIso())),
    ...all.filter((c) => {
      const r = receipts.get(c.session);
      return !!r && claimedCall(r, bet, c);
    })
  ];
  const fresh = sessionEfforts(mine, pricing, store.config().idle_gap_minutes);
  const { sessions, changed } = mergeSnapshot(bet.effort.sessions, fresh);
  if (changed) {
    bet.effort = { updated_at: nowIso(), sessions };
    store.saveBet(bet);
  }
  return totals(bet.effort.sessions);
}
var GITATTRIBUTES = "events.jsonl merge=union\n";
var BOT_NAME = /^(claude|claude code|github-actions)$|\[bot\]$/i;
function whereAmI() {
  return process.env.AIKYU_BETS_WHERE || (process.env.CLAUDE_CODE_REMOTE === "true" ? "cloud" : "local");
}
function whoAmI() {
  if (process.env.AIKYU_BETS_WHO) return process.env.AIKYU_BETS_WHO;
  try {
    const n = execFileSync3("git", ["config", "user.name"], { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    if (n && !BOT_NAME.test(n) && !n.includes("@")) return n;
  } catch {
  }
  if (whereAmI() === "local") {
    try {
      return userInfo().username || null;
    } catch {
    }
  }
  return null;
}
function claimedCall(r, bet, c, segs = segments(r, bet.id)) {
  const to = bet.decided_at ? Date.parse(bet.decided_at) : Infinity;
  return c.session === r.session && c.ts >= Date.parse(bet.effort_from) && c.ts <= to && inSegments(segs, c.ts);
}
function betForSession(store, session, calls) {
  const bets = store.bets();
  const r = store.receipts().get(session);
  const current = r ? currentBet(r) : null;
  if (current) return bets.find((b) => b.id === current) ?? null;
  const linked = bets.filter((b) => b.links.sessions.includes(session));
  if (linked.length === 1) return linked[0];
  const branch = [...calls].reverse().find((c) => c.branch)?.branch ?? null;
  if (!branch || NEVER_AUTO_BRANCHES.has(branch)) return null;
  const onBranch = bets.filter((b) => !b.decision && b.origin !== "retro" && b.links.branches.includes(branch));
  return onBranch.length === 1 ? onBranch[0] : null;
}
function commitTimes(root, since) {
  if (!Number.isFinite(since)) return [];
  try {
    const out = execFileSync3("git", ["log", "--all", `--since=${new Date(since).toISOString()}`, "--format=%cI"], { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString();
    return out.split("\n").filter(Boolean).map((d) => Date.parse(d)).filter((t) => !Number.isNaN(t));
  } catch {
    return [];
  }
}
async function writeReceipt(store, bet, session, opts = {}) {
  const { pricing } = loadPricing(store, PACKAGE_DIR);
  const { calls, found } = await sessionCalls(transcriptsDir(store.config()), session, opts.transcript);
  const prev = store.receipts().get(session);
  const was = prev ? currentBet(prev) : null;
  const claimList = prev ? [...prev.claims] : [];
  if (bet && was !== bet.id) {
    if (was && !opts.claim) throw new Error(`session ${session} counts toward ${was}, not ${bet.id}`);
    claimList.push({ bet: bet.id, from: was ? nowIso() : bet.effort_from });
  }
  const draft = { session, claims: claimList };
  const effort = {};
  for (const id of new Set(claimList.map((c) => c.bet))) {
    const old = prev?.effort[id] ?? null;
    if (!store.hasBet(id)) {
      effort[id] = old;
      continue;
    }
    const b = id === bet?.id ? bet : store.bet(id);
    const segs = segments(draft, id);
    let e = sessionEfforts(calls.filter((c) => claimedCall(draft, b, c, segs)), pricing, store.config().idle_gap_minutes)[session] ?? null;
    if (old && (!e || old.calls > e.calls)) e = old;
    effort[id] = e;
  }
  const prevSpans = prev?.spans ?? [];
  const after = spannedUntil(prevSpans);
  const fresh = calls.filter((c) => c.ts > after && isUnder(c.cwd, store.repoPaths()));
  const spans = [...prevSpans, ...newSpans(fresh, commitTimes(store.root, fresh[0]?.ts ?? NaN), pricing)];
  const here = process.env.CLAUDE_CODE_SESSION_ID === session ? cloudId(process.env.CLAUDE_CODE_REMOTE_SESSION_ID) : null;
  const receipt = {
    version: 3,
    session,
    cloud_session: prev?.cloud_session ?? here,
    who: opts.who ?? prev?.who ?? whoAmI(),
    where: prev?.where ?? whereAmI(),
    branch: [...calls].reverse().find((c) => c.branch)?.branch ?? prev?.branch ?? null,
    updated_at: nowIso(),
    claims: claimList,
    effort,
    spans,
    record: prev?.record ?? null
  };
  const saved = store.saveReceipt(receipt);
  return { receipt, found, moved: bet && was && was !== bet.id ? was : null, ...saved };
}
function spanCost(r) {
  return r.spans.reduce((s, sp) => s + sp.cost_usd, 0);
}
function uncommittedReceipts(store) {
  try {
    const out = execFileSync3("git", ["status", "--porcelain", "--untracked-files=all", "--", relative(store.root, store.receiptsDir()) || "."], { cwd: store.root, stdio: ["ignore", "pipe", "ignore"] }).toString();
    return out.split("\n").filter((l) => l.trim()).map((l) => l.slice(3));
  } catch {
    return [];
  }
}
var UNCOMMITTED = (n) => `${n} session cost file(s) in .bets/effort/ aren't committed. Commit them with the work, or that cost stays on this machine only.`;
function byLines(sessions) {
  const entries = Object.entries(sessions);
  if (!entries.some(([, s]) => s.who !== void 0)) return "";
  const fmt3 = (key, none) => effortBy(entries, key).map((g) => `${g.name ?? none} ${usd3(g.cost_usd)} (${g.sessions} session${g.sessions === 1 ? "" : "s"})`).join(" \xB7 ");
  return `
By person: ${fmt3("who", "not recorded")}
By environment: ${fmt3("where", "not recorded")}`;
}
async function cmdClaim(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { session: { type: "string" }, who: { type: "string" } } });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets claim <id> [--session <id>] [--who name]"));
  const session = values.session ?? process.env.CLAUDE_CODE_SESSION_ID;
  if (!session) throw new UserError("No session id here. Run this inside a Claude Code session, or pass --session <id>.");
  if (bet.decided_at) throw new UserError(`${bet.id} is decided, so its effort is closed. Open a new bet for new work.`);
  if (bet.origin === "retro") throw new UserError(`${bet.id} is a retro bet: it measures work that already shipped.`);
  const r = await writeReceipt(store, bet, session, { who: values.who, claim: true });
  store.event("claim", bet.id, actor(store), { session, who: r.receipt.who, where: r.receipt.where, ...r.moved ? { from: r.moved } : {} });
  const e = r.receipt.effort[bet.id];
  const before = r.moved ? r.receipt.effort[r.moved] : null;
  console.log(`This session (${session.slice(0, 8)}) now counts toward ${bet.id}${r.moved ? ` from now on. Its earlier work stays with ${r.moved}${before ? ` (${usd3(before.cost_usd)})` : ""}` : `: ${e ? effortLine(totals({ [session]: e })) : "no calls yet"}`}.
Its cost is kept in ${relative(process.cwd(), r.path)}. Commit that file with the work (the aikyu-bets plugin stages it for you on each commit), or the cost stays on this machine.${r.receipt.who ? "" : "\nWho ran it isn't known here. Set AIKYU_BETS_WHO in this environment, or pass --who."}`);
}
async function cmdCapture(args) {
  const { values } = parseArgs({ args, options: { session: { type: "string" }, transcript: { type: "string" }, stage: { type: "boolean" }, hook: { type: "boolean" }, json: { type: "boolean" } } });
  if (values.hook) {
    try {
      await captureFromHook(!!values.stage);
    } catch {
    }
    return;
  }
  const store = Store.open();
  const session = values.session ?? process.env.CLAUDE_CODE_SESSION_ID;
  if (!session) throw new UserError("No session id here. Run this inside a Claude Code session, or pass --session <id>.");
  const r = await captureSession(store, session, values.transcript ?? null, !!values.stage);
  if (values.json) {
    console.log(JSON.stringify(r ? { bet: currentBet(r.receipt), file: relative(store.root, r.path), changed: r.changed, staged: r.staged, receipt: r.receipt } : { bet: null }, null, 2));
    return;
  }
  if (!r) {
    console.log(`This session (${session.slice(0, 8)}) has no calls in this repo yet, so there's nothing to record.`);
    return;
  }
  const bet = currentBet(r.receipt);
  const e = bet ? r.receipt.effort[bet] : null;
  const where = bet ? `${bet}, ${e ? effortLine(totals({ [session]: e })) : "no calls yet"}` : `not on any bet, ${usd3(spanCost(r.receipt))} in this repo so far`;
  console.log(`${relative(process.cwd(), r.path)}: ${where}${r.changed ? "" : " (unchanged)"}${r.staged ? ". Staged for the next commit." : "."}${bet ? "" : " Run `aikyu-bets claim <id>` if it is for a bet."}`);
}
async function captureSession(store, session, transcript, stage) {
  const { calls } = await sessionCalls(transcriptsDir(store.config()), session, transcript);
  const bet = betForSession(store, session, calls);
  if (!bet && !store.receipts().has(session) && !calls.some((c) => isUnder(c.cwd, store.repoPaths()))) return null;
  const r = await writeReceipt(store, bet, session, { transcript });
  let staged = false;
  if (stage) {
    try {
      execFileSync3("git", ["add", "--", relative(store.root, r.path)], { cwd: store.root, stdio: "ignore" });
      staged = true;
    } catch {
    }
  }
  return { ...r, staged };
}
async function captureFromHook(stage) {
  const input = JSON.parse(readFileSync3(0, "utf8"));
  const session = typeof input?.session_id === "string" ? input.session_id : null;
  if (!session) return;
  const store = Store.open(typeof input.cwd === "string" ? input.cwd : process.cwd());
  const r = await captureSession(store, session, typeof input.transcript_path === "string" ? input.transcript_path : null, stage);
  if (!r || !r.staged) return;
  const bet = currentBet(r.receipt);
  const e = bet ? r.receipt.effort[bet] : null;
  const what = bet ? `this session's agent cost toward bet ${bet} (${e ? usd3(e.cost_usd) : "$0"} so far)` : `this session's agent cost in this repo (${usd3(spanCost(r.receipt))} so far; it isn't on a bet)`;
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: `aikyu-bets staged ${relative(store.root, r.path)}: ${what}, so it is committed with this work and \`aikyu-bets history\` can count it after this session ends. It is meant to be committed; leave it in.` } }));
}
async function loadSessionCosts(store, root, pricing) {
  const paths = store ? store.repoPaths() : [root];
  const transcriptCalls = (await loadCalls(store)).calls.filter((c) => isUnder(c.cwd, paths));
  return sessionCosts(transcriptCalls, store ? store.receipts().values() : [], pricing, root, { who: whoAmI(), where: whereAmI() });
}
async function loadHistory(store, opts) {
  const root = store?.root ?? findRepoRoot();
  if (!root) throw new UserError("Run this inside a git repository.");
  const ref = opts.ref ?? defaultRef(root);
  const rev = resolveRef(root, ref);
  let commits;
  try {
    commits = readGit(root, rev, opts.since);
  } catch (e) {
    throw new UserError(`${e.message}. Pass --ref <branch> to name the branch features land on.`);
  }
  const { pricing } = loadPricing(store, PACKAGE_DIR);
  const sessions = await loadSessionCosts(store, root, pricing);
  const calls = sessions.flatMap((x) => x.calls).filter((c) => !opts.since || c.ts >= Date.parse(opts.since));
  const betBranches = /* @__PURE__ */ new Map();
  for (const b of store?.bets() ?? []) for (const br of b.links.branches) betBranches.set(br, [...betBranches.get(br) ?? [], b.id]);
  const git = (args) => execFileSync3("git", args, { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  const fastForwarded = /* @__PURE__ */ new Map();
  const firstCall = /* @__PURE__ */ new Map();
  for (const c of calls) if (c.branch && !NEVER_AUTO_BRANCHES.has(c.branch) && c.branch !== ref) firstCall.set(c.branch, Math.min(firstCall.get(c.branch) ?? Infinity, c.ts));
  for (const [branch, first] of firstCall) {
    try {
      const tip = [branch, `origin/${branch}`].find((r) => {
        try {
          git(["rev-parse", "--verify", "-q", `${r}^{commit}`]);
          return true;
        } catch {
          return false;
        }
      });
      if (!tip) continue;
      git(["merge-base", "--is-ancestor", tip, rev]);
      const own = git(["rev-list", `--since=${new Date(first).toISOString()}`, tip]).split("\n").filter(Boolean);
      if (own.length) fastForwarded.set(branch, new Set(own));
    } catch {
    }
  }
  const h = buildHistory(commits, calls, { ref, since: opts.since, pricing, idleGapMinutes: store?.config().idle_gap_minutes ?? 5, betBranches, fastForwarded });
  const lumps = sessions.filter((x) => x.source === "session record" && x.calls.some((c) => !opts.since || c.ts >= Date.parse(opts.since)));
  if (lumps.length) h.caveats.push(`${lumps.length} session(s) are counted from claude.ai's record: one total each, on the branch the session ended on. A session that worked on several branches or repos counts all of it there${lumps.some((x) => x.repos.length > 1) ? ` (${lumps.filter((x) => x.repos.length > 1).length} of them also worked in other repos)` : ""}.`);
  for (const u of h.units) {
    if (u.shipped_at || !u.branch || fastForwarded.has(u.branch)) continue;
    try {
      const stat = execFileSync3("git", ["diff", "--shortstat", `${rev}...${u.branch}`], { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString();
      const n = [...stat.matchAll(/(\d+) (?:insertions?|deletions?)/g)].reduce((t, m) => t + Number(m[1]), 0);
      u.lines_changed = n || null;
    } catch {
    }
  }
  return h;
}
async function retroFrom(store, ids, ref) {
  const h = await loadHistory(store, { since: null, ref });
  const units = ids.map((id) => {
    const u = h.units.find((x) => x.id === id || id.startsWith("commit:") && x.commits.some((c) => c.startsWith(id.slice(7))));
    if (!u) throw new UserError(`No history unit "${id}". Run \`aikyu-bets history\` to see them (ids look like branch:feat/x or commit:1a2b3c4).`);
    return u;
  });
  const taken = store.bets().filter((b) => b.retro?.units.some((x) => units.some((u) => u.id === x)));
  if (taken.length) throw new UserError(`Already in a retro bet: ${taken.map((b) => `${b.id} (${b.retro.units.join(", ")})`).join("; ")}. A unit's cost is counted once.`);
  const sessions = Object.assign({}, ...units.map((u) => u.effort.sessions));
  const est = units.filter((u) => u.estimate);
  const sum = (k) => Math.round(est.reduce((s, u) => s + u.estimate[k], 0) * 100) / 100;
  const lines = units.filter((u) => u.lines_changed !== null);
  const shippedDates = units.map((u) => u.shipped_at).filter((d) => !!d).sort();
  return {
    units: units.map((u) => u.id),
    sessions,
    first: totals(sessions).first,
    shipped_at: shippedDates.at(-1) ?? null,
    lines_changed: lines.length ? lines.reduce((s, u) => s + u.lines_changed, 0) : null,
    ai_marked: units.some((u) => u.ai_marked),
    estimate: est.length ? { cost_usd: sum("cost_usd"), low_usd: sum("low_usd"), high_usd: sum("high_usd"), basis: est.map((u) => `${u.id}: ${u.estimate.basis}`).join("; ") } : null
  };
}
async function cmdHistory(args) {
  const { values } = parseArgs({ args, options: { since: { type: "string" }, days: { type: "string" }, ref: { type: "string" }, json: { type: "boolean" }, limit: { type: "string" }, all: { type: "boolean" } } });
  let store = null;
  try {
    store = Store.open();
  } catch {
  }
  const since = date(values.since, "since") ?? addDays(todayStr(), -(num3(values.days, "days") ?? 180));
  const h = await loadHistory(store, { since, ref: values.ref });
  if (values.json) {
    console.log(JSON.stringify(h, null, 2));
    return;
  }
  const shown = values.all ? h.units : h.units.filter((u) => u.effort.calls > 0 || u.estimate || (u.lines_changed ?? 0) >= 50);
  const limit = num3(values.limit, "limit") ?? 40;
  console.log(`What already shipped on ${h.ref} since ${since}, and what the agent spent on it (API-equivalent)
`);
  if (!shown.length) console.log("Nothing found. Try --days 365, --ref <branch>, or --all.");
  else console.log(table(["unit", "shipped", "title", "lines", "AI", "agent cost", "bet"], shown.slice(0, limit).map((u) => [
    u.id.length > 34 ? u.id.slice(0, 33) + "\u2026" : u.id,
    u.shipped_at ?? "not merged",
    u.title.length > 40 ? u.title.slice(0, 39) + "\u2026" : u.title,
    u.lines_changed ?? "-",
    u.ai_marked ? "yes" : "",
    u.effort.calls ? usd3(u.effort.cost_usd) + (u.effort.unpriced_models.length ? "+?" : "") + (u.effort.method.includes("between") ? " *" : "") : u.estimate ? `~${usd3(u.estimate.cost_usd)}` : "unknown",
    u.bets.join(", ") || (h.units.length ? "" : "")
  ])));
  if (shown.length > limit) console.log(`... and ${shown.length - limit} more (--limit to show them)`);
  const t = h.totals;
  console.log(`
${t.measured} unit(s) measured: ${usd3(t.measured_usd)}.${t.estimated ? ` ${t.estimated} estimated: ~${usd3(t.estimated_usd)} (range ${usd3(t.estimated_low_usd)} to ${usd3(t.estimated_high_usd)}).` : ""} ${t.unknown} unknown.`);
  if (shown.some((u) => u.effort.method.includes("between"))) console.log("* includes calls made on the default branch before this commit (between commits).");
  if (h.rate) console.log(`Your rate in this repo: $${h.rate.usd_per_line}/changed line (median of ${h.rate.basis_units} measured units; middle half ${"$"}${h.rate.low} to ${"$"}${h.rate.high}).`);
  for (const c of h.caveats) console.log(`- ${c}`);
  console.log(`
To review a shipped feature: group its units, then
  aikyu-bets open --retro --from <unit> [--from <unit> ...] --title ... --hypothesis "what it was meant to do" --metric ... --threshold ... --kill-at ... --guardrail ... --limit ...
In Claude Code, say "backfill bets for this repo" and the skill groups units into features with you.`);
}
async function cmdSessions(args) {
  const { values } = parseArgs({ args, options: { days: { type: "string" }, json: { type: "boolean" }, limit: { type: "string" } } });
  let store = null;
  try {
    store = Store.open();
  } catch {
  }
  const root = store?.root ?? findRepoRoot();
  if (!root) throw new UserError("Run this inside a git repository.");
  const { pricing } = loadPricing(store, PACKAGE_DIR);
  const days2 = num3(values.days, "days");
  const since = days2 === void 0 ? null : addDays(todayStr(), -days2);
  const all = (await loadSessionCosts(store, root, pricing)).filter((x) => !since || (x.last ?? "") >= since);
  if (values.json) {
    console.log(JSON.stringify(all.map(({ calls: _c, ...x }) => x), null, 2));
    return;
  }
  const limit = num3(values.limit, "limit") ?? 60;
  console.log(`Claude Code sessions that worked in this repo${since ? ` since ${since}` : ""}, and what each cost (API-equivalent)
`);
  if (!all.length) console.log("None found. Sessions on this machine are read from their transcripts; cloud sessions from .bets/effort/ (written at each commit by the aikyu-bets plugin, or by import-sessions).");
  else console.log(table(["last active", "cost", "from", "who", "where", "branch", "session"], all.slice(0, limit).map((x) => [
    (x.last ?? "").slice(0, 10),
    usd3(x.cost_usd) + (x.repos.length > 1 ? "*" : ""),
    x.source,
    x.who ?? "unknown",
    x.where ?? "",
    (x.branches.at(-1) ?? "-").slice(0, 34),
    x.title ? x.title.length > 44 ? x.title.slice(0, 43) + "\u2026" : x.title : x.key.slice(0, 20)
  ])));
  if (all.length > limit) console.log(`... and ${all.length - limit} more (--limit to show them)`);
  const total = all.reduce((t, x) => t + x.cost_usd, 0);
  const by = (src) => all.filter((x) => x.source === src).length;
  console.log(`
${all.length} session(s): ${usd3(total)}. From transcripts: ${by("transcript")}; from cost files: ${by("cost file")}; from claude.ai session records: ${by("session record")}.`);
  const shared = all.filter((x) => x.repos.length > 1);
  if (shared.length) console.log(sharedNote(shared.length, shared.reduce((t, x) => t + x.cost_usd, 0)));
  console.log("- Each session is counted once, from whichever source has the most cost. A session record covers every repo the session touched.");
  console.log(`- Cloud sessions from before the plugin recorded them aren't here until imported. In Claude Code, say "import my cloud sessions for this repo".`);
}
function sharedNote(n, cost) {
  return `* ${n} session(s) also worked in other repos: ${usd3(cost)} of the total is their whole cost, not this repo's share. claude.ai doesn't split a session's cost by repo.`;
}
function repoSlug(root) {
  try {
    const url = execFileSync3("git", ["remote", "get-url", "origin"], { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    const m = url.replace(/\.git$/, "").match(/[/:]([^/:]+)\/([^/:]+)$/);
    return m ? `${m[1]}/${m[2]}`.toLowerCase() : null;
  } catch {
    return null;
  }
}
function importItemProblems(v, i) {
  const at = `item ${i}`;
  if (typeof v !== "object" || v === null) return [`${at} is not an object`];
  const o = v;
  const p = [];
  if (typeof o.cloud_session !== "string" || !/^(session|cse)_/.test(o.cloud_session)) p.push(`${at}: cloud_session must be a claude.ai session id (session_\u2026)`);
  for (const k of ["created_at", "updated_at"]) if (typeof o[k] !== "string" || Number.isNaN(Date.parse(o[k]))) p.push(`${at}: ${k} must be an ISO time`);
  if (!Array.isArray(o.repos) || !o.repos.every((r) => typeof r === "string")) p.push(`${at}: repos must be a list of owner/name`);
  const u = o.usage;
  if (typeof u !== "object" || u === null) p.push(`${at}: usage is missing`);
  else for (const k of ["cost_usd", "input_tokens", "output_tokens", "cache_write_tokens", "cache_read_tokens"]) if (typeof u[k] !== "number" || !Number.isFinite(u[k]) || u[k] < 0) p.push(`${at}: usage.${k} must be a number >= 0`);
  for (const k of ["transcript_session", "title", "branch", "model", "environment_kind"]) if (o[k] !== void 0 && o[k] !== null && typeof o[k] !== "string") p.push(`${at}: ${k} must be a string or null`);
  return p;
}
async function cmdImportSessions(args) {
  const { values } = parseArgs({ args, options: { file: { type: "string" }, who: { type: "string" }, repo: { type: "string" }, "dry-run": { type: "boolean" }, "no-titles": { type: "boolean" } } });
  const store = Store.open();
  const slug2 = (values.repo ?? repoSlug(store.root))?.toLowerCase() ?? null;
  if (!values.file) {
    console.log(`Usage: aikyu-bets import-sessions --file sessions.json [--who name] [--repo owner/name] [--no-titles] [--dry-run]
This repo: ${slug2 ?? "unknown (no origin remote; pass --repo owner/name)"}
The file is a JSON list, one item per claude.ai session, read with the claude-code-remote tools (get_session):
  {"cloud_session": "session_\u2026", "transcript_session": null, "title": "\u2026", "created_at": "\u2026", "updated_at": "\u2026",
   "environment_kind": "anthropic_cloud", "repos": ["owner/name"], "branch": "claude/\u2026", "model": "\u2026",
   "usage": {"cost_usd": 0, "input_tokens": 0, "output_tokens": 0, "cache_write_tokens": 0, "cache_read_tokens": 0}}
In Claude Code, say "import my cloud sessions for this repo" and the skill reads them for you.`);
    return;
  }
  if (!slug2) throw new UserError("This repo has no origin remote, so imported sessions can't be matched to it. Pass --repo owner/name.");
  let items;
  try {
    items = JSON.parse(readFileSync3(values.file, "utf8"));
  } catch (e) {
    throw new UserError(`Could not read ${values.file}: ${e.message.split("\n")[0]}`);
  }
  if (!Array.isArray(items)) throw new UserError(`${values.file} must hold a JSON list.`);
  const problems = items.flatMap((v, i) => importItemProblems(v, i));
  if (problems.length) throw new UserError(`${values.file} has problems; nothing was imported:
  ${problems.join("\n  ")}`);
  const receipts = [...store.receipts().values()];
  const rows = [];
  const skipped = [];
  let written = 0, total = 0, shared = 0, sharedCost = 0;
  for (const it of items) {
    const cloud = cloudId(it.cloud_session);
    if (!it.repos.some((r) => r.toLowerCase() === slug2)) {
      skipped.push(`${it.title ?? cloud} (${it.repos.join(", ") || "no repo"})`);
      continue;
    }
    const record = {
      read_at: nowIso(),
      title: values["no-titles"] ? null : it.title ?? null,
      branch: it.branch ?? null,
      from: new Date(it.created_at).toISOString(),
      to: new Date(it.updated_at).toISOString(),
      model: it.model ?? null,
      cost_usd: it.usage.cost_usd,
      input_tokens: it.usage.input_tokens,
      output_tokens: it.usage.output_tokens,
      cache_write_tokens: it.usage.cache_write_tokens,
      cache_read_tokens: it.usage.cache_read_tokens,
      repos: it.repos
    };
    const prev = receipts.find((r) => r.cloud_session === cloud || it.transcript_session && r.session === it.transcript_session || r.session === cloud);
    const keep = prev?.record && prev.record.cost_usd > record.cost_usd;
    const receipt = prev ? { ...prev, cloud_session: cloud, record: keep ? prev.record : record, updated_at: nowIso() } : {
      version: 3,
      session: it.transcript_session ?? cloud,
      cloud_session: cloud,
      who: values.who ?? whoAmI(),
      where: it.environment_kind === "bridge" ? "local" : "cloud",
      branch: it.branch ?? null,
      updated_at: nowIso(),
      claims: [],
      effort: {},
      spans: [],
      record
    };
    let changed = true;
    if (!values["dry-run"]) changed = store.saveReceipt(receipt).changed;
    if (changed) written++;
    total += receipt.record.cost_usd;
    const isShared = (receipt.record.repos?.length ?? 0) > 1;
    if (isShared) {
      shared++;
      sharedCost += receipt.record.cost_usd;
    }
    rows.push([record.to.slice(0, 10), usd3(receipt.record.cost_usd) + (isShared ? "*" : ""), receipt.where, (record.branch ?? "-").slice(0, 34), (record.title ?? cloud).slice(0, 44), prev ? "updated" : "new"]);
  }
  if (rows.length) console.log(table(["last active", "cost", "where", "branch", "session", "file"], rows));
  console.log(`
${rows.length} session(s) for ${slug2}: ${usd3(total)} as claude.ai recorded it.${values["dry-run"] ? " Dry run: nothing written." : ` ${written} cost file(s) written in ${relative(process.cwd(), store.receiptsDir()) || "."}; commit them.`}`);
  if (shared) console.log(sharedNote(shared, sharedCost));
  if (skipped.length) console.log(`Skipped ${skipped.length} session(s) for other repos: ${skipped.slice(0, 10).join("; ")}${skipped.length > 10 ? "; \u2026" : ""}`);
  console.log("`aikyu-bets sessions` lists every session with its cost; `aikyu-bets history` puts them against what shipped.");
}
function cmdInit(args) {
  const { values } = parseArgs({ args, options: { owner: { type: "string" }, force: { type: "boolean" } } });
  const root = findRepoRoot() ?? process.cwd();
  const store = new Store(root);
  if (store.initialized && !values.force) throw new UserError(`.bets/ already exists in ${root}. Nothing to do.`);
  mkdirSync3(join3(store.dir, "bets"), { recursive: true });
  mkdirSync3(join3(store.dir, "reviews"), { recursive: true });
  const owner = values.owner ?? actor(null);
  const cfg = readFileSync3(join3(PACKAGE_DIR, "templates", "config.yaml"), "utf8").replace("owner: null", `owner: ${JSON.stringify(owner)}`);
  const write = (name, content) => {
    if (!existsSync3(join3(store.dir, name))) writeFileSync3(join3(store.dir, name), content);
  };
  write("config.yaml", cfg);
  write("policy.yaml", readFileSync3(join3(PACKAGE_DIR, "templates", "policy.yaml"), "utf8"));
  write(".gitattributes", GITATTRIBUTES);
  if (!existsSync3(join3(store.dir, "pricing.yaml"))) copyFileSync(join3(PACKAGE_DIR, "templates", "pricing.example.yaml"), join3(store.dir, "pricing.yaml"));
  store.event("init", null, owner);
  console.log(`Created ${relative(process.cwd(), store.dir) || ".bets"}/ in ${root}
  config.yaml   owner, adapter, idle gap
  policy.yaml   what must never be tested (edit this)
  pricing.yaml  model prices for cost; check them against the provider's current price page
  .gitattributes  lets git merge events.jsonl when several people or sessions add to it

Commit .bets/ with your code. Secrets never go in it.
Next: open a bet before you build. In Claude Code, say "open a bet for <feature>".`);
}
async function cmdOpen(args) {
  const { values } = parseArgs({
    args,
    options: {
      id: { type: "string" },
      title: { type: "string" },
      description: { type: "string" },
      hypothesis: { type: "string" },
      metric: { type: "string" },
      kind: { type: "string" },
      event: { type: "string" },
      "denominator-event": { type: "string" },
      query: { type: "string" },
      direction: { type: "string" },
      threshold: { type: "string" },
      "kill-at": { type: "string" },
      kill: { type: "string" },
      guardrail: { type: "string" },
      "guardrail-kind": { type: "string" },
      "guardrail-event": { type: "string" },
      "guardrail-denominator-event": { type: "string" },
      "guardrail-query": { type: "string" },
      "guardrail-direction": { type: "string" },
      limit: { type: "string" },
      tolerance: { type: "string" },
      review: { type: "string" },
      window: { type: "string" },
      p: { type: "string" },
      branch: { type: "string", multiple: true },
      "no-branch": { type: "boolean" },
      owner: { type: "string" },
      "policy-ok": { type: "string" },
      "policy-applies": { type: "string" },
      "effort-from": { type: "string" },
      follows: { type: "string" },
      retro: { type: "boolean" },
      from: { type: "string", multiple: true },
      shipped: { type: "string" },
      ref: { type: "string" },
      why: { type: "string" },
      evidence: { type: "string" },
      riskiest: { type: "string" },
      premortem: { type: "string" },
      sharpened: { type: "boolean" },
      challenge: { type: "string", multiple: true },
      stage: { type: "string" },
      control: { type: "string" },
      budget: { type: "string" },
      cpa: { type: "string" },
      "agent-budget": { type: "string" }
    }
  });
  const retro = !!values.retro;
  const demand = oneOf(values.stage ?? "build", STAGES, "stage") === "demand";
  const agentBudget = num3(values["agent-budget"], "agent-budget") ?? null;
  if (agentBudget !== null && !(agentBudget > 0)) throw new UserError("--agent-budget must be above 0: what the feature is worth in agent spend, in USD.");
  if (agentBudget !== null && retro) throw new UserError("A retro bet has no agent budget: its work was done before the bet. Drop --agent-budget.");
  if (demand && retro) throw new UserError("A demand test runs before anything is built, so it can't be a retro bet.");
  if (!demand && (values.control || values.budget || values.cpa)) throw new UserError("--control, --budget and --cpa are for demand tests: add --stage demand.");
  if (demand && (values.metric || values.guardrail || values.limit || values.tolerance || values.kind || values.direction)) throw new UserError(`A demand test's metric and guardrail are fixed: ${DEMAND_METRIC} (the feature ads' signups per dollar \xF7 the control's), and ${DEMAND_GUARDRAIL} (the budget). Drop --metric, --guardrail, --limit, --tolerance, --kind and --direction.`);
  if (!retro && (values.from || values.shipped)) throw new UserError("--from and --shipped are for retro bets: add --retro.");
  if (retro && values.p) throw new UserError("A retro bet has no prediction: the feature has shipped, so the outcome may already be visible. Drop --p.");
  const why = values.why?.trim();
  if (!retro && !why) throw new UserError(`--why is required: one sentence, in your own words, on why you believe this will work. Not what it does; why it matters to the people it's for. (The AI never writes this part.)`);
  const evidence = oneOf(values.evidence, EVIDENCE, "evidence");
  if (why && !evidence) throw new UserError(`--evidence observed|assumed is required with --why: is your reason something you've seen users do or ask for (observed), or something you believe (assumed)? Both are fine; the track record will show which kind holds up.`);
  if (!why && (evidence || values.riskiest || values.premortem || values.sharpened || values.challenge)) throw new UserError("--evidence, --riskiest, --premortem, --sharpened and --challenge go with --why.");
  const challenges = (values.challenge ?? []).map((c) => c.trim()).filter(Boolean);
  if (challenges.length > 5) throw new UserError("At most 5 --challenge entries: keep the ones that changed your mind or that you chose to ignore.");
  if (retro && values.branch) throw new UserError("A retro bet takes its effort from history units, not branches. Use --from branch:<name> (see `aikyu-bets history`).");
  const store = Store.open();
  const cfg = store.config();
  const policy = store.policy();
  const title = need(values.title, "--title is required: what are you building, in a few words?");
  const id = values.id ?? slug(title);
  if (store.hasBet(id)) throw new UserError(`A bet called "${id}" already exists. Pass --id to choose another.`);
  const hypothesis = need(values.hypothesis, `--hypothesis is required: "We believe <change> will cause <result> for <users>."`);
  const metric2 = demand ? DEMAND_METRIC : need(values.metric, "--metric is required: the one number that decides the bet (e.g. thank_you_rate_7d).");
  const direction = oneOf(values.direction ?? "increase", ["increase", "decrease"], "direction");
  const threshold = need(num3(values.threshold, "threshold"), demand ? "--threshold is required: the lift over the control that counts as a win, e.g. 2 for twice the signups per dollar." : "--threshold is required: what value of the metric counts as a win?");
  if (demand && threshold <= 1) throw new UserError("A demand test's --threshold is a lift over the control, so it must be above 1 (e.g. 2 = twice the signups per dollar).");
  const killAt = demand ? num3(values["kill-at"], "kill-at") ?? 1 : need(num3(values["kill-at"], "kill-at"), `--kill-at is required: the value of ${metric2} at which you'd remove the feature.`);
  const budget = demand ? need(num3(values.budget, "budget"), "--budget is required for a demand test: the total ad spend for both arms, fixed before the ads run. `aikyu-bets budget --cpa <your cost per signup>` helps pick it.") : void 0;
  if (budget !== void 0 && !(budget > 0)) throw new UserError("--budget must be above 0.");
  const control = demand ? need(values.control?.trim() || void 0, "--control is required: what the control ad says (your current pitch), so the feature has something to beat.") : void 0;
  const cpa = num3(values.cpa, "cpa");
  if (cpa !== void 0 && !(cpa > 0)) throw new UserError("--cpa must be above 0: what one signup costs today with your current ads.");
  const guardrail = demand ? DEMAND_GUARDRAIL : need(values.guardrail, "--guardrail is required: a metric that must not get worse.");
  const limit = demand ? Math.round(budget * 1.1 * 100) / 100 : num3(values.limit, "limit");
  const tolerance = demand ? void 0 : num3(values.tolerance, "tolerance");
  if (limit === void 0 && tolerance === void 0) throw new UserError("Give the guardrail a --limit (absolute bound) or a --tolerance (e.g. 0.1 = may not get more than 10% worse than baseline).");
  const window = num3(values.window, "window") ?? (demand ? 7 : cfg.default_window_days);
  const review = retro ? date(values.review, "review") ?? todayStr() : need(date(values.review, "review"), `--review YYYY-MM-DD is required: when will you read the result? Allow the ${window}-day window after launch.`);
  const p = retro ? null : need(num3(values.p, "p"), "--p is required: your probability it hits, from 0.05 to 0.95.");
  if (p !== null && (p < 0.05 || p > 0.95)) throw new UserError("--p must be between 0.05 and 0.95. Nobody is 0% or 100% sure.");
  if (!retro && review <= todayStr()) throw new UserError(`--review must be in the future (got ${review}).`);
  if (retro && review < todayStr()) throw new UserError(`--review can't be in the past (got ${review}). Today is fine: a retro bet can be reviewed straight away.`);
  const from = retro ? await retroFrom(store, need(values.from, "--from is required with --retro: one or more units from `aikyu-bets history`, e.g. --from branch:feat/search --from commit:1a2b3c4."), values.ref) : null;
  const shipped = retro ? date(values.shipped, "shipped") ?? from.shipped_at : null;
  if (retro && !shipped) throw new UserError("None of these units has landed on the default branch yet. Pass --shipped YYYY-MM-DD, or open a normal bet instead (it isn't shipped, so it can still be a forecast).");
  const owner = values.owner ?? actor(store);
  const at = nowIso();
  const split = (s) => s ? s.split(",").map((x) => x.trim()).filter(Boolean) : [];
  const pol = checkPolicy(policy, split(values["policy-ok"]), split(values["policy-applies"]), owner, at);
  if (pol.applies.length) {
    store.event("open_refused", id, owner, { rules: pol.applies.map((r) => r.id) });
    throw new UserError(`This bet can't open. You confirmed it touches a rule in policy.yaml:
${pol.applies.map((r) => `  ${r.id}: "${r.rule}"`).join("\n")}`);
  }
  if (pol.unconfirmed.length) {
    throw new UserError(`Confirm each never-test rule doesn't apply before opening:
${pol.unconfirmed.map((r) => `  ${r.id}: "${r.rule}"`).join("\n")}
Then pass --policy-ok ${pol.unconfirmed.map((r) => r.id).join(",")} (or --policy-applies <id> if one does).`);
  }
  let branches = values.branch ?? [];
  if (!retro && !branches.length && !values["no-branch"]) {
    const b = currentBranch(store.root);
    if (b && !NEVER_AUTO_BRANCHES.has(b)) branches = [b];
  }
  const blocked = branches.filter((b) => NEVER_AUTO_BRANCHES.has(b));
  if (blocked.length) throw new UserError(`Can't link ${blocked.join(", ")}: effort on main branches is never auto-attributed. Use a feature branch, or link sessions with \`aikyu-bets link ${id} --session <id>\`.`);
  const killDir = direction === "increase" ? "below" : "above";
  const bet = {
    id,
    title,
    ...values.description ? { description: values.description } : {},
    owner,
    created_at: at,
    status: retro ? "live" : "open",
    origin: retro ? "retro" : "forward",
    stage: demand ? "demand" : "build",
    agent_budget_usd: agentBudget,
    demand: demand ? {
      control,
      budget_usd: budget,
      readings: [],
      plan: cpa !== void 0 ? { control_cpa: cpa, detectable_lift: detectableLift({ control_cpa: cpa, total_usd: budget, bar: threshold }) } : null
    } : null,
    retro: retro ? { units: from.units, shipped_at: shipped, lines_changed: from.lines_changed, ai_marked: from.ai_marked, estimate: from.estimate } : null,
    hypothesis,
    reasoning: why ? { why, evidence, riskiest_assumption: values.riskiest?.trim() || null, premortem: values.premortem?.trim() || null, sharpened: !!values.sharpened, ai_challenges: challenges } : null,
    primary_metric: {
      name: metric2,
      kind: demand ? "custom" : oneOf(values.kind ?? "rate", ["rate", "count", "mean", "custom"], "kind"),
      ...values.event ? { event: values.event } : {},
      ...values["denominator-event"] ? { denominator_event: values["denominator-event"] } : {},
      ...values.query ? { query: values.query } : {},
      direction,
      threshold,
      kill_threshold: killAt
    },
    guardrail: {
      name: guardrail,
      kind: demand ? "custom" : oneOf(values["guardrail-kind"] ?? "rate", ["rate", "count", "mean", "custom"], "guardrail-kind"),
      ...values["guardrail-event"] ? { event: values["guardrail-event"] } : {},
      ...values["guardrail-denominator-event"] ? { denominator_event: values["guardrail-denominator-event"] } : {},
      ...values["guardrail-query"] ? { query: values["guardrail-query"] } : {},
      direction: oneOf(values["guardrail-direction"] ?? "decrease", ["increase", "decrease"], "guardrail-direction"),
      ...limit !== void 0 ? { limit } : {},
      ...tolerance !== void 0 ? { tolerance } : {}
    },
    window_days: window,
    review_date: review,
    kill_rule: values.kill ?? (demand ? `Don't build it if the feature ads bring signups at below ${killAt}\xD7 the control's rate per dollar once the $${budget} budget is spent.` : `Remove if ${metric2} is ${killDir} ${killAt} after ${window} days with n >= ${policy.min_sample}.`),
    prediction: p,
    ai_prediction: null,
    links: { branches, sessions: [], flag: null, experiment: null, follows: values.follows ?? null },
    effort_from: retro ? from.first ?? `${shipped}T00:00:00.000Z` : values["effort-from"] ? `${date(values["effort-from"], "effort-from")}T00:00:00.000Z` : at,
    live_at: retro ? shipped : null,
    policy_confirmations: pol.confirmations,
    sensitive_areas: sensitiveMatches(policy, title, values.description, hypothesis),
    extends: 0,
    evidence: [],
    effort: retro ? { updated_at: at, sessions: from.sessions } : { updated_at: null, sessions: {} },
    reviews: [],
    decision: null,
    decided_at: null,
    feature_record: null
  };
  validateBet(JSON.parse(JSON.stringify(bet)), `bet ${id}`);
  store.saveBet(bet);
  const sessionNow = !retro ? process.env.CLAUDE_CODE_SESSION_ID : void 0;
  const claim = sessionNow ? await writeReceipt(store, bet, sessionNow, { claim: true }) : null;
  const claimNote = [
    ...claim ? [`This session counts toward it${claim.moved ? ` from now on; its earlier work stays with ${claim.moved}` : ""}. Its cost is kept in ${relative(process.cwd(), claim.path)}: commit that file with the work.`] : [],
    ...retro ? [] : [agentBudget !== null ? `Agent budget: $${agentBudget.toFixed(2)}. \`show\` and \`status\` track spend against it; past 2\xD7 it, they say stop and decide.` : `No agent budget. Next time, \`aikyu-bets anchor "<idea>"\` shows what past work cost, then pass --agent-budget USD.`]
  ].join("\n");
  store.event("open", id, owner, { prediction: p, branches, origin: bet.origin, ...demand ? { stage: "demand", budget_usd: budget } : {}, evidence: evidence ?? null, sharpened: !!values.sharpened, ...retro ? { units: from.units } : {}, policy_confirmations: pol.confirmations.map((c) => c.rule) });
  if (retro) {
    const t = totals(bet.effort.sessions);
    const e = bet.retro.estimate;
    console.log(`Opened retro bet ${id} for work shipped ${shipped} (${from.units.join(", ")}). Review ${review}.
Win: ${metric2} ${direction === "increase" ? ">=" : "<="} ${threshold}. Kill: ${direction === "increase" ? "below" : "above"} ${killAt}.
Measured agent effort: ${effortLine(t)}${e ? `
Estimated, older work with no transcripts: ${usd3(e.cost_usd)} (range ${usd3(e.low_usd)} to ${usd3(e.high_usd)}). Kept apart from measured cost.` : ""}
No prediction: retro bets never count toward calibration. Record a reading, then \`aikyu-bets review ${id}\`.`);
    return;
  }
  if (demand) {
    const pl = bet.demand.plan;
    console.log(`Opened demand test ${id} (review ${review}). Prediction ${Math.round(p * 100)}%.
Win: the feature ads bring at least ${threshold}\xD7 the control's signups per dollar, and the 95% interval clears 1\xD7. Don't build: below ${killAt}\xD7.
Budget: $${budget} for both arms, split evenly, fixed now. Control: "${control}".${pl ? `
At $${pl.control_cpa} per signup today, $${budget} catches a real lift of ${pl.detectable_lift === null ? "no size under 20\xD7: raise the budget or lower the bar" : `about ${pl.detectable_lift}\xD7 or more`} 80% of the time. A real lift right at your ${threshold}\xD7 bar reads as a hit only about half the time.` : `
Pass --cpa next time, or run \`aikyu-bets budget --cpa <cost per signup> --bar ${threshold}\`, to see what this budget can catch.`}
Tag every link with utm_campaign=bet-${id}. Put all the feature ad versions in one arm, and judge them together.
When the ads go out: \`aikyu-bets live ${id}\`. When they finish: \`aikyu-bets demand ${id} --feature-signups N --feature-spend USD --control-signups N --control-spend USD\`.`);
    if (claimNote) console.log(claimNote);
    return;
  }
  console.log(`Opened bet ${id} (review ${review}).${branches.length ? ` Branch ${branches.join(", ")} is linked.` : " No branch linked yet."}
Prediction ${Math.round(p * 100)}%. Win: ${metric2} ${direction === "increase" ? ">=" : "<="} ${threshold}. Kill: ${killDir} ${killAt}.
Guardrail: ${guardrail} ${limit !== void 0 ? `stays ${bet.guardrail.direction === "decrease" ? "at or below" : "at or above"} ${limit}` : ""}${limit !== void 0 && tolerance !== void 0 ? " and " : ""}${tolerance !== void 0 ? `moves no more than ${tolerance * 100}% the wrong way` : ""}.`);
  if (claimNote) console.log(claimNote);
  if (bet.sensitive_areas.length) console.log(`Sensitive area(s): ${bet.sensitive_areas.join(", ")}. Take extra care with who sees this and what you measure.`);
  const alike = similarBets([title, hypothesis, why ?? ""].join(" "), store.bets()).filter((m) => m.bet.id !== id && m.bet.decision && m.bet.decision.value !== "keep").slice(0, 3);
  if (alike.length) console.log(`Looks like earlier bets: ${alike.map((m) => `${m.bet.id} (${m.bet.decision.value}: "${m.bet.decision.why}")`).join("; ")}. Worth asking what's different this time.`);
}
function overdue(b, today2) {
  return !b.decision && b.status !== "draft" && today2 > addDays(b.review_date, 7);
}
function due(b, today2) {
  return !b.decision && (b.status === "live" || b.status === "in_review") && today2 >= b.review_date;
}
function cmdList(args) {
  const { values } = parseArgs({ args, options: { status: { type: "string" }, overdue: { type: "boolean" }, json: { type: "boolean" } } });
  const status = oneOf(values.status, STATUSES, "status");
  const store = Store.open();
  const today2 = todayStr();
  const bets = store.bets().filter((b) => (!status || b.status === status) && (!values.overdue || overdue(b, today2)));
  if (values.json) {
    console.log(JSON.stringify(bets.map((b) => ({ id: b.id, title: b.title, status: b.status, origin: b.origin, owner: b.owner, review_date: b.review_date, prediction: b.prediction, record: b.feature_record?.file ?? null, outcome: b.reviews.at(-1)?.outcome ?? null, decision: b.decision?.value ?? null, due: due(b, today2), overdue: overdue(b, today2) })), null, 2));
    return;
  }
  if (!bets.length) {
    console.log("No bets yet. Open one before you build: aikyu-bets open --help");
    return;
  }
  console.log(table(["id", "status", "review", "p", "outcome", "decision", "cost", "record", "owner"], bets.map((b) => [
    b.id,
    b.status + (overdue(b, today2) ? " (overdue)" : due(b, today2) ? " (due)" : ""),
    b.review_date,
    b.origin === "retro" ? "retro" : pct(b.prediction),
    b.reviews.at(-1)?.outcome ?? "-",
    b.decision?.value ?? "-",
    usd3(totals(b.effort.sessions).cost_usd),
    b.feature_record ? "yes" : b.status === "open" || b.status === "draft" ? "-" : "missing",
    b.owner
  ])));
}
async function cmdShow(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { json: { type: "boolean" }, "no-refresh": { type: "boolean" } } });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets show <id>"));
  const t = values["no-refresh"] ? totals(bet.effort.sessions) : await refreshEffort(store, bet);
  if (values.json) {
    console.log(JSON.stringify({ ...bet, ai_prediction: aiView(bet), effort_totals: t }, null, 2));
    return;
  }
  const pm = bet.primary_metric, g = bet.guardrail;
  console.log(`${bet.title}  [${bet.id}]  ${bet.status}${overdue(bet, todayStr()) ? " (overdue)" : ""}
Owner ${bet.owner} \xB7 opened ${bet.created_at.slice(0, 10)} \xB7 live ${bet.live_at ?? "not yet"} \xB7 review ${bet.review_date} \xB7 ${bet.origin === "retro" ? `retro bet (shipped ${bet.retro?.shipped_at}, from ${bet.retro?.units.join(", ")}), no prediction` : `prediction ${pct(bet.prediction)}`}
AI prediction: ${!bet.ai_prediction ? "none" : aiRevealed(bet) ? `${pct(bet.ai_prediction.p)} (${bet.ai_prediction.model})` : `sealed until review (${bet.ai_prediction.model})`}

Hypothesis: ${bet.hypothesis.trim()}${bet.reasoning ? `
Why (${bet.reasoning.evidence}${bet.reasoning.sharpened ? ", sharpened" : ""}): ${bet.reasoning.why}${bet.reasoning.riskiest_assumption ? `
Riskiest assumption: ${bet.reasoning.riskiest_assumption}` : ""}${bet.reasoning.premortem ? `
Pre-mortem: ${bet.reasoning.premortem}` : ""}` : ""}
Decides it: ${pm.name} (${pm.kind}) ${pm.direction === "increase" ? ">=" : "<="} ${pm.threshold} within ${bet.window_days} days
Kill rule:  ${bet.kill_rule}
Guardrail:  ${g.name} (good direction: ${g.direction})${g.limit != null ? ` limit ${g.limit}` : ""}${g.tolerance != null ? ` tolerance ${g.tolerance * 100}%` : ""}
Links:      branches ${bet.links.branches.join(", ") || "none"}${bet.links.sessions.length ? ` \xB7 sessions ${bet.links.sessions.length}` : ""}${bet.links.flag ? ` \xB7 flag ${bet.links.flag}` : ""}${bet.links.experiment ? ` \xB7 experiment ${bet.links.experiment}` : ""}${bet.links.follows ? ` \xB7 follows ${bet.links.follows}` : ""}

${bet.demand ? demandLines(bet) + "\n" : ""}Agent effort: ${effortLine(t)}${bet.agent_budget_usd ? `
${budgetLine(t.cost_usd, bet.agent_budget_usd)}` : ""}${byLines(bet.effort.sessions)}${bet.retro?.estimate ? `
Estimated, older work with no transcripts: ${usd3(bet.retro.estimate.cost_usd)} (range ${usd3(bet.retro.estimate.low_usd)} to ${usd3(bet.retro.estimate.high_usd)}). ${bet.retro.estimate.basis}` : ""}
${bet.evidence.length ? "\nEvidence:\n" + bet.evidence.map((e) => e.note !== void 0 ? `  note (${e.fetched_at.slice(0, 10)}): ${e.note}` : `  ${e.metric} = ${e.value} (baseline ${e.baseline ?? "-"}, n=${e.n ?? "?"}, ${e.method}, ${e.source})`).join("\n") : "\nNo evidence yet."}
${bet.reviews.length ? `
Latest review (${bet.reviews.at(-1).at.slice(0, 10)}): ${bet.reviews.at(-1).outcome}, recommends ${bet.reviews.at(-1).recommendation ?? "waiting"} \xB7 ${bet.reviews.at(-1).file}` : ""}${bet.decision ? `
Decision: ${bet.decision.value} by ${bet.decision.by} on ${bet.decision.at.slice(0, 10)}: "${bet.decision.why}"${bet.decision.reasoning_held ? ` (reason held: ${bet.decision.reasoning_held})` : ""}` : ""}
${bet.stage === "demand" ? "Feature record: not needed (a demand test builds nothing)" : `Feature record: ${bet.feature_record ? `${bet.feature_record.file} (${bet.feature_record.updated_at.slice(0, 10)})` : `none yet (aikyu-bets doc ${bet.id})`}`}`);
}
function demandLines(bet) {
  const d = bet.demand;
  const r = d.readings.at(-1);
  let l = null;
  if (r) {
    try {
      l = liftOf(r.feature, r.control);
    } catch {
    }
  }
  return [
    `Demand test: feature ads vs the control "${d.control}", $${d.budget_usd} budget (spent $${adSpend(bet)}).`,
    ...d.plan ? [`  Planned at $${d.plan.control_cpa} per signup: catches a real lift of ${d.plan.detectable_lift === null ? "no size under 20\xD7" : `about ${d.plan.detectable_lift}\xD7 or more`} 80% of the time.`] : [],
    ...r ? [`  So far: feature ${r.feature.signups} signup(s) on ${usd3(r.feature.spend_usd)}, control ${r.control.signups} on ${usd3(r.control.spend_usd)}${l ? `. Lift ${l.lift}\xD7 (95% interval ${l.low}\xD7 to ${l.high === null ? "unbounded" : `${l.high}\xD7`})` : ""}.`] : ["  No ad results yet."]
  ].join("\n");
}
async function cmdStatus(args) {
  const { values } = parseArgs({ args, options: { json: { type: "boolean" }, branch: { type: "string" } } });
  const store = Store.open();
  const branch = values.branch ?? currentBranch(process.cwd());
  const today2 = todayStr();
  const session = process.env.CLAUDE_CODE_SESSION_ID;
  const own = session ? store.receipts().get(session) : void 0;
  const claimed = own ? currentBet(own) : void 0;
  const bets = store.bets().filter((b) => !b.decision && (branch && b.links.branches.includes(branch) || b.id === claimed));
  const dueBets = store.bets().filter((b) => due(b, today2));
  const { calls } = await loadCalls(store);
  const rows = [];
  for (const b of bets) rows.push({ bet: b, totals: await refreshEffort(store, b, calls) });
  const loose = uncommittedReceipts(store);
  if (values.json) {
    console.log(JSON.stringify({ branch, session_bet: claimed ?? null, bets: rows.map((r) => ({ id: r.bet.id, status: r.bet.status, review_date: r.bet.review_date, effort: r.totals, agent_budget_usd: r.bet.agent_budget_usd, budget_used: r.bet.agent_budget_usd ? budgetUsed(r.totals.cost_usd, r.bet.agent_budget_usd) : null })), due: dueBets.map((b) => ({ id: b.id, review_date: b.review_date, overdue: overdue(b, today2) })), uncommitted_cost_files: loose }, null, 2));
    return;
  }
  if (!rows.length) console.log(`No open bet on branch ${branch ?? "(unknown)"}${session ? " or for this session" : ""}. Open one with \`aikyu-bets open\`, or ${session ? "count this session toward one with `aikyu-bets claim <id>`" : `link this branch with \`aikyu-bets link <id> --branch ${branch}\``}.`);
  for (const r of rows) console.log(`${r.bet.id} (${r.bet.status}, review ${r.bet.review_date}): ${effortLine(r.totals)}${r.bet.agent_budget_usd ? `
  ${budgetLine(r.totals.cost_usd, r.bet.agent_budget_usd)}` : ""}`);
  if (rows.length) console.log(`
${EFFORT_CAVEAT}`);
  for (const b of dueBets) console.log(`Review ${overdue(b, today2) ? "overdue" : "due"}: ${b.id} (review date ${b.review_date}). Run \`aikyu-bets review ${b.id}\`.`);
  if (loose.length) console.log(UNCOMMITTED(loose.length));
}
function cmdLink(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { branch: { type: "string", multiple: true }, session: { type: "string", multiple: true } } });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets link <id> --branch <name> | --session <id>"));
  const branches = values.branch ?? [];
  const sessions = values.session ?? [];
  if (!branches.length && !sessions.length) throw new UserError("Give --branch <name> or --session <sessionId>.");
  const blocked = branches.filter((b) => NEVER_AUTO_BRANCHES.has(b));
  if (blocked.length) throw new UserError(`Can't link ${blocked.join(", ")}: main branches are never auto-attributed. Link the specific session instead with --session.`);
  bet.links.branches = [.../* @__PURE__ */ new Set([...bet.links.branches, ...branches])];
  bet.links.sessions = [.../* @__PURE__ */ new Set([...bet.links.sessions, ...sessions])];
  store.saveBet(bet);
  store.event("link", bet.id, actor(store), { branches, sessions });
  console.log(`Linked to ${bet.id}: ${[...branches.map((b) => `branch ${b}`), ...sessions.map((s) => `session ${s}`)].join(", ")}.`);
}
async function cmdLive(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { flag: { type: "string" }, experiment: { type: "string" }, date: { type: "string" } } });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets live <id> [--flag key] [--experiment key] [--date YYYY-MM-DD]"));
  if (bet.decision) throw new UserError(`${bet.id} is already decided (${bet.decision.value}).`);
  bet.live_at = date(values.date, "date") ?? todayStr();
  if (values.flag) bet.links.flag = values.flag;
  if (values.experiment) bet.links.experiment = values.experiment;
  bet.status = "live";
  await refreshEffort(store, bet);
  store.saveBet(bet);
  store.event("live", bet.id, actor(store), { live_at: bet.live_at, flag: bet.links.flag, experiment: bet.links.experiment });
  const windowEnd = addDays(bet.live_at, bet.window_days);
  console.log(`${bet.id} is live from ${bet.live_at}. The ${bet.window_days}-day window ends ${windowEnd}; review on ${bet.review_date}.`);
  if (windowEnd > bet.review_date) console.log(`Note: the review date is before the window ends. Reviewing on ${bet.review_date} will read as inconclusive; consider \`aikyu-bets decide ${bet.id} extend --review ${windowEnd} --why "launched later than planned"\` after the review.`);
}
function cmdRecord(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { metric: { type: "string" }, value: { type: "string" }, baseline: { type: "string" }, n: { type: "string" }, method: { type: "string" }, source: { type: "string" }, from: { type: "string" }, to: { type: "string" }, caveat: { type: "string", multiple: true } }
  });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets record <id> --metric m --value v --n n --method m"));
  if (bet.stage === "demand") throw new UserError(`${bet.id} is a demand test: record the ad results with \`aikyu-bets demand ${bet.id} --feature-signups N --feature-spend USD --control-signups N --control-spend USD\`, so the lift and its interval are worked out the same way every time.`);
  const metric2 = need(values.metric, `--metric is required (${bet.primary_metric.name} or ${bet.guardrail.name}).`);
  if (metric2 !== bet.primary_metric.name && metric2 !== bet.guardrail.name) throw new UserError(`${bet.id} has no metric "${metric2}". Its metrics are ${bet.primary_metric.name} (primary) and ${bet.guardrail.name} (guardrail).`);
  const method = need(oneOf(values.method, METHODS, "method"), `--method is required: ${METHODS.join(", ")}.`);
  const caveats = [...values.caveat ?? []];
  if (method === "before_after") caveats.push("Before/after comparison: seasonality and other changes shipped in the same period can explain the difference.");
  if (method === "flag_comparison") caveats.push("Flag comparison: flag assignment may not be random, so the groups may differ for other reasons.");
  if (method === "manual" && !values.source) caveats.push("Entered by hand; no query is attached.");
  const from = date(values.from, "from") ?? bet.live_at ?? todayStr();
  const ev = {
    metric: metric2,
    value: need(num3(values.value, "value"), "--value is required."),
    baseline: num3(values.baseline, "baseline") ?? null,
    n: num3(values.n, "n") ?? null,
    method,
    window: { from, to: date(values.to, "to") ?? todayStr() },
    caveats,
    source: values.source ?? "manual",
    fetched_at: nowIso()
  };
  if (ev.n !== null && (!Number.isInteger(ev.n) || ev.n < 0)) throw new UserError("--n must be a whole number (the sample size behind the value).");
  bet.evidence.push(ev);
  store.saveBet(bet);
  store.event("record", bet.id, actor(store), { metric: metric2, value: ev.value, n: ev.n, method, source: ev.source });
  console.log(`Recorded ${metric2} = ${ev.value} (n=${ev.n ?? "unknown"}, ${method}) on ${bet.id}.${ev.n === null ? " Without n the outcome will be inconclusive." : ""}`);
}
function cmdBudget(args) {
  const { values } = parseArgs({ args, options: { cpa: { type: "string" }, bar: { type: "string" }, lift: { type: "string" }, budget: { type: "string" }, power: { type: "string" }, json: { type: "boolean" } } });
  const cpa = need(num3(values.cpa, "cpa"), "--cpa is required: what one signup costs you today with your current ads, in USD (spend \xF7 signups from a recent campaign).");
  if (!(cpa > 0)) throw new UserError("--cpa must be above 0.");
  const power = num3(values.power, "power") ?? 0.8;
  if (!(power > 0.5 && power < 1)) throw new UserError("--power is a probability between 0.5 and 1, e.g. 0.8.");
  const bar = num3(values.bar, "bar") ?? 1.5;
  if (!(bar > 1)) throw new UserError("--bar must be above 1: the smallest lift over the control worth building, e.g. 1.5.");
  const lift = num3(values.lift, "lift");
  if (lift !== void 0 && !(lift > bar)) throw new UserError(`--lift must be above the bar (${bar}\xD7): a real lift right at the bar reads as a hit only about half the time, however much you spend.`);
  const budget = num3(values.budget, "budget");
  const lifts = lift !== void 0 ? [lift] : [2, 3, 4].filter((l) => l > bar);
  const plans = lifts.map((l) => ({ lift: l, plan: plan({ control_cpa: cpa, lift: l, bar, power }) }));
  const detectable = budget !== void 0 ? detectableLift({ control_cpa: cpa, total_usd: budget, bar, power }) : null;
  if (values.json) {
    console.log(JSON.stringify({ control_cpa: cpa, bar, power, plans, ...budget !== void 0 ? { budget_usd: budget, detectable_lift: detectable } : {} }, null, 2));
    return;
  }
  console.log(`Demand test budget at $${cpa} per signup today, bar ${bar}\xD7 (a hit needs at least ${bar}\xD7 the control's signups per dollar and a 95% interval above 1\xD7; equal spend per arm)
`);
  console.log(table(["if the real lift is", `budget for a ${Math.round(power * 100)}% chance of a hit`, "spend per arm", "signups you'd expect (control / feature)"], plans.map(({ lift: l, plan: pl }) => pl ? [`${l}\xD7`, usd3(pl.total_usd), usd3(pl.spend_per_arm_usd), `${Math.round(pl.expected_signups.control)} / ${Math.round(pl.expected_signups.feature)}`] : [`${l}\xD7`, "too close to the bar", "", ""])));
  if (budget !== void 0) console.log(`
With $${budget} in total, a real lift of ${detectable === null ? "under 20\xD7 is unlikely to show up: raise the budget or lower the bar" : `about ${detectable}\xD7 or more shows up as a hit ${Math.round(power * 100)}% of the time`}.`);
  console.log("\nSmall budgets only see big differences. That's fine early on: you're looking for a hook that's much stronger, not 20% better.");
}
function cmdDemand(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      "feature-signups": { type: "string" },
      "feature-spend": { type: "string" },
      "feature-visitors": { type: "string" },
      "control-signups": { type: "string" },
      "control-spend": { type: "string" },
      "control-visitors": { type: "string" },
      from: { type: "string" },
      to: { type: "string" },
      source: { type: "string" }
    }
  });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets demand <id> --feature-signups N --feature-spend USD --control-signups N --control-spend USD"));
  if (bet.stage !== "demand") throw new UserError(`${bet.id} isn't a demand test. Use \`aikyu-bets record\` for its readings.`);
  if (bet.decision && bet.decision.value !== "extend") throw new UserError(`${bet.id} is decided (${bet.decision.value}).`);
  const whole = (v, name, required) => {
    const n = num3(v, name);
    if (n === void 0) {
      if (required) throw new UserError(`--${name} is required: totals so far, from the ad platform and your analytics.`);
      return null;
    }
    if (!Number.isInteger(n) || n < 0) throw new UserError(`--${name} must be a whole number, 0 or more.`);
    return n;
  };
  const money = (v, name) => {
    const n = need(num3(v, name), `--${name} is required: ad spend so far for that arm, in USD.`);
    if (!(n > 0)) throw new UserError(`--${name} must be above 0.`);
    return n;
  };
  const feature = { signups: whole(values["feature-signups"], "feature-signups", true), spend_usd: money(values["feature-spend"], "feature-spend"), visitors: whole(values["feature-visitors"], "feature-visitors", false) };
  const control = { signups: whole(values["control-signups"], "control-signups", true), spend_usd: money(values["control-spend"], "control-spend"), visitors: whole(values["control-visitors"], "control-visitors", false) };
  const prev = bet.demand.readings.at(-1);
  if (prev && (feature.spend_usd < prev.feature.spend_usd || control.spend_usd < prev.control.spend_usd || feature.signups < prev.feature.signups || control.signups < prev.control.signups)) {
    throw new UserError("Readings are running totals for the whole test, so they can't go down. Enter the totals since the ads started.");
  }
  const at = nowIso();
  const from = date(values.from, "from") ?? bet.live_at ?? todayStr();
  const to = date(values.to, "to") ?? todayStr();
  const source = values.source ?? "manual";
  bet.demand.readings.push({ at, from, to, feature, control, source });
  let l = null;
  try {
    l = liftOf(feature, control);
  } catch {
  }
  const spent = adSpend(bet);
  const caveats = ["Ad test: signups per dollar compared with the control ad at the same budget. It measures interest from new people, not whether they'll use or pay for the feature."];
  const totalSignups = feature.signups + control.signups;
  bet.evidence.push({ metric: DEMAND_METRIC, value: l ? l.lift : null, baseline: 1, n: totalSignups, method: "ad_test", window: { from, to }, caveats, source, fetched_at: at });
  bet.evidence.push({ metric: DEMAND_GUARDRAIL, value: spent, baseline: null, n: totalSignups, method: "ad_test", window: { from, to }, caveats: [], source, fetched_at: at });
  store.saveBet(bet);
  store.event("demand", bet.id, actor(store), { feature, control, lift: l?.lift ?? null, spend_usd: spent, source });
  const budget = bet.demand.budget_usd;
  console.log(`Recorded ${bet.id}: $${spent} of the $${budget} budget spent, ${totalSignups} signup(s).`);
  console.log(`  Feature ads: ${feature.signups} signup(s) on ${usd3(feature.spend_usd)}${feature.signups ? `, ${usd3(feature.spend_usd / feature.signups)} each` : ""}.`);
  console.log(`  Control ad:  ${control.signups} signup(s) on ${usd3(control.spend_usd)}${control.signups ? `, ${usd3(control.spend_usd / control.signups)} each` : ""}.`);
  if (l) console.log(`  Lift: ${l.lift}\xD7 the control's signups per dollar (95% interval ${l.low}\xD7 to ${l.high === null ? "unbounded" : `${l.high}\xD7`}).`);
  else console.log("  No lift yet: the control has no signups. Check the control's tracking.");
  if (Math.abs(feature.spend_usd - control.spend_usd) > 0.2 * Math.max(feature.spend_usd, control.spend_usd)) console.log("  The arms' spend differs by more than 20%. The lift allows for it, but keep them even so both reach the same kind of audience.");
  console.log(spent < budget * DEMAND_SPENT_SHARE ? `Keep going: the result is read once the budget is spent, not before.` : `Budget spent. Run \`aikyu-bets review ${bet.id}\`.`);
}
function cmdNote(args) {
  const { positionals } = parseArgs({ args, allowPositionals: true, options: {} });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], `Usage: aikyu-bets note <id> "text"`));
  const text = need(positionals.slice(1).join(" ").trim(), "Add the note text in quotes.");
  bet.evidence.push({ metric: "note", value: null, n: null, method: "manual", window: { from: todayStr(), to: todayStr() }, caveats: [], source: "note", fetched_at: nowIso(), note: text });
  store.saveBet(bet);
  store.event("note", bet.id, actor(store));
  console.log(`Noted on ${bet.id}. Notes can be quoted in the memo but never change the outcome.`);
}
async function cmdReview(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { "memo-file": { type: "string" }, "no-memo": { type: "boolean" }, json: { type: "boolean" } } });
  const store = Store.open();
  const policy = store.policy();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets review <id>"));
  if (bet.decision) throw new UserError(`${bet.id} is already decided (${bet.decision.value}).`);
  const today2 = todayStr();
  const effort = await refreshEffort(store, bet);
  const ev = evaluate(bet, policy, today2);
  const rec = recommend(bet, ev, policy);
  const facts = {
    bet: bet.id,
    outcome: ev.outcome,
    recommendation: rec.value,
    prediction: bet.prediction,
    ai_prediction: !bet.ai_prediction ? null : rec.value === null ? "sealed until review" : { p: bet.ai_prediction.p, model: bet.ai_prediction.model, rationale: bet.ai_prediction.rationale },
    review_date: bet.review_date,
    window_days: bet.window_days,
    inputs: ev.inputs,
    reasons: ev.reasons,
    caveats: ev.caveats,
    kill_rule: bet.kill_rule,
    kill_rule_met: ev.kill_rule_met,
    effort: { cost_usd: effort.cost_usd, total_tokens: effort.total_tokens, output_tokens: effort.output_tokens, active_minutes: effort.active_minutes, sessions: effort.sessions, unpriced_models: effort.unpriced_models },
    agent_budget: bet.agent_budget_usd ? { usd: bet.agent_budget_usd, used: budgetUsed(effort.cost_usd, bet.agent_budget_usd) } : null,
    notes: bet.evidence.filter((e) => e.note !== void 0).map((e) => e.note)
  };
  if (values.json && !values["memo-file"]) {
    console.log(JSON.stringify(facts, null, 2));
  }
  let memo = templateMemo(bet, ev, rec, effort, null);
  if (values["memo-file"]) {
    const text = readFileSync3(values["memo-file"], "utf8").trim();
    const bad = checkMemoNumbers(text, facts);
    if (bad.length) throw new UserError(`The memo cites numbers that are not in the review facts: ${bad.join(", ")}. Use only the numbers from \`aikyu-bets review ${bet.id} --json\`, or say the number is unknown.`);
    if (text.split(/\s+/).length > 300) throw new UserError("Keep the memo under 250 words.");
    memo = text;
  }
  if (values["no-memo"]) memo = "_Memo skipped (--no-memo)._";
  const file = `${bet.id}-${today2}.md`;
  const front = import_yaml3.default.stringify({ ...facts, generated_by: `aikyu-bets ${VERSION}`, memo_source: values["memo-file"] ? "skill (numbers checked)" : "template" }, { lineWidth: 100 });
  const sensitive = bet.sensitive_areas.length ? `
> Sensitive area(s): ${bet.sensitive_areas.join(", ")}. Check who is affected before deciding.
` : "";
  const content = `---
${front}---

# Review: ${bet.title}

${bet.origin === "retro" ? `Retro bet: opened after the feature shipped (${bet.retro?.shipped_at}), so there is no prediction to score` : `Prediction at open: ${pct(bet.prediction)}`}${bet.ai_prediction && rec.value !== null ? ` (blind AI forecast, ${bet.ai_prediction.model}: ${pct(bet.ai_prediction.p)})` : ""}. Outcome: **${ev.outcome}**. Recommendation: **${rec.value ?? "wait"}**.
${sensitive}
${memo}

_${EFFORT_CAVEAT}_

## Decision

Pending. A person records it with \`aikyu-bets decide ${bet.id} keep|iterate|kill|extend --why "..."\`. The tool never decides.
`;
  const path = store.writeReview(file, content);
  bet.reviews.push({ at: nowIso(), due: bet.review_date, outcome: ev.outcome, reasons: ev.reasons, recommendation: rec.value, recommendation_reasons: rec.reasons, file: relative(store.root, path) });
  if (bet.live_at) bet.status = "in_review";
  store.saveBet(bet);
  store.event("review", bet.id, actor(store), { outcome: ev.outcome, recommendation: rec.value });
  if (!values.json) {
    console.log(`${bet.title}: ${ev.outcome.toUpperCase()} \u2192 recommends ${rec.value ?? "waiting"}
`);
    console.log(memo);
    console.log(`
Wrote ${relative(process.cwd(), path)}. Now decide: aikyu-bets decide ${bet.id} keep|iterate|kill|extend --why "..."`);
  }
}
async function cmdDecide(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { why: { type: "string" }, "human-hours": { type: "string" }, by: { type: "string" }, review: { type: "string" }, force: { type: "boolean" }, next: { type: "boolean" }, reasoning: { type: "string" } }
  });
  const store = Store.open();
  const policy = store.policy();
  const bet = store.bet(need(positionals[0], 'Usage: aikyu-bets decide <id> keep|iterate|kill|extend --why "..."'));
  const value = need(oneOf(positionals[1], DECISIONS, "decision"), `Say the decision: ${DECISIONS.join(", ")}.`);
  const why = need(values.why, `--why is required: one sentence, in your words, on why you chose ${value}.`);
  if (bet.decision) throw new UserError(`${bet.id} is already decided (${bet.decision.value} on ${bet.decision.at.slice(0, 10)}). Decisions are not rewritten; open a follow-up bet instead.`);
  const last = bet.reviews.at(-1);
  if (!last) throw new UserError(`Review ${bet.id} first (\`aikyu-bets review ${bet.id}\`), so the decision sits next to the evidence.`);
  const by = actor(store, values.by);
  const hours = num3(values["human-hours"], "human-hours") ?? null;
  const reviewPath = join3(store.root, last.file);
  if (value === "extend") {
    const newDate = need(date(values.review, "review"), "extend needs --review YYYY-MM-DD, the new review date.");
    if (newDate <= todayStr()) throw new UserError("The new review date must be in the future.");
    if (bet.extends >= policy.max_extends_without_force && !values.force) {
      throw new UserError(`${bet.id} has already been extended ${bet.extends} time(s). Endless extensions are how bets avoid being judged. If you really mean it, pass --force with a --why that explains what will be different.`);
    }
    bet.extends += 1;
    const old = bet.review_date;
    bet.review_date = newDate;
    bet.status = "live";
    store.saveBet(bet);
    appendTo(reviewPath, `
**Extended** by ${by} on ${todayStr()}: review moved from ${old} to ${newDate}. Why: ${why}
`);
    store.event("decide", bet.id, by, { value, why, review_date: newDate, forced: !!values.force });
    console.log(`Extended ${bet.id} to ${newDate} (extension ${bet.extends}).`);
    return;
  }
  const held = oneOf(values.reasoning, REASONING_HELD, "reasoning") ?? null;
  if (bet.reasoning && !held) throw new UserError(`Did your reason hold? Add --reasoning held|partly|wrong. At open you said (${bet.reasoning.evidence}): "${bet.reasoning.why}"${bet.reasoning.premortem ? `
Your pre-mortem: "${bet.reasoning.premortem}"` : ""}
A hit for the wrong reason is luck; a miss for the right reason can still be a good call.`);
  bet.decided_at = nowIso();
  const effort = await refreshEffort(store, bet);
  bet.decision = { value, why, by, at: bet.decided_at, human_hours: hours, recommendation: last.recommendation, reasoning_held: held };
  bet.status = "decided";
  store.saveBet(bet);
  let add = `
**${value.toUpperCase()}**, decided by ${by} on ${todayStr()}. Why: ${why}

Recommendation on record: ${last.recommendation ?? "none"}.${held ? ` Reason at open held: ${held}.` : ""} Agent effort at decision: ${effortLine(effort)}. Human hours: ${hours ?? "not given"}.
`;
  if (value === "kill") add += `
### Removal checklist

The tool does not touch code. Work through these by hand:

${KILL_CHECKLIST.map((c) => `- [ ] ${c}`).join("\n")}
`;
  appendTo(reviewPath, add);
  store.event("decide", bet.id, by, { value, why, human_hours: hours, recommendation: last.recommendation, reasoning_held: held });
  console.log(`Recorded: ${bet.id} \u2192 ${value}. ${value === last.recommendation ? "Matches" : "Differs from"} the recommendation (${last.recommendation ?? "none"}).`);
  if (value === "kill") console.log(`Removal checklist added to ${last.file}.`);
  if (bet.feature_record) console.log(`Refresh the feature record: aikyu-bets doc ${bet.id} (then --write, or --template).`);
  if (value === "iterate" || values.next) console.log(`Open the next attempt with \`aikyu-bets open --follows ${bet.id} ...\` so the history links up.`);
}
function appendTo(path, text) {
  try {
    const cur = existsSync3(path) ? readFileSync3(path, "utf8") : "";
    writeFileSync3(path, cur.replace(/\nPending\. A person records it[^\n]*\n/, "") + text);
  } catch (e) {
    throw new IOError(`Could not update ${path}: ${e.message}`);
  }
}
function aiView(bet) {
  if (!bet.ai_prediction) return null;
  return aiRevealed(bet) ? bet.ai_prediction : "sealed until review";
}
function cmdBrief(args) {
  const { positionals } = parseArgs({ args, allowPositionals: true, options: {} });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets brief <id>"));
  const pm = bet.primary_metric, g = bet.guardrail;
  console.log(JSON.stringify({
    task: "Estimate the probability (0.05 to 0.95) that the primary metric meets its threshold within the window after launch, without breaching the guardrail. Answer as a forecaster: think about the base rate for ideas like this, then adjust for specifics.",
    id: bet.id,
    title: bet.title,
    description: bet.description ?? null,
    hypothesis: bet.hypothesis.trim(),
    primary_metric: { name: pm.name, kind: pm.kind, event: pm.event ?? null, denominator_event: pm.denominator_event ?? null, direction: pm.direction, threshold: pm.threshold },
    guardrail: { name: g.name, kind: g.kind, direction: g.direction, limit: g.limit ?? null, tolerance: g.tolerance ?? null },
    window_days: bet.window_days,
    min_sample: store.policy().min_sample,
    record_with: `aikyu-bets ai-predict ${bet.id} --p <0.05-0.95> --model <your model id> --why "<one sentence>"`
  }, null, 2));
}
function cmdAiPredict(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { p: { type: "string" }, model: { type: "string" }, why: { type: "string" } } });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], 'Usage: aikyu-bets ai-predict <id> --p 0.4 --model <model id> [--why "..."]'));
  if (bet.origin === "retro") throw new UserError(`${bet.id} is a retro bet: the feature has shipped, so a forecast now could see the answer. Retro bets have no forecasts.`);
  if (bet.ai_prediction) throw new UserError(`${bet.id} already has an AI forecast. Forecasts are recorded once.`);
  if (bet.status !== "open" && bet.status !== "draft") throw new UserError(`${bet.id} is ${bet.status}. A forecast made after launch isn't a forecast; the AI's prediction has to be recorded before \`aikyu-bets live\`.`);
  const p = need(num3(values.p, "p"), "--p is required: the AI's probability, 0.05 to 0.95.");
  if (p < 0.05 || p > 0.95) throw new UserError("--p must be between 0.05 and 0.95.");
  const model = need(values.model, "--model is required: which model made this forecast (its model id).");
  bet.ai_prediction = { p, model, rationale: values.why ?? null, at: nowIso() };
  store.saveBet(bet);
  store.event("ai_predict", bet.id, model);
  console.log(`Sealed an AI forecast for ${bet.id} (${model}). It stays out of view until the review.`);
}
function cmdReport(args) {
  const { values } = parseArgs({ args, options: { since: { type: "string" }, owner: { type: "string" }, format: { type: "string" }, out: { type: "string" } } });
  const store = Store.open();
  const format = oneOf(values.format ?? (values.out?.endsWith(".html") ? "html" : "md"), ["md", "json", "html"], "format");
  const r = buildReport(store.bets(), { today: todayStr(), since: date(values.since, "since") ?? null, owner: values.owner ?? null });
  const records = {};
  if (format === "html") {
    for (const b of store.bets()) if (b.feature_record) {
      try {
        records[b.id] = readFileSync3(join3(store.root, b.feature_record.file), "utf8");
      } catch {
      }
    }
  }
  const text = format === "json" ? JSON.stringify(r, null, 2) + "\n" : format === "html" ? renderHtml(r, { version: VERSION, records }) : renderReport(r);
  if (!values.out) {
    process.stdout.write(text);
    return;
  }
  try {
    writeFileSync3(values.out, text);
  } catch (e) {
    throw new IOError(`Could not write ${values.out}: ${e.message}`);
  }
  console.log(`Wrote ${values.out}${format === "html" ? ". It is one self-contained file: open it in a browser, attach it, or publish it as a static page." : "."}`);
}
async function builtFacts(store, bet) {
  const root = store.root;
  const git = (args) => execFileSync3("git", args, { cwd: root, stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 }).toString();
  let h = null;
  try {
    h = await loadHistory(store, { since: bet.origin === "retro" ? null : addDays(bet.effort_from.slice(0, 10), -1) });
  } catch {
  }
  const units = (h?.units ?? []).filter((u) => (bet.retro?.units ?? []).includes(u.id) || u.branch !== null && bet.links.branches.includes(u.branch));
  const files = /* @__PURE__ */ new Map();
  const subjects = [];
  const addFiles = (out) => {
    for (const line of out.split("\n")) {
      const [st, ...rest] = line.split("	");
      if (st && rest.length) files.set(rest.at(-1), st[0]);
    }
  };
  for (const u of units) {
    for (const sha of u.commits) {
      try {
        addFiles(git(["diff", "--name-status", `${sha}^1`, sha]));
      } catch {
        try {
          addFiles(git(["show", "--name-status", "--format=", sha]));
        } catch {
        }
      }
    }
    if (!u.shipped_at && u.branch && h) {
      try {
        addFiles(git(["diff", "--name-status", `${h.ref}...${u.branch}`]));
        subjects.push(...git(["log", "--format=%s", `${h.ref}..${u.branch}`]).split("\n").filter(Boolean).slice(0, 20));
      } catch {
      }
    }
  }
  for (const br of bet.links.branches.filter((b) => !units.some((u) => u.branch === b))) {
    if (!h) break;
    try {
      addFiles(git(["diff", "--name-status", `${h.ref}...${br}`]));
      subjects.push(...git(["log", "--format=%s", `${h.ref}..${br}`]).split("\n").filter(Boolean).slice(0, 20));
    } catch {
    }
  }
  const all = [...files.entries()].filter(([path]) => !path.startsWith(".bets/")).map(([path, status]) => ({ path, status })).sort((a, b) => a.path.localeCompare(b.path));
  const lines = units.filter((u) => u.lines_changed != null);
  return {
    units: units.map((u) => ({ id: u.id, title: u.title, shipped_at: u.shipped_at, lines_changed: u.lines_changed, pr: u.pr })),
    commit_subjects: [...new Set(subjects)],
    files: all.slice(0, 80),
    files_count: all.length,
    lines_changed: lines.length ? lines.reduce((t, u) => t + u.lines_changed, 0) : null
  };
}
async function recordFacts(store, bet) {
  const t = totals(bet.effort.sessions);
  const pm = bet.primary_metric, g = bet.guardrail;
  const latest = (m) => [...bet.evidence].reverse().find((e) => e.metric === m && e.note === void 0);
  const last = bet.reviews.at(-1);
  return {
    task: `Write the feature record for "${bet.title}": what it is for, what was actually built, how it is measured, what it cost and how it turned out. It is for whoever has to change or remove this feature next.`,
    rules: RECORD_RULES,
    sections: RECORD_SECTIONS,
    bet: {
      id: bet.id,
      title: bet.title,
      origin: bet.origin,
      status: bet.status,
      owner: bet.owner,
      created_at: bet.created_at,
      live_at: bet.live_at,
      review_date: bet.review_date,
      hypothesis: bet.hypothesis.trim(),
      reasoning: bet.reasoning && { why: bet.reasoning.why, evidence: bet.reasoning.evidence, riskiest_assumption: bet.reasoning.riskiest_assumption, premortem: bet.reasoning.premortem, sharpened: bet.reasoning.sharpened },
      prediction: bet.prediction,
      primary_metric: { name: pm.name, direction: pm.direction, threshold: pm.threshold, kill_threshold: pm.kill_threshold },
      guardrail: { name: g.name, direction: g.direction, limit: g.limit ?? null, tolerance: g.tolerance ?? null },
      window_days: bet.window_days,
      kill_rule: bet.kill_rule
    },
    built: await builtFacts(store, bet),
    cost: {
      measured_usd: Math.round(t.cost_usd * 100) / 100,
      sessions: t.sessions,
      active_minutes: t.active_minutes,
      total_tokens: t.total_tokens,
      unpriced_models: t.unpriced_models,
      estimated: bet.retro?.estimate ? { cost_usd: bet.retro.estimate.cost_usd, low_usd: bet.retro.estimate.low_usd, high_usd: bet.retro.estimate.high_usd } : null
    },
    result: {
      latest_review: last ? { at: last.at, outcome: last.outcome, recommendation: last.recommendation } : null,
      readings: [pm.name, g.name].map(latest).filter((e) => !!e).map((e) => ({ metric: e.metric, value: e.value, n: e.n, baseline: e.baseline ?? null, method: e.method })),
      notes: bet.evidence.filter((e) => e.note !== void 0).map((e) => e.note),
      decision: bet.decision && { value: bet.decision.value, why: bet.decision.why, by: bet.decision.by, at: bet.decision.at, reasoning_held: bet.decision.reasoning_held }
    },
    write_with: `aikyu-bets doc ${bet.id} --write <file.md>`
  };
}
async function cmdDoc(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { write: { type: "string" }, template: { type: "boolean" } } });
  const store = Store.open();
  const bet = store.bet(need(positionals[0], "Usage: aikyu-bets doc <id> [--write record.md | --template]"));
  const facts = await recordFacts(store, bet);
  if (!values.write && !values.template) {
    console.log(JSON.stringify(facts, null, 2));
    return;
  }
  if (values.write && values.template) throw new UserError("Pass --write <file> or --template, not both.");
  const text = values.template ? templateRecord(facts) : readFileSync3(values.write, "utf8");
  const problems = checkRecord(text, facts, (p) => existsSync3(join3(store.root, p)));
  if (problems.length) throw new UserError(`The feature record can't be saved yet:
${problems.map((x) => `  - ${x}`).join("\n")}`);
  const source = values.template ? "template" : "skill";
  const front = import_yaml3.default.stringify({ bet: bet.id, title: bet.title, status: bet.status, outcome: bet.reviews.at(-1)?.outcome ?? null, decision: bet.decision?.value ?? null, updated_at: nowIso(), source: source === "skill" ? "skill (checked)" : "template", generated_by: `aikyu-bets ${VERSION}`, files: facts.built.files.map((f2) => f2.path) }, { lineWidth: 100 });
  const dir = join3(store.dir, "features");
  mkdirSync3(dir, { recursive: true });
  const path = join3(dir, `${bet.id}.md`);
  try {
    writeFileSync3(path, `---
${front}---

${text.replace(/^---\n[\s\S]*?\n---\n\s*/, "").trim()}
`);
  } catch (e) {
    throw new IOError(`Could not write ${path}: ${e.message}`);
  }
  bet.feature_record = { file: relative(store.root, path), updated_at: nowIso(), source };
  store.saveBet(bet);
  store.event("doc", bet.id, actor(store), { source });
  console.log(`Wrote ${relative(process.cwd(), path)} (${source === "skill" ? "checked" : "template"}).`);
}
function loadRecords(store) {
  return store.bets().flatMap((bet) => {
    if (!bet.feature_record) return [];
    try {
      return [{ bet, file: bet.feature_record.file, text: readFileSync3(join3(store.root, bet.feature_record.file), "utf8") }];
    } catch {
      return [];
    }
  });
}
function cmdContext(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { json: { type: "boolean" }, skip: { type: "string" } } });
  if (!positionals.length) throw new UserError("Usage: aikyu-bets context <file>... [--json] [--skip id,id]");
  const store = Store.open();
  const skip = new Set((values.skip ?? "").split(",").filter(Boolean));
  const records = loadRecords(store).filter((r) => !skip.has(r.bet.id));
  const out = positionals.map((given) => {
    const path = relative(store.root, resolve2(given)).split("\\").join("/");
    const matches = path.startsWith("..") ? [] : featuresForPath(path, records);
    return { path, bets: matches.map((m) => m.bet.id), note: matches.length ? contextNote(path, matches) : null };
  });
  if (values.json) {
    console.log(JSON.stringify(out.length === 1 ? out[0] : out, null, 2));
    return;
  }
  for (const o of out) console.log(o.note ?? `No feature record lists ${o.path}.`);
}
function cmdSimilar(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { json: { type: "boolean" }, limit: { type: "string" } } });
  const query = positionals.join(" ").trim();
  if (!query) throw new UserError('Usage: aikyu-bets similar "<the idea, in a sentence>" [--json] [--limit 5]');
  const store = Store.open();
  const found = similarBets(query, store.bets(), { limit: num3(values.limit, "limit") ?? 5 });
  const view = (m) => ({
    id: m.bet.id,
    title: m.bet.title,
    status: m.bet.status,
    outcome: m.bet.reviews.at(-1)?.outcome ?? null,
    decision: m.bet.decision ? { value: m.bet.decision.value, why: m.bet.decision.why, reasoning_held: m.bet.decision.reasoning_held ?? null } : null,
    why: m.bet.reasoning?.why ?? null,
    metric: m.bet.primary_metric.name,
    record: m.bet.feature_record?.file ?? null,
    score: m.score,
    shared: m.shared
  });
  if (values.json) {
    console.log(JSON.stringify(found.map(view), null, 2));
    return;
  }
  if (!found.length) {
    console.log("No earlier bet looks like this.");
    return;
  }
  console.log(table(["bet", "state", "shared words", "what was decided"], found.map((m) => [
    `${m.bet.id}: ${m.bet.title}`,
    m.bet.decision ? m.bet.decision.value : m.bet.status,
    m.shared.join(", "),
    m.bet.decision ? `"${m.bet.decision.why}"` : ""
  ])));
  console.log("\nMatched on shared words only. Whether it's really the same idea is your call.");
}
async function cmdAnchor(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { days: { type: "string" }, "work-days": { type: "string" }, json: { type: "boolean" } } });
  const idea = positionals.join(" ").trim();
  const workDays = num3(values["work-days"], "work-days");
  if (workDays !== void 0 && !(workDays > 0)) throw new UserError("--work-days must be above 0: how many active days of agent work you expect.");
  let store = null;
  try {
    store = Store.open();
  } catch {
  }
  const bets = store ? store.bets() : [];
  const cost = (b) => totals(b.effort.sessions).cost_usd;
  const decided = spread(bets.filter((b) => b.decided_at && b.stage !== "demand").map(cost));
  const days2 = num3(values.days, "days") ?? 180;
  let shipped = null;
  try {
    const since = addDays(todayStr(), -days2);
    const h = await loadHistory(store, { since });
    shipped = spread(h.units.filter((u) => u.shipped_at).map((u) => u.effort.cost_usd));
  } catch {
  }
  const alike = idea ? similarBets(idea, bets, { limit: 3 }).filter((m) => cost(m.bet) > 0) : [];
  let rate = null;
  try {
    const { pricing } = loadPricing(store, PACKAGE_DIR);
    const idle = store?.config().idle_gap_minutes ?? 5;
    const recent = (await loadCalls(store)).calls.filter((c) => c.ts >= Date.parse(nowIso()) - 30 * 864e5);
    const root = store?.root ?? findRepoRoot();
    const paths = store ? store.repoPaths() : root ? [root] : [];
    const here = recent.filter((c) => isUnder(c.cwd, paths));
    const r = rateOf(here.length ? here : recent, pricing, idle);
    if (r && r.cost_usd > 0) rate = { ...r, scope: here.length ? "repo" : "all" };
  } catch {
  }
  const perDay = rate?.usd_per_active_day ?? PUBLISHED_RATE.usd_per_active_day;
  const out = {
    decided_bets: decided,
    shipped_work: shipped,
    days: days2,
    rate: rate ?? null,
    published_rate: rate ? null : PUBLISHED_RATE,
    work_days: workDays ?? null,
    work_days_usd: workDays !== void 0 ? Math.round(workDays * perDay * 100) / 100 : null,
    similar: alike.map((m) => ({ id: m.bet.id, title: m.bet.title, cost_usd: cost(m.bet), budget_usd: m.bet.agent_budget_usd, decision: m.bet.decision?.value ?? null }))
  };
  if (values.json) {
    console.log(JSON.stringify(out, null, 2));
    return;
  }
  const lines = ["What past work cost in agent spend (API-equivalent):"];
  if (decided) lines.push(`  Decided bets: ${decided.n}, ${spreadLine(decided)}`);
  if (shipped) lines.push(`  Shipped work, last ${days2} days: ${shipped.n} piece(s), ${spreadLine(shipped)}. Includes small fixes, so it runs low for a whole feature.`);
  for (const m of out.similar) lines.push(`  Like this idea: ${m.id}, $${m.cost_usd.toFixed(2)}${m.budget_usd ? ` against a $${m.budget_usd.toFixed(2)} budget` : ""}${m.decision ? `, ${m.decision}` : ", not decided yet"}`);
  if (lines.length === 1) lines.push("  Nothing like it to compare with yet: no decided bets, and no measured cost in this repo's shipped history.");
  if (rate) lines.push(`  Your rate, last 30 days${rate.scope === "repo" ? " in this repo" : " across all your projects"}: $${rate.usd_per_active_day.toFixed(2)} per active day (${rate.active_days} day${rate.active_days === 1 ? "" : "s"})${rate.usd_per_active_hour !== null ? `, $${rate.usd_per_active_hour.toFixed(2)} per active hour` : ""}.${rate.unpriced_models.length ? ` Excludes models with no price: ${rate.unpriced_models.join(", ")}.` : ""}`);
  else lines.push(`  No sessions of yours to read here. A published figure: about $${PUBLISHED_RATE.usd_per_active_day} per developer per active day, with 90% under $${PUBLISHED_RATE.p90_usd_per_active_day} (Claude Code docs, an enterprise average). It's someone else's average: a rough start only.`);
  if (workDays !== void 0) lines.push(`  ${workDays} active day${workDays === 1 ? "" : "s"} of agent work at ${rate ? "your" : "that"} rate is about $${out.work_days_usd.toFixed(2)}.`);
  else lines.push("  Easier to think in days? Add --work-days N to turn active days of agent work into dollars at this rate.");
  lines.push("The budget is yours to choose; these are only anchors. Pass it as --agent-budget USD when you open the bet.");
  console.log(lines.join("\n"));
}
async function cmdSpend(args) {
  const { values } = parseArgs({ args, options: { days: { type: "string" }, all: { type: "boolean" }, json: { type: "boolean" }, limit: { type: "string" } } });
  const days2 = num3(values.days, "days") ?? 30;
  const root = findRepoRoot();
  let store = null;
  try {
    store = Store.open();
  } catch {
  }
  const { calls, dir, files } = await loadCalls(store);
  const { pricing, path: pricingPath, bundled } = loadPricing(store, PACKAGE_DIR);
  const since = Date.parse(nowIso()) - days2 * 864e5;
  const paths = store ? store.repoPaths() : root ? [root] : [];
  const scoped = calls.filter((c) => c.ts >= since && (values.all || isUnder(c.cwd, paths)));
  const groupKey = (c) => values.all ? `${c.cwd.split("/").filter(Boolean).pop() ?? "?"}  ${c.branch ?? "(no branch)"}` : c.branch ?? "(no branch)";
  const groups = /* @__PURE__ */ new Map();
  for (const c of scoped) {
    const k = groupKey(c);
    groups.set(k, [...groups.get(k) ?? [], c]);
  }
  const bets = store ? store.bets() : [];
  const idle = store?.config().idle_gap_minutes ?? 5;
  const rows = [...groups.entries()].map(([k, cs]) => {
    const t = totals(sessionEfforts(cs, pricing, idle));
    const branch = values.all ? null : k;
    const bet = branch ? bets.find((b) => b.links.branches.includes(branch)) : void 0;
    return { group: k, totals: t, bet: bet?.id ?? null, main: branch ? NEVER_AUTO_BRANCHES.has(branch) : false };
  }).sort((a, b) => b.totals.cost_usd - a.totals.cost_usd);
  const all = totals(sessionEfforts(scoped, pricing, idle));
  if (values.json) {
    console.log(JSON.stringify({ days: days2, scope: values.all ? "all" : paths, transcripts: dir, files, pricing: pricingPath, total: all, rows }, null, 2));
    return;
  }
  if (!files) {
    console.log(`No Claude Code transcripts found in ${dir}. Set AIKYU_BETS_TRANSCRIPTS if they live elsewhere.`);
    return;
  }
  if (!scoped.length) {
    console.log(`No Claude Code activity in the last ${days2} days ${values.all ? "" : `under ${paths.join(", ") || "this folder"} (try --all)`}.`);
    return;
  }
  const limit = num3(values.limit, "limit") ?? 15;
  console.log(`Agent spend, last ${days2} days, ${values.all ? "all projects" : `this repo`} (API-equivalent)
`);
  console.log(table([values.all ? "project  branch" : "branch", "cost", "tokens", "active min", "sessions", "bet"], rows.slice(0, limit).map((r) => [
    r.group,
    usd3(r.totals.cost_usd) + (r.totals.unpriced_models.length ? "+?" : ""),
    int(r.totals.total_tokens),
    r.totals.active_minutes,
    r.totals.sessions,
    r.bet ?? (r.main ? "(main: not a feature)" : values.all ? "" : "none")
  ])));
  if (rows.length > limit) console.log(`... and ${rows.length - limit} more (--limit to show them)`);
  const unbet = rows.filter((r) => !r.bet && !r.main && !values.all);
  const unbetCost = unbet.reduce((s, r) => s + r.totals.cost_usd, 0);
  console.log(`
Total ${effortLine(all)}`);
  if (!values.all && all.cost_usd > 0) console.log(`${usd3(unbetCost)} (${pct(unbetCost / all.cost_usd)}) went to branches with no bet: nobody wrote down what they were expected to do.`);
  if (all.unpriced_models.length) console.log(`No price for: ${all.unpriced_models.join(", ")} (shown as +?). Add them to your pricing file.`);
  console.log(`
Prices: ${bundled ? `bundled example as of ${pricing.as_of} (copy it to ~/.aikyu/bets-pricing.yaml and check it)` : `${pricingPath} (as of ${pricing.as_of})`}. On a subscription you pay a flat fee, not this.`);
  console.log(`Claude Code deletes transcripts after cleanupPeriodDays (default 30). Open a bet and its effort is kept in .bets/.`);
}
function cleanupPeriodDays() {
  const base = process.env.CLAUDE_CONFIG_DIR ?? join3(homedir2(), ".claude");
  try {
    const v = JSON.parse(readFileSync3(join3(base, "settings.json"), "utf8")).cleanupPeriodDays;
    return typeof v === "number" ? v : null;
  } catch {
    return null;
  }
}
async function cmdDoctor() {
  let worst = 0;
  const ok = (m) => console.log(`ok    ${m}`);
  const warn = (m) => console.log(`warn  ${m}`);
  const fail = (m, code = 1) => {
    console.log(`FAIL  ${m}`);
    worst = Math.max(worst, code);
  };
  let store = null;
  try {
    store = Store.open();
    ok(`.bets/ found at ${store.dir}`);
  } catch (e) {
    warn(e.message);
  }
  if (store) {
    try {
      store.config();
      store.policy();
      ok("config.yaml and policy.yaml are valid");
    } catch (e) {
      fail(e.message);
    }
    try {
      const bets = store.bets();
      ok(`${bets.length} bet file(s) valid`);
    } catch (e) {
      fail(e.message);
    }
    try {
      const receipts = store.receipts();
      if (store.newerReceipts.length) warn(`${store.newerReceipts.length} session cost file(s) were written by a newer aikyu-bets and are skipped: update the plugin.`);
      const orphans = [...receipts.values()].flatMap((r) => [...new Set(r.claims.map((c) => c.bet))].filter((id) => !store.hasBet(id)).map((id) => `${receiptFileName(r.session)} \u2192 ${id}`));
      if (orphans.length) warn(`Session cost file(s) name a bet that doesn't exist: ${orphans.join(", ")}. That cost isn't counted.`);
      else if (receipts.size) ok(`${receipts.size} session cost file(s) valid`);
      const loose = uncommittedReceipts(store);
      if (loose.length) warn(UNCOMMITTED(loose.length));
      const ga = join3(store.dir, ".gitattributes");
      if (!existsSync3(ga) || !/events\.jsonl\s+merge=union/.test(readFileSync3(ga, "utf8"))) warn("events.jsonl will conflict in git when two people or sessions add to it at once. Run `aikyu-bets init --force` to add .bets/.gitattributes (it only adds missing files).");
    } catch (e) {
      fail(e.message);
    }
    const secret = /(sk-ant-[\w-]{10,}|sk-[A-Za-z0-9]{20,}|phx_[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|(api[_-]?key|token|secret)\s*[:=]\s*["']?[A-Za-z0-9_\-]{16,})/i;
    const walk = (d) => readdirSync3(d).flatMap((f2) => {
      const p = join3(d, f2);
      return statSync2(p).isDirectory() ? walk(p) : [p];
    });
    const leaks = walk(store.dir).filter((p) => secret.test(readFileSync3(p, "utf8")));
    if (leaks.length) fail(`Something that looks like a secret is in ${leaks.map((p) => relative(store.root, p)).join(", ")}. Remove it and rotate the key: .bets/ is committed.`);
    else ok("no secrets found in .bets/");
    if (store.config().adapter === "posthog") warn("adapter: posthog is planned for v0.2. For now, use the PostHog MCP through the skill, then `aikyu-bets record`.");
  }
  try {
    const { calls, dir, files } = await loadCalls(store);
    if (!files) warn(`No transcripts found in ${dir}. Effort will read as zero. Set AIKYU_BETS_TRANSCRIPTS if they live elsewhere.`);
    else ok(`${files} transcript file(s) in ${dir}, ${int(calls.length)} API calls after de-duplication`);
    const days2 = cleanupPeriodDays();
    if (days2 === null || days2 <= 30) warn(`Claude Code deletes transcripts after ${days2 ?? 30} days (cleanupPeriodDays). Effort is kept for bets you open, but \`history\` can only measure what's still on disk. To keep more, set "cleanupPeriodDays": 365 in ~/.claude/settings.json.`);
    else ok(`cleanupPeriodDays is ${days2}: transcripts are kept that long`);
    const { pricing, path, bundled } = loadPricing(store, PACKAGE_DIR);
    const age = (Date.parse(todayStr()) - Date.parse(pricing.as_of)) / 864e5;
    if (bundled) warn(`Using the bundled example prices (as of ${pricing.as_of}). Copy templates/pricing.example.yaml to ~/.aikyu/bets-pricing.yaml and check it.`);
    else ok(`pricing from ${path}`);
    if (age > 90) warn(`Prices are ${Math.round(age)} days old. Check the provider's current price page.`);
    const models = [...new Set(calls.map((c) => c.model + (c.speed === "fast" ? " (fast)" : "")))];
    const missing = models.filter((m) => !calls.some((c) => c.model + (c.speed === "fast" ? " (fast)" : "") === m && sessionEfforts([c], pricing, 5)[c.session].unpriced_models.length === 0));
    if (missing.length) warn(`No price for model(s) seen in transcripts: ${missing.join(", ")}. Their cost shows as unknown.`);
    else if (models.length) ok(`prices cover every model seen (${models.length})`);
  } catch (e) {
    fail(`Reading transcripts failed: ${e.message}`, 2);
  }
  return worst;
}
var HELP = `aikyu-bets ${VERSION}: treat every feature as a bet.

Already shipped    history \xB7 open --retro
Before you build   init \xB7 similar \xB7 anchor \xB7 open \xB7 brief \xB7 ai-predict
Test demand first  budget \xB7 open --stage demand \xB7 demand
While you build    status \xB7 claim \xB7 link \xB7 capture \xB7 spend
When it ships      live \xB7 doc \xB7 context
On review day      record \xB7 note \xB7 review \xB7 decide
Over time          report \xB7 list \xB7 show \xB7 doctor

  aikyu-bets spend [--days 30] [--all]           What the agent spent, by branch. Works before init.
  aikyu-bets init [--owner name]
  aikyu-bets open --title T --hypothesis H --why "your reason" --evidence observed|assumed
                 --metric M --threshold X --kill-at Y
                 --guardrail G (--limit L | --tolerance R) --review YYYY-MM-DD --p 0.6
                 [--riskiest "..."] [--premortem "if it misses, the likely reason"] [--sharpened] [--challenge "..."]
                 [--direction increase|decrease] [--kind rate|count|mean|custom] [--event E]
                 [--denominator-event E] [--guardrail-direction decrease] [--window 21]
                 [--branch B] [--policy-ok ids] [--effort-from YYYY-MM-DD] [--follows id] [--agent-budget USD]
  aikyu-bets anchor "<idea>" [--work-days N] [--days 180] [--json]   What past work cost, and your daily rate, to pick an agent budget
  aikyu-bets budget --cpa USD [--bar 1.5] [--lift 2] [--budget USD]   What a demand test can catch, and what it costs
  aikyu-bets open --stage demand --control "current pitch" --budget USD --threshold 2 [--cpa USD] ... (no --metric or --guardrail)
                 Test interest with ads before building: feature ads vs your current pitch, same budget
  aikyu-bets demand <id> --feature-signups N --feature-spend USD --control-signups N --control-spend USD   Running totals
  aikyu-bets history [--days 180] [--ref main] [--all] [--json]   What already shipped and what it cost. Works before init.
  aikyu-bets sessions [--days N] [--json]   Every Claude Code session that worked in this repo, and what each cost
  aikyu-bets import-sessions --file F [--who name] [--no-titles] [--dry-run]   Record cloud sessions' cost from claude.ai's session records
  aikyu-bets open --retro --from <unit> [--from <unit>] [--shipped YYYY-MM-DD] [--review YYYY-MM-DD] --title ... (no --p)
                 Backfill a bet for a feature that already shipped, to review whether it earns its keep.
  aikyu-bets brief <id>                          What a blind forecaster may see (never your prediction or why)
  aikyu-bets ai-predict <id> --p 0.4 --model M [--why "..."]   Seal an AI forecast, before going live
  aikyu-bets status                              Bet on this branch or session, and its effort so far
  aikyu-bets claim <id> [--session S] [--who name]   Count this Claude Code session toward a bet from now on (any branch, any machine)
  aikyu-bets capture [--session S] [--stage]     Save this session's cost to .bets/effort/ (the commit hook does this)
  aikyu-bets link <id> --branch B | --session S
  aikyu-bets live <id> [--flag key] [--experiment key] [--date YYYY-MM-DD]
  aikyu-bets record <id> --metric M --value V --n N --method experiment|flag_comparison|before_after|manual
                 [--baseline B] [--source S] [--caveat text]
  aikyu-bets note <id> "text"
  aikyu-bets review <id> [--memo-file memo.md] [--json] [--no-memo]
  aikyu-bets decide <id> keep|iterate|kill|extend --why "..." [--reasoning held|partly|wrong] [--human-hours N] [--by name] [--review YYYY-MM-DD] [--force]
  aikyu-bets doc <id> [--write record.md | --template]   Feature record: facts as JSON, or check and save one
  aikyu-bets context <file>... [--json]         Which feature a file belongs to, and what to know before changing it
  aikyu-bets similar "<idea>" [--json]           Earlier bets that look like this idea, and what was decided
  aikyu-bets report [--since YYYY-MM-DD] [--owner name] [--format md|json|html] [--out file]
  aikyu-bets list [--status s] [--overdue] [--json]
  aikyu-bets show <id> [--json]
  aikyu-bets doctor

Docs: https://github.com/derekchoyai/aikyu/tree/main/bets`;
async function main(argv) {
  const [cmd, ...rest] = argv;
  try {
    switch (cmd) {
      case "init":
        cmdInit(rest);
        return 0;
      case "open":
        await cmdOpen(rest);
        return 0;
      case "list":
        cmdList(rest);
        return 0;
      case "show":
        await cmdShow(rest);
        return 0;
      case "status":
        await cmdStatus(rest);
        return 0;
      case "brief":
        cmdBrief(rest);
        return 0;
      case "ai-predict":
        cmdAiPredict(rest);
        return 0;
      case "link":
        cmdLink(rest);
        return 0;
      case "claim":
        await cmdClaim(rest);
        return 0;
      case "capture":
        await cmdCapture(rest);
        return 0;
      case "live":
        await cmdLive(rest);
        return 0;
      case "record":
        cmdRecord(rest);
        return 0;
      case "note":
        cmdNote(rest);
        return 0;
      case "review":
        await cmdReview(rest);
        return 0;
      case "decide":
        await cmdDecide(rest);
        return 0;
      case "report":
        cmdReport(rest);
        return 0;
      case "spend":
        await cmdSpend(rest);
        return 0;
      case "history":
        await cmdHistory(rest);
        return 0;
      case "sessions":
        await cmdSessions(rest);
        return 0;
      case "import-sessions":
        await cmdImportSessions(rest);
        return 0;
      case "doc":
        await cmdDoc(rest);
        return 0;
      case "context":
        cmdContext(rest);
        return 0;
      case "budget":
        cmdBudget(rest);
        return 0;
      case "demand":
        cmdDemand(rest);
        return 0;
      case "similar":
        cmdSimilar(rest);
        return 0;
      case "anchor":
        await cmdAnchor(rest);
        return 0;
      case "doctor":
        return await cmdDoctor();
      case "--version":
      case "-v":
        console.log(VERSION);
        return 0;
      case void 0:
      case "help":
      case "--help":
      case "-h":
        console.log(HELP);
        return 0;
      default:
        console.error(`Unknown command "${cmd}".

${HELP}`);
        return 1;
    }
  } catch (e) {
    if (e instanceof UserError || e instanceof ValidationError) {
      console.error(e.message);
      return 1;
    }
    if (e?.code === "ERR_PARSE_ARGS_UNKNOWN_OPTION" || e?.code === "ERR_PARSE_ARGS_INVALID_OPTION_VALUE" || e?.code === "ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL") {
      console.error(`${e.message}
Run \`aikyu-bets help\` for usage.`);
      return 1;
    }
    console.error(`aikyu-bets: ${e.message}`);
    return 2;
  }
}
if (process.argv[1] && realpathSync2(fileURLToPath(import.meta.url)) === realpathSync2(process.argv[1])) {
  process.exitCode = await main(process.argv.slice(2));
}
export {
  main
};
