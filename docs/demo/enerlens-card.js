const e=globalThis,t=e.ShadowRoot&&(void 0===e.ShadyCSS||e.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,i=Symbol(),s=new WeakMap;let n=class{constructor(e,t,s){if(this._$cssResult$=!0,s!==i)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o;const i=this.t;if(t&&void 0===e){const t=void 0!==i&&1===i.length;t&&(e=s.get(i)),void 0===e&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),t&&s.set(i,e))}return e}toString(){return this.cssText}};const o=(e,...t)=>{const s=1===e.length?e[0]:t.reduce((t,i,s)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if("number"==typeof e)return e;throw Error("Value passed to 'css' function must be a 'css' function result: "+e+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+e[s+1],e[0]);return new n(s,e,i)},r=t?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t="";for(const i of e.cssRules)t+=i.cssText;return(e=>new n("string"==typeof e?e:e+"",void 0,i))(t)})(e):e,{is:a,defineProperty:l,getOwnPropertyDescriptor:c,getOwnPropertyNames:d,getOwnPropertySymbols:h,getPrototypeOf:u}=Object,m=globalThis,f=m.trustedTypes,p=f?f.emptyScript:"",g=m.reactiveElementPolyfillSupport,_=(e,t)=>e,w={toAttribute(e,t){switch(t){case Boolean:e=e?p:null;break;case Object:case Array:e=null==e?e:JSON.stringify(e)}return e},fromAttribute(e,t){let i=e;switch(t){case Boolean:i=null!==e;break;case Number:i=null===e?null:Number(e);break;case Object:case Array:try{i=JSON.parse(e)}catch(e){i=null}}return i}},y=(e,t)=>!a(e,t),b={attribute:!0,type:String,converter:w,reflect:!1,useDefault:!1,hasChanged:y};Symbol.metadata??=Symbol("metadata"),m.litPropertyMetadata??=new WeakMap;let v=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=b){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){const i=Symbol(),s=this.getPropertyDescriptor(e,i,t);void 0!==s&&l(this.prototype,e,s)}}static getPropertyDescriptor(e,t,i){const{get:s,set:n}=c(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:s,set(t){const o=s?.call(this);n?.call(this,t),this.requestUpdate(e,o,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??b}static _$Ei(){if(this.hasOwnProperty(_("elementProperties")))return;const e=u(this);e.finalize(),void 0!==e.l&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(_("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(_("properties"))){const e=this.properties,t=[...d(e),...h(e)];for(const i of t)this.createProperty(i,e[i])}const e=this[Symbol.metadata];if(null!==e){const t=litPropertyMetadata.get(e);if(void 0!==t)for(const[e,i]of t)this.elementProperties.set(e,i)}this._$Eh=new Map;for(const[e,t]of this.elementProperties){const i=this._$Eu(e,t);void 0!==i&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){const t=[];if(Array.isArray(e)){const i=new Set(e.flat(1/0).reverse());for(const e of i)t.unshift(r(e))}else void 0!==e&&t.push(r(e));return t}static _$Eu(e,t){const i=t.attribute;return!1===i?void 0:"string"==typeof i?i:"string"==typeof e?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),void 0!==this.renderRoot&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){const e=new Map,t=this.constructor.elementProperties;for(const i of t.keys())this.hasOwnProperty(i)&&(e.set(i,this[i]),delete this[i]);e.size>0&&(this._$Ep=e)}createRenderRoot(){const i=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return((i,s)=>{if(t)i.adoptedStyleSheets=s.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(const t of s){const s=document.createElement("style"),n=e.litNonce;void 0!==n&&s.setAttribute("nonce",n),s.textContent=t.cssText,i.appendChild(s)}})(i,this.constructor.elementStyles),i}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,i){this._$AK(e,i)}_$ET(e,t){const i=this.constructor.elementProperties.get(e),s=this.constructor._$Eu(e,i);if(void 0!==s&&!0===i.reflect){const n=(void 0!==i.converter?.toAttribute?i.converter:w).toAttribute(t,i.type);this._$Em=e,null==n?this.removeAttribute(s):this.setAttribute(s,n),this._$Em=null}}_$AK(e,t){const i=this.constructor,s=i._$Eh.get(e);if(void 0!==s&&this._$Em!==s){const e=i.getPropertyOptions(s),n="function"==typeof e.converter?{fromAttribute:e.converter}:void 0!==e.converter?.fromAttribute?e.converter:w;this._$Em=s;const o=n.fromAttribute(t,e.type);this[s]=o??this._$Ej?.get(s)??o,this._$Em=null}}requestUpdate(e,t,i,s=!1,n){if(void 0!==e){const o=this.constructor;if(!1===s&&(n=this[e]),i??=o.getPropertyOptions(e),!((i.hasChanged??y)(n,t)||i.useDefault&&i.reflect&&n===this._$Ej?.get(e)&&!this.hasAttribute(o._$Eu(e,i))))return;this.C(e,t,i)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:i,reflect:s,wrapped:n},o){i&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,o??t??this[e]),!0!==n||void 0!==o)||(this._$AL.has(e)||(this.hasUpdated||i||(t=void 0),this._$AL.set(e,t)),!0===s&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}const e=this.scheduleUpdate();return null!=e&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(const[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}const e=this.constructor.elementProperties;if(e.size>0)for(const[t,i]of e){const{wrapped:e}=i,s=this[t];!0!==e||this._$AL.has(t)||void 0===s||this.C(t,void 0,i,s)}}let e=!1;const t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};v.elementStyles=[],v.shadowRootOptions={mode:"open"},v[_("elementProperties")]=new Map,v[_("finalized")]=new Map,g?.({ReactiveElement:v}),(m.reactiveElementVersions??=[]).push("2.1.2");const x=globalThis,k=e=>e,$=x.trustedTypes,S=$?$.createPolicy("lit-html",{createHTML:e=>e}):void 0,M="$lit$",A=`lit$${Math.random().toFixed(9).slice(2)}$`,E="?"+A,z=`<${E}>`,C=document,P=()=>C.createComment(""),N=e=>null===e||"object"!=typeof e&&"function"!=typeof e,T=Array.isArray,W="[ \t\n\f\r]",I=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,L=/-->/g,R=/>/g,F=RegExp(`>|${W}(?:([^\\s"'>=/]+)(${W}*=${W}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,"g"),O=/'/g,D=/"/g,q=/^(?:script|style|textarea|title)$/i,B=e=>(t,...i)=>({_$litType$:e,strings:t,values:i}),V=B(1),j=B(2),K=Symbol.for("lit-noChange"),H=Symbol.for("lit-nothing"),Z=new WeakMap,U=C.createTreeWalker(C,129);function Q(e,t){if(!T(e)||!e.hasOwnProperty("raw"))throw Error("invalid template strings array");return void 0!==S?S.createHTML(t):t}const G=(e,t)=>{const i=e.length-1,s=[];let n,o=2===t?"<svg>":3===t?"<math>":"",r=I;for(let t=0;t<i;t++){const i=e[t];let a,l,c=-1,d=0;for(;d<i.length&&(r.lastIndex=d,l=r.exec(i),null!==l);)d=r.lastIndex,r===I?"!--"===l[1]?r=L:void 0!==l[1]?r=R:void 0!==l[2]?(q.test(l[2])&&(n=RegExp("</"+l[2],"g")),r=F):void 0!==l[3]&&(r=F):r===F?">"===l[0]?(r=n??I,c=-1):void 0===l[1]?c=-2:(c=r.lastIndex-l[2].length,a=l[1],r=void 0===l[3]?F:'"'===l[3]?D:O):r===D||r===O?r=F:r===L||r===R?r=I:(r=F,n=void 0);const h=r===F&&e[t+1].startsWith("/>")?" ":"";o+=r===I?i+z:c>=0?(s.push(a),i.slice(0,c)+M+i.slice(c)+A+h):i+A+(-2===c?t:h)}return[Q(e,o+(e[i]||"<?>")+(2===t?"</svg>":3===t?"</math>":"")),s]};class Y{constructor({strings:e,_$litType$:t},i){let s;this.parts=[];let n=0,o=0;const r=e.length-1,a=this.parts,[l,c]=G(e,t);if(this.el=Y.createElement(l,i),U.currentNode=this.el.content,2===t||3===t){const e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;null!==(s=U.nextNode())&&a.length<r;){if(1===s.nodeType){if(s.hasAttributes())for(const e of s.getAttributeNames())if(e.endsWith(M)){const t=c[o++],i=s.getAttribute(e).split(A),r=/([.?@])?(.*)/.exec(t);a.push({type:1,index:n,name:r[2],strings:i,ctor:"."===r[1]?ie:"?"===r[1]?se:"@"===r[1]?ne:te}),s.removeAttribute(e)}else e.startsWith(A)&&(a.push({type:6,index:n}),s.removeAttribute(e));if(q.test(s.tagName)){const e=s.textContent.split(A),t=e.length-1;if(t>0){s.textContent=$?$.emptyScript:"";for(let i=0;i<t;i++)s.append(e[i],P()),U.nextNode(),a.push({type:2,index:++n});s.append(e[t],P())}}}else if(8===s.nodeType)if(s.data===E)a.push({type:2,index:n});else{let e=-1;for(;-1!==(e=s.data.indexOf(A,e+1));)a.push({type:7,index:n}),e+=A.length-1}n++}}static createElement(e,t){const i=C.createElement("template");return i.innerHTML=e,i}}function J(e,t,i=e,s){if(t===K)return t;let n=void 0!==s?i._$Co?.[s]:i._$Cl;const o=N(t)?void 0:t._$litDirective$;return n?.constructor!==o&&(n?._$AO?.(!1),void 0===o?n=void 0:(n=new o(e),n._$AT(e,i,s)),void 0!==s?(i._$Co??=[])[s]=n:i._$Cl=n),void 0!==n&&(t=J(e,n._$AS(e,t.values),n,s)),t}class X{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){const{el:{content:t},parts:i}=this._$AD,s=(e?.creationScope??C).importNode(t,!0);U.currentNode=s;let n=U.nextNode(),o=0,r=0,a=i[0];for(;void 0!==a;){if(o===a.index){let t;2===a.type?t=new ee(n,n.nextSibling,this,e):1===a.type?t=new a.ctor(n,a.name,a.strings,this,e):6===a.type&&(t=new oe(n,this,e)),this._$AV.push(t),a=i[++r]}o!==a?.index&&(n=U.nextNode(),o++)}return U.currentNode=C,s}p(e){let t=0;for(const i of this._$AV)void 0!==i&&(void 0!==i.strings?(i._$AI(e,i,t),t+=i.strings.length-2):i._$AI(e[t])),t++}}class ee{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,i,s){this.type=2,this._$AH=H,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=i,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode;const t=this._$AM;return void 0!==t&&11===e?.nodeType&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=J(this,e,t),N(e)?e===H||null==e||""===e?(this._$AH!==H&&this._$AR(),this._$AH=H):e!==this._$AH&&e!==K&&this._(e):void 0!==e._$litType$?this.$(e):void 0!==e.nodeType?this.T(e):(e=>T(e)||"function"==typeof e?.[Symbol.iterator])(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==H&&N(this._$AH)?this._$AA.nextSibling.data=e:this.T(C.createTextNode(e)),this._$AH=e}$(e){const{values:t,_$litType$:i}=e,s="number"==typeof i?this._$AC(e):(void 0===i.el&&(i.el=Y.createElement(Q(i.h,i.h[0]),this.options)),i);if(this._$AH?._$AD===s)this._$AH.p(t);else{const e=new X(s,this),i=e.u(this.options);e.p(t),this.T(i),this._$AH=e}}_$AC(e){let t=Z.get(e.strings);return void 0===t&&Z.set(e.strings,t=new Y(e)),t}k(e){T(this._$AH)||(this._$AH=[],this._$AR());const t=this._$AH;let i,s=0;for(const n of e)s===t.length?t.push(i=new ee(this.O(P()),this.O(P()),this,this.options)):i=t[s],i._$AI(n),s++;s<t.length&&(this._$AR(i&&i._$AB.nextSibling,s),t.length=s)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){const t=k(e).nextSibling;k(e).remove(),e=t}}setConnected(e){void 0===this._$AM&&(this._$Cv=e,this._$AP?.(e))}}class te{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,i,s,n){this.type=1,this._$AH=H,this._$AN=void 0,this.element=e,this.name=t,this._$AM=s,this.options=n,i.length>2||""!==i[0]||""!==i[1]?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=H}_$AI(e,t=this,i,s){const n=this.strings;let o=!1;if(void 0===n)e=J(this,e,t,0),o=!N(e)||e!==this._$AH&&e!==K,o&&(this._$AH=e);else{const s=e;let r,a;for(e=n[0],r=0;r<n.length-1;r++)a=J(this,s[i+r],t,r),a===K&&(a=this._$AH[r]),o||=!N(a)||a!==this._$AH[r],a===H?e=H:e!==H&&(e+=(a??"")+n[r+1]),this._$AH[r]=a}o&&!s&&this.j(e)}j(e){e===H?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}}class ie extends te{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===H?void 0:e}}class se extends te{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==H)}}class ne extends te{constructor(e,t,i,s,n){super(e,t,i,s,n),this.type=5}_$AI(e,t=this){if((e=J(this,e,t,0)??H)===K)return;const i=this._$AH,s=e===H&&i!==H||e.capture!==i.capture||e.once!==i.once||e.passive!==i.passive,n=e!==H&&(i===H||s);s&&this.element.removeEventListener(this.name,this,i),n&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){"function"==typeof this._$AH?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}}class oe{constructor(e,t,i){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(e){J(this,e)}}const re={I:ee},ae=x.litHtmlPolyfillSupport;ae?.(Y,ee),(x.litHtmlVersions??=[]).push("3.3.3");const le=globalThis;let ce=class extends v{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){const e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){const t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=((e,t,i)=>{const s=i?.renderBefore??t;let n=s._$litPart$;if(void 0===n){const e=i?.renderBefore??null;s._$litPart$=n=new ee(t.insertBefore(P(),e),e,void 0,i??{})}return n._$AI(e),n})(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return K}};ce._$litElement$=!0,ce.finalized=!0,le.litElementHydrateSupport?.({LitElement:ce});const de=le.litElementPolyfillSupport;de?.({LitElement:ce}),(le.litElementVersions??=[]).push("4.2.2");const he=Number.NaN;class ue{constructor(){this.ts=new Float64Array(32),this.vs=new Float64Array(32),this.count=0}get length(){return this.count}oldest(){return this.count>0?this.ts[0]:void 0}push(e,t){if(!Number.isFinite(e))return;const i=null!==t&&Number.isFinite(t)?t:he;if(0===this.count||e>this.ts[this.count-1])return void this.insertAt(this.count,e,i);const s=this.lowerBound(e);s<this.count&&this.ts[s]===e?this.vs[s]=i:this.insertAt(s,e,i)}mean(e,t){if(0===this.count||t<=e)return null;let i=this.upperBound(e),s=i>0?this.vs[i-1]:he,n=e,o=0,r=0;for(;i<this.count&&this.ts[i]<=t;i++){const e=this.ts[i];Number.isNaN(s)||(o+=s*(e-n),r+=e-n),s=this.vs[i],n=e}return Number.isNaN(s)||(o+=s*(t-n),r+=t-n),r>0?o/r:null}has(e){const t=this.lowerBound(e);return t<this.count&&this.ts[t]===e}removeGap(e){const t=this.lowerBound(e);t>=this.count||this.ts[t]!==e||!Number.isNaN(this.vs[t])||(this.ts.copyWithin(t,t+1,this.count),this.vs.copyWithin(t,t+1,this.count),this.count--)}prune(e){const t=this.upperBound(e)-1;t>0&&this.dropOldest(t)}insertAt(e,t,i){let s=e;if(this.count===this.ts.length)if(this.count<512)this.grow();else{if(0===s)return;this.dropOldest(1),s--}s<this.count&&(this.ts.copyWithin(s+1,s,this.count),this.vs.copyWithin(s+1,s,this.count)),this.ts[s]=t,this.vs[s]=i,this.count++}grow(){const e=Math.min(512,2*this.ts.length),t=new Float64Array(e),i=new Float64Array(e);t.set(this.ts.subarray(0,this.count)),i.set(this.vs.subarray(0,this.count)),this.ts=t,this.vs=i}dropOldest(e){this.ts.copyWithin(0,e,this.count),this.vs.copyWithin(0,e,this.count),this.count-=e}lowerBound(e){let t=0,i=this.count;for(;t<i;){const s=t+i>>1;this.ts[s]<e?t=s+1:i=s}return t}upperBound(e){let t=0,i=this.count;for(;t<i;){const s=t+i>>1;this.ts[s]<=e?t=s+1:i=s}return t}}class me{constructor(e){this.series=new Map,this.gaps=[],this.windowMs=Number.isFinite(e)&&e>0?e:0}push(e,t,i){let s=this.series.get(e);void 0===s&&(s=new ue,this.series.set(e,s)),s.push(t,i)}markGap(e,t=e){if(!Number.isFinite(e))return;const i=new Map;for(const[t,s]of this.series){const n=s.has(e)?e+1:e;s.push(n,null),i.set(t,n)}this.gaps.push({t:e,markedAt:t,at:i})}healGaps(e,t){const i=new Set(t),s=[];for(const t of this.gaps)if(t.markedAt>e)s.push(t);else{for(const[e,s]of t.at)i.has(e)&&(this.series.get(e)?.removeGap(s),t.at.delete(e));t.at.size>0&&s.push(t)}this.gaps=s}mean(e,t,i){const s=this.series.get(e);return void 0===s?null:s.mean(i-t,i)}status(e){const t=e-this.windowMs;let i,s=this.series.size>0;for(const e of this.series.values()){const n=e.oldest();void 0!==n?((void 0===i||n>i)&&(i=n),n>t&&(s=!1)):s=!1}return void 0===i?{complete:!1}:{complete:s,since:i}}prune(e){const t=e-this.windowMs;for(const e of this.series.values())e.prune(t);this.gaps=this.gaps.filter(e=>e.t>=t)}sampleCount(e){return this.series.get(e)?.length??0}}function fe(e){if("string"!=typeof e)return null;const t=Number.parseFloat(e);return Number.isFinite(t)?t:null}function pe(e){if(null===e||"object"!=typeof e)return null;const{s:t,lu:i}=e;return"number"==typeof i&&Number.isFinite(i)?{t:Math.round(1e3*i),v:fe(t)}:null}async function ge(e,t,i,s=5e3,n=Date.now()){const o={};if(0===t.length)return o;const r=n,a=r-6e4*i,l=e.callWS({type:"history/history_during_period",start_time:new Date(a).toISOString(),end_time:new Date(r).toISOString(),entity_ids:t,minimal_response:!0,no_attributes:!0});let c;const d=new Promise((e,n)=>{c=setTimeout(()=>{n(new Error(`EnerLens: history/history_during_period did not answer within ${s} ms (${t.length} entities, ${i} min) - falling back to live buffering`))},s)});let h;try{h=await Promise.race([l,d])}finally{void 0!==c&&clearTimeout(c)}if(null===h||"object"!=typeof h)return o;const u=h;for(const e of t){const t=u[e];if(!Array.isArray(t))continue;const i=[];for(const e of t){const t=pe(e);null!==t&&i.push(t)}i.sort((e,t)=>e.t-t.t),o[e]=i}return o}function _e(e){if(void 0===e||""===e.trim())return;const t=Number(e);return Number.isFinite(t)?t:void 0}function we(e){const t=new Set;for(const i of e)for(const e of Object.values(i.indicators?.slots??{}))t.add(e.entity);return[...t]}class ye{constructor(){this.known=new Map,this.asked=new Set}observe(e,t){for(const i of we(t)){const t=e.states[i],s=_e(t?.state);if(void 0!==s){const e=Date.parse(t?.last_updated||t?.last_changed||""),n=t?.attributes?.unit_of_measurement;this.known.set(i,{value:s,t:Number.isFinite(e)?e:Date.now(),unit:"string"==typeof n?n:void 0})}}}state(e,t){const i=e.states[t],s=_e(i?.state),n=i?.attributes?.unit_of_measurement;if(void 0!==s)return{value:s,stale:!1,unit:"string"==typeof n?n:void 0};const o=this.known.get(t);return o?{value:o.value,stale:!0,since:o.t,unit:o.unit}:{stale:!1}}missing(e,t){return we(t).filter(t=>!this.asked.has(t)&&!this.known.has(t)&&void 0===_e(e.states[t]?.state))}async prefill(e,t,i=5e3){if(0===t.length)return;for(const e of t)this.asked.add(e);const s=Date.now(),n=e.callWS({type:"history/history_during_period",start_time:new Date(s-864e6).toISOString(),end_time:new Date(s).toISOString(),entity_ids:[...t],minimal_response:!0,no_attributes:!0});let o;n.catch(()=>{});const r=new Promise((e,t)=>{o=setTimeout(()=>t(new Error("EnerLens: charge history timed out")),i)});let a;try{a=await Promise.race([n,r])}finally{void 0!==o&&clearTimeout(o)}if(null!==a&&"object"==typeof a)for(const e of t){const t=a[e];if(!Array.isArray(t))continue;let i;for(const e of t){const t="string"==typeof e.s?_e(e.s):void 0,s="number"==typeof e.lc?e.lc:e.lu;if(void 0===t||"number"!=typeof s)continue;const n=1e3*s;(!i||n>i.t)&&(i={value:t,t:n})}i&&!this.known.has(e)&&this.known.set(e,i)}}}const be={solar:"var(--energy-solar-color, #ff9800)",house:"var(--primary-color)",grid_import:"var(--energy-grid-consumption-color, #488fc2)",grid_export:"var(--energy-grid-return-color, #8353d1)",battery_charge:"var(--energy-battery-in-color, #f06292)",battery_discharge:"var(--energy-battery-out-color, #4db6ac)",rest:"#7d7d7d"},ve=Object.freeze([{at:0,color:"#e53935"},{at:50,color:"#fdd835"},{at:100,color:"#43a047"}]),xe=Object.freeze(["#7e57c2","#26a69a","#ec407a","#8d6e63","#5c6bc0","#ffca28","#66bb6a","#78909c","#ab47bc","#29b6f6"]),ke=/^#([\da-f])([\da-f])([\da-f])$/i,$e=/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i,Se=/^rgba?\(([^)]*)\)$/i;function Me(e){const t=e.trim(),i=ke.exec(t);if(i){const[,e,t,s]=i;return{r:Number.parseInt(e+e,16),g:Number.parseInt(t+t,16),b:Number.parseInt(s+s,16),a:1}}const s=$e.exec(t);if(s){const[,e,t,i]=s;return{r:Number.parseInt(e,16),g:Number.parseInt(t,16),b:Number.parseInt(i,16),a:1}}const n=Se.exec(t);if(n){const e=n[1].replace(/\//g," ").split(/[\s,]+/).filter(Boolean).map(Number);return e.length<3||e.some(e=>!Number.isFinite(e))?null:{r:e[0],g:e[1],b:e[2],a:e.length>3?e[3]:1}}return null}function Ae(e,t,i){if(0===t.length)return"";const s=[...t].sort((e,t)=>e.at-t.at);if(1===s.length||!Number.isFinite(e))return s[0].color;let n=0;for(;n<s.length-2&&s[n+1].at<=e;)n++;const o=s[n],r=s[n+1],a=r.at-o.at,l=0===a?0:Math.min(1,Math.max(0,(e-o.at)/a));if(l<=0)return o.color;if(l>=1)return r.color;const c=Me(i?i(o.color):o.color),d=Me(i?i(r.color):r.color);return c&&d?function({r:e,g:t,b:i,a:s}){const n=e=>Math.min(255,Math.max(0,Math.round(e))),o=`${n(e)}, ${n(t)}, ${n(i)}`;return s>=1?`rgb(${o})`:`rgba(${o}, ${s})`}(function(e,t,i){return{r:e.r+(t.r-e.r)*i,g:e.g+(t.g-e.g)*i,b:e.b+(t.b-e.b)*i,a:e.a+(t.a-e.a)*i}}(c,d,l)):l<.5?o.color:r.color}function Ee(e){const t=/^var\((--[^,)]+)/.exec(e.trim());if(!t||"undefined"==typeof getComputedStyle)return e;return getComputedStyle(document.documentElement).getPropertyValue(t[1]).trim()||e}function ze(e,t){const i=e.trim();if(""===i)return null;const s=(t?Me(t(i)):null)??Me(i);if(s){const e=e=>Math.min(255,Math.max(0,Math.round(e))).toString(16).padStart(2,"0");return`#${e(s.r)}${e(s.g)}${e(s.b)}`}const n=function(e){const t=/^var\(\s*--[^,)]+,([\s\S]+)\)$/.exec(e.trim()),i=t?.[1].trim();return i||null}(i);return n?ze(n,t):null}function Ce(e,t=0){const i=Me(e);if(!i)return{h:t,s:0,v:0};const s=i.r/255,n=i.g/255,o=i.b/255,r=Math.max(s,n,o),a=r-Math.min(s,n,o);let l=t;return a>0&&(l=r===s?(n-o)/a%6*60:r===n?60*((o-s)/a+2):60*((s-n)/a+4)),{h:(l+360)%360,s:0===r?0:a/r,v:r}}function Pe({h:e,s:t,v:i}){const s=(e%360+360)%360,n=Math.min(1,Math.max(0,t)),o=Math.min(1,Math.max(0,i)),r=o*n,a=r*(1-Math.abs(s/60%2-1)),l=o-r,c=Math.floor(s/60)%6,[d,h,u]=[[r,a,0],[a,r,0],[0,r,a],[0,a,r],[a,0,r],[r,0,a]][c],m=e=>Math.round(255*(e+l)).toString(16).padStart(2,"0");return`#${m(d)}${m(h)}${m(u)}`}function Ne({h:e,s:t,v:i}){const s=i*(1-t/2),n=Math.min(s,1-s);return{h:e,s:0===n?0:(i-s)/n,l:s}}function Te({h:e,s:t,l:i}){const s=i+t*Math.min(i,1-i);return{h:e,s:0===s?0:2*(1-i/s),v:s}}function We(e,t){return"direction"===e.colors.arrows?e.colors[t]:"grid_import"===t||"battery_discharge"===t?"var(--error-color, #db4437)":"var(--success-color, #43a047)"}const Ie={en:{node:{solar:"Solar",grid:"Grid",house:"House",battery:"Battery",grid_import:"Grid · import",grid_export:"Grid · export",battery_charging:"Battery · charging",battery_discharging:"Battery · discharging",derived_suffix:"· calculated",derived_alone:"calculated",partial:"without {names}",no_grid:"no grid"},list:{rest:"Other",title:"Consumers",show_all:"Show every consumer, even without power",filter_on:"Show active consumers only",charge_label:"State of charge",charge:"{label} {value}",charge_stale:"{label} {value} · as of {time}",charge_unknown:"{label} unknown",indicator_now:"{text} · now",history_tip:"{hours} h · max {max} (5-min mean)"},view:{now:"Now",average:"Ø {minutes} min",off_in_period:"Averages only apply to the kW view",since:"since {time}",chip:"View: {mode}, next: {next}",cache_reset:"Clear energy cache"},energy:{today:"Today",yesterday:"Yesterday","24h":"24 h",week:"Week",last_week:"Last week","7d":"7 days",month:"Month",last_month:"Last month","30d":"30 days",year:"Year","365d":"365 days",from:"{period} from {date}",chip:"Energy: {mode}, next: {next}",filled:"{percent} of the time filled in from neighbouring values",since:"Statistics only from {date}",none:"No statistics",rest:"Includes filled-in, later or missing consumer values",late:"Statistics only from {date}; the period counts from then",late_by:"{sensor} has statistics only from {date}; the period counts from then for all",early:"The card counts only from {date}, as {sensor} has statistics only from then; only so does the balance add up. The grey bars before are measured but not in the card's figure (there {values}).",early_plain:"The card counts only from {date}, as {sensor} has statistics only from then; only so does the balance add up. The grey bars before are measured but not in the card's figure.",no_statistics:"Energy mode: not every main sensor (solar, grid, battery, house) has long-term statistics; the card stays with power.",fixed:"Energy: {period}"},state:{unavailable:"—"},error:{config:{object:"{field} must be a mapping.",string:"{field} must be a non-empty text.",boolean:"{field} must be true or false.",number:"{field} must be a number.",list:"{field} must be a list.",non_empty:"{field} must not be empty.",enum:"{field} must be one of: {allowed}.",min:"{field} must be at least {min}.",positive:"{field} must be greater than 0.",missing_entities:"{field} is missing: at least three of the four balance quantities must be configured as sensors.",mixed_form:"{field}: use either an entity id, the entity/invert form, the two-entity form or derived - not a mixture.",two_derived:"Only one balance quantity may be derived; {field} would be the second one.",soc_without_battery:"{field} has no effect without entities.battery and is ignored.",soc_stops:"{field} needs at least two stops in ascending order, the first at 0 and the last at 100.",soc_stop_entry:"{field} needs a numeric at value and a colour.",consumer_entity:"{field} has no entity and is skipped.",duplicate_consumer:"{field}: entity {entity} is listed more than once; the later entry is skipped.",solar_house:'{field}: only "excluded" (not part of the house value) is allowed; the value is ignored.',pv_scale:'{field}: "% kWp" needs kwp on every source, "100%" at least two sources; the card uses what is possible.',unknown_key:"Unknown option {field} - ignored.",order_fixed:"{first} must be less than {second} - {second} was raised to {value}.",clamped:"{field} must be between {min} and {max} - {value} is used.",grid_status_no_outage:"{field} needs an entity and at least one outage state - without them the grid status is ignored.",empty_choice:"{field}: an empty list counts as not set; the default applies.",energy_derived:"{field}: the energy mode does not work with a derived grid or battery; it stays off.",charge_no_soc:"{field} has no soc entity and is ignored.",charge_no_plugged:"{field}: show plugged needs a plugged entity - listed by power instead.",condition_incomplete:"{field} needs an entity, an operator and a value - shown by power until then.",condition_number:"{field}: {operator} compares with exactly one number - the condition is never met.",unknown_type:"{field}: unknown type - the entry is skipped.",rest_twice:"{field}: a further rest entry - only the first one is used.",rest_not_here:"{field} does not apply to the rest and is ignored.",rest_both:"{field} and the rest entry both set this - the entry is used.",show_twice:"{field}: show and charge.show are both set - show is used, charge.show ignored.",values_not_list:"{field} is not a list and is ignored.",extra_no_entity:"{field} has no entity and is ignored.",not_for_node:"{field} does not exist for this node and is ignored.",rounded:"{field}: whole numbers only - rounded to {value}.",order_used:"{field}: to keep the order, the card uses {value}.",clamped_min:"{field} must be at least {min} - {value} is used.",unknown_value:"{field}: unknown value, allowed are {allowed} - the card uses the default.",indicator_no_entity:"{field} has no entity and is ignored.",idle_value_missing:"{field}: idle_value {slot} is not configured - the value column shows the power.",indicators_twice:"{field}: indicators and charge are both set - indicators is used, charge ignored.",value_not_entry:"{field} is not an entry and is ignored."}},editor:{title:"Title",entities:"Main entities",solar:"Solar power",grid:"Grid power",house:"House consumption",battery:"Battery power",battery_soc:"State of charge",consumers:"Consumers",entity:"Entity",name:"Name",color:"Colour",display:"Display",max_consumers:"Maximum consumers",min_consumer_w:"Minimum power (W)",update_interval_s:"Update interval (seconds)",rest_label:"Label for the remainder",list_enabled:"Show consumer list",list_always_below:"List always below",list_always_below_both:"Lists always below",content_max_width:"Maximum content width",content_align:"Content alignment",content_align_left:"Left",content_align_center:"Centre",content_align_right:"Right",ring_enabled:"Show consumer ring",ring_animation:"Consumer ring animation",ring_overtake:"Overtake",ring_fade:"Cross-fade colours",ring_jump:"Jump",view:"View",mode_current:"Current",mode_short:"Short average",mode_long:"Long average",avg_short_minutes:"Short window (minutes)",avg_long_minutes:"Long window (minutes)",energy_periods:"Available values",energy_today:"Today",energy_yesterday:"Yesterday",energy_24h:"24 h",energy_week:"Week",energy_last_week:"Last week",energy_7d:"7 days",energy_month:"Month",energy_last_month:"Last month",energy_30d:"30 days",energy_year:"Year",energy_365d:"365 days",flow:"Flows",inactive_lines:"Lines without flow",lines_show:"Show",lines_dim:"Dim",lines_hide:"Hide",animation:"Motion",anim_auto:"Follow system setting",anim_on:"Always",anim_off:"Off",design:"Look of the dots",design_none:"Plain dots",dot_size:"Dot size",line_width:"Line width",invert:"Flip sign",source_entity:"One entity",source_split_grid:"Two entities (import / export)",source_split_battery:"Two entities (discharge / charge)",source_derived:"Derived from the other quantities",source_none:"No battery",grid_import:"Import",grid_export:"Export",battery_discharge:"Discharge",battery_charge:"Charge",colors:"Colours",icons:"Icons",color_solar:"Solar",color_house:"House",color_grid_import:"Grid · import",color_grid_export:"Grid · export",color_battery_charge:"Battery · charging",color_battery_discharge:"Battery · discharging",color_rest:"Remainder",color_reset:"Reset to default",color_default:"Default",color_css:"CSS",color_pick:"Pick a colour",color_hue:"Hue",color_sv:"Saturation and brightness",color_hex:"Hex value",color_mode:"Notation",color_used:"Used in this card",colors_consumers:"Consumers",colors_soc:"State of charge",yaml_only:"Only editable in YAML - the values there are not in a form this editor can show.",color_at:"At percent",color_remove:"Remove stop",color_add_stop:"Add stop",min_w:"Minimum power (W)",icon:"Icon",peak_w:"System peak power (W)",flow_fine:"Fine-tune the motion",slow_below_w:"Speed up from (W)",more_dots_above_w:"More dots from (W)",max_dots_at_w:"All dots from (W)",max_dots:"Maximum dots",slow_s:"Resting pace (seconds per lap)",fast_s:"Full speed (seconds per lap)",full_speed_w:"Full speed from (W)",power_unit:"Show power in",power_kw:"Kilowatts (kW)",power_w:"Watts (W), whole numbers",power_decimals:"Decimals (kW)",grid_status_section:"Grid outage (optional)",grid_status:"Grid status entity",grid_status_outage:"States that mean: no grid",grid_status_ok:"States that mean: grid is there",layout:"Arrangement",layout_cross:"Cross",layout_square_right:"Square · solar right",layout_square_left:"Square · solar left",layout_triangle:"Triangle · house centre",layout_triangle_battery:"Triangle · battery centre",flow_lines:"Line form",flow_radial:"Radial lines from the circle",lines_curved:"Curved",lines_straight:"Straight",appearance:"Card appearance",appearance_auto:"Follow the theme",appearance_light:"Light",appearance_dark:"Dark",rest:"Remainder",dot_color:"Colour of the dots",colors_dots:"Dots",dot_color_follow:"Dots in the colour of their line",colors_arrows:"Arrows",arrow_colors_red_green:"Arrows red/green: import and discharge red, export and charge green (otherwise in their direction's colour) - in energy mode and the detail window",power_auto:"Automatic",power_digits:"Significant digits",consumer_add:"Add consumer",consumer_new:"New consumer",consumer_remove:"Remove consumer",charge:"State of charge",consumer_show:"Show in the list",consumer_up:"Move up",consumer_down:"Move down",nodes:"Main entities: labels & extra values",node_show_name:"Show name",node_show_state:"Show state word",node_in_energy:"Show in the energy mode too",node_inside_entity:"Extra value in the circle",node_inside_position:"Position in the circle",node_inside_decimals:"Digits",node_inside_size:"Size",node_inside_weight:"Font weight",node_label_entity:"Extra value with the label",node_label_prefix:"Prefix",node_label_decimals:"Digits",node_label_size:"Size",node_label_weight:"Font weight",position_above:"above the icon",position_below:"below the value",decimals_ha:"As in Home Assistant",decimals_0:"0 decimals",decimals_1:"1 decimal",decimals_2:"2 decimals",decimals_3:"3 decimals",decimals_sig2:"2 significant digits",decimals_sig3:"3 significant digits",decimals_sig4:"4 significant digits",weight_normal:"normal",weight_medium:"medium",weight_bold:"bold",colors_extras:"Extra values",color_extra_inside:"{node} · in the circle",color_extra_label:"{node} · with the label",colors_hint:"Colours are set further down, in the group “Colours”.",group_smoothing:"Smoothing",group_energy:"Power/energy",group_scope:"List scope",modes:"Available values",scope:"Available values",energy_power:"Power",scope_filtered:"Filtered",scope_full:"Complete",quick_buttons:"Quick buttons",note_min:"At least {min}.",note_max:"At most {max}.",note_integer:"Whole numbers only.",note_order:"The order is wrong.",note_order_avg_short_minutes:"The short window must be shorter than the long one.",note_order_avg_long_minutes:"The long window must be longer than the short one.",note_order_fast_s:"The fast cycle must be shorter than the slow one.",note_order_slow_s:"The slow cycle must be longer than the fast one.",note_order_min_w:"Must lie below the thresholds for the dots.",note_order_slow_below_w:"The thresholds must grow from top to bottom.",note_order_more_dots_above_w:"The thresholds must grow from top to bottom.",note_order_max_dots_at_w:"The thresholds must grow from top to bottom.",note_order_full_speed_w:"Must be above the threshold for slow dots.",source_sources:"Several sources (one per inverter)",solar_sources:"PV sources",source_add:"Add source",source_remove:"Remove source",pv_source_entity:"Entity",pv_source_name:"Name",pv_source_kwp:"Peak power (kWp)",pv_source_icon:"Icon",pv_source_excluded:"Not part of the house value",list_solar:"Show PV list",list_solar_always:"Always show all PV sources",ring_solar:"Show PV ring",group_pv_scale:"PV scale",pv_scales:"Values offered",pv_scale_share:"100%",pv_scale_peak:"% kWp",group_quick_style:"All quick buttons",quick_style:"Style",quick_style_segment:"Segment buttons",quick_style_segment_compact:"Segment buttons, compact",quick_style_single:"Single buttons",expanded_modes:"Expand",expanded_energy_periods:"Expand",energy_highlight:"Highlight the energy mode in colour",expanded_pv_scales:"Expand",expanded_scope:"Expand",consumer_position:"Position in the list",position_sorted:"By power",position_top:"Top",position_bottom:"Bottom",show_power:"By power (default)",show_always:"Always",show_condition:"Condition",condition_entity:"Sensor",condition_operator:"Operator",condition_values:"Value(s)",condition_number:"Value",consumer_display:"Display",highlight_bold:"Bold",highlight_band:"Colour band",operator_0:"equal to",operator_1:"not equal to",operator_2:"greater than",operator_3:"less than",operator_4:"at least",operator_5:"at most",indicators:"Indicators (ring, bars & fill)",indicator_ring:"Icon ring",indicator_bar_top:"Bar at the top",indicator_bar_bottom:"Bar at the bottom",indicator_fill:"Icon fill",indicator_entity:"Entity",indicator_label_ring:"Label",indicator_label_other:"Label",indicator_min:"Min",indicator_max:"Max",idle_value:"Show without power",idle_power:"Power",in_energy:"Show extra values and indicators in the energy mode too",highlight:"Highlight",incomplete:"{name}: not completely chosen yet.",held:"{message} The preview shows the last valid state; nothing is written until this is completed.",rest_entry:"Rest – what the listed consumers do not explain",entry_ignored:"Skipped by the card (only one rest entry counts, unknown types none).",values:"Extra values",value_entity:"Entity",value_prefix:"Prefix",value_decimals:"Decimals",value_add:"Add extra value",value_remove:"Remove extra value",value_up:"Move extra value up",value_down:"Move extra value down",list_consumer_frame:"Frame around consumer entries",list_solar_frame:"Frame around PV rows",list_arc:"Arched list",list_history_consumers:"History line for consumers",list_history_solar:"History line for PV rows",list_history_place:"Place of the history line",list_history_hours:"Span of the history line",history_place_auto:"automatic",history_place_inline:"next to the power",history_place_below:"below the row",entry_frame:"Frame around this entry",value_place:"Line {line} · {side}",value_left:"left, under the name",value_right:"right, under the power",value_placeholder:"empty",badge_ring:"Ring",badge_bars:"Bars",badge_fill:"Fill",badge_indicator:"Indicator",badge_indicators:"Indicators"},editor_help:{min_consumer_w:"Consumers below this power are hidden and counted towards the remainder. Default: 10 W.",max_consumers:"Only the strongest consumers are listed; the rest are counted together. Empty = all (default).",update_interval_s:"How often the list reorders. The figures themselves update immediately. Default: 5 seconds.",rest_label:'Name for the part that is not measured individually. Default: "Other".',design:"How the travelling dots look. “Plain dots” is a circle and nothing else; the others give it a lighter core and, depending on the design, a glow. Speed and the number of dots follow the power, not the design. Default: plain dots.",dot_size:"100 % is the size of the dots on a card with large nodes. Smaller cards - the list beside the drawing, a phone - take somewhat smaller dots on their own. Default: 100 %.",line_width:"100 % is 3 px for the connections and 2 px for the lines to the list on a card with large nodes. Smaller cards take somewhat thinner lines on their own. Default: 100 %.",avg_short_minutes:"Window for the short average. Default: 2.",avg_long_minutes:"Window for the long average. Default: 15.",energy_periods:"What the quick button offers: power, and energy over a period worked out from the statistics of the power sensors. Several ticked: each tap steps on. One ticked: fixed, no button. Default: power, today, 24 h, week – but only when solar, grid, battery and house have statistics, otherwise power alone. Grid and battery with two sensors show both directions; with one signed sensor the grid shows its balance and the battery no figure. Year and 365 days: the card loads the daily figures for them in the background and keeps them in the browser.",energy_periods_locked:"Not available with a derived grid or battery.",inactive_lines:'Connections with nothing flowing on them. "Hide" calms the picture at night. Default: show.',animation:'"Follow system setting" respects the device\'s reduce-motion preference - that lives in the operating system, not in Home Assistant. Default: follow system setting.',ring_animation:"How the consumer ring follows a reordered list. “Overtake”: every segment travels to its new place, one moving forward passes on an inner lane. “Cross-fade colours”: the places stay, their colours blend into the new order. “Jump”: no motion, new values show at once. With Motion off the ring always jumps. Default: overtake.",battery_soc:"State of charge in percent. Never averaged.",color:"Any CSS value, e.g. #7e57c2 or var(--primary-color). Empty = automatic.",solar:"Positive = production. If the sensor reports production as negative, flip the sign.",grid:"Positive = import from the grid, negative = export. If your sensor has it the other way round, flip the sign.",house:'Total consumption of the house. Without a sensor of its own, choose "Derived".',battery:"Positive = discharging, negative = charging (Home Assistant's convention). If your sensor has it the other way round, flip the sign.",grid_import:"Import only, as a magnitude ≥ 0.",grid_export:"Export only, as a magnitude ≥ 0.",battery_discharge:"Discharging only, as a magnitude ≥ 0.",battery_charge:"Charging from all sources, as a magnitude ≥ 0.",derived:"Calculated from the other three quantities so the balance adds up. Only one quantity can be derived.",min_w:"From this power on a connection counts as active: dots move, grid and battery show their state. Below it everything is neutral. Default: 10 W.",icon_battery:"Empty = icon follows the state of charge.",peak_w:"One value for the whole motion: at this power the most dots run at their fastest. The three thresholds below derive from it (1/12, 1/3, 1/1) while they are empty. Default 6000 W.",flow_fine:"Only needed when the peak power alone does not do. A set value overrides the one derived from the peak. If the order is wrong, the card raises the second value and says so in the browser console.",slow_below_w:"Below this a single dot runs at resting pace, a little slower the less flows. From here on it gets faster. Default: peak / 12.",more_dots_above_w:"From here on more dots join, independent of the speed. Default: peak / 3.",max_dots_at_w:"From here on as many dots as allowed. In between: more and more dots. Default: peak.",slow_s:"One lap at the lower threshold. Below it a little slower the less flows (up to +30 %). Default 5.",fast_s:"One lap when a lot is flowing. Default 1.8.",max_dots:"How many dots a connection carries at most. Default 5.",full_speed_w:"From here on the dot runs as fast as it gets. In between: one dot, getting faster. Default: same as “More dots from”.",power_unit:"Kilowatts, watts or automatic. “Automatic” picks per value: whole watts below 1000 W, kilowatts above - otherwise a 30 W consumer reads as “0.0 kW”. Default: kilowatts.",power_decimals:"Kilowatts only; watts are always whole numbers. Default 2.",grid_status:"Only if your installation reports an outage - many do not. Without it the card shows no outage; everything else works.",grid_status_outage:"Required. Every integration names its states differently, so nothing is guessed here. Enter the raw state, not the label Home Assistant shows: an enum sensor displays a translated name, so “Not detected” may really be `not_detected`. Picking from the list avoids the question.",grid_status_ok:"Optional. Left empty, the entity's own options minus the outage states count as \\u201cgrid is there\\u201d; anything else, including unavailable, leaves the last state standing.",layout:"Where the four nodes stand. With Square · solar left the PV rows stand left of the drawing and the consumers right of it; on a card too narrow for that, both lists go below. Default: Cross.",flow_lines:"How the connections between the nodes run. Default: curved for the cross, straight for the other arrangements.",flow_radial:"Each line to the list leaves its circle on its own radius, towards its row, and keeps clear of other circles and labels; below the drawing it leaves the house symbol. Off, the lines start at one point while there is room and move apart the tighter it gets. Default: on.",appearance:"Shows this one card light or dark – whatever the theme says, and without touching the rest of the dashboard. It also settles which of its two value sets a flow design takes. “Follow the theme” reads the ground, which works nearly always – but not for themes that paint no card background of their own. Light and dark use Home Assistant's default colours, not those of a custom theme.",icon_rest:"Empty = a plain dot.",dot_color:"Empty = each dot carries the colour of its flow, which is what shows where the energy comes from. A colour here applies to every dot on the card; the lines keep theirs.",power_digits:"How much the number says, not how many places follow the point. With 3: 1.23 kW · 12.3 kW · 123 kW. A decimal place means something different at 1.23 kW than at 123 kW; this keeps what the figure tells constant. Watts are always whole. Default: 3.",consumers_list:"Unfold to edit, drag by the handle to sort. The colour is under “Colours”.",consumer_min_w:"Overrides the global minimum power - say 50 W for a heat pump, so its standby does not count as a consumer.",consumer_show:"From its minimum power a consumer is always listed. 'Always' or a condition keep it there as well, even at 0 W - a wallbox while the car is plugged in, say. Held rows count towards the maximum number of consumers.",node_show_state:"Without the state word only the colour tells export from import, charging from discharging.",node_in_energy:"The extra values stay in the energy mode and show the value of now; the tooltip says “now”. Inside the grid circle import and export take the place, so that field goes. Default: on.",node_inside_entity:"Any entity. The circle only has room for a number and its unit. Always shows the current state, also in the average views.",node_label_entity:"Any entity, right next to the circle. Always shows the current state, also in the average views.",node_label_prefix:'Free text in front of the value, e.g. "Self-sufficiency".',node_inside_decimals:'"As in Home Assistant" uses the display precision from the entity\'s settings. Significant digits apply whatever the unit: 1.23 · 12.3 · 123. Text, money, durations and points in time are not affected - they always look as in Home Assistant.',node_label_decimals:'"As in Home Assistant" uses the display precision from the entity\'s settings. Significant digits apply whatever the unit: 1.23 · 12.3 · 123. Text, money, durations and points in time are not affected - they always look as in Home Assistant.',node_inside_size:"In percent of the node value.",node_label_size:"In percent of the label (12 px).",node_inside_position:"Above the icon the value sits where the battery shows its charge, and tapping it opens its own history. Below the value, tapping opens the node's entity.",modes:"What the quick button offers: now, the short and the long average. Several ticked: each tap steps on. One ticked: fixed, no button. Default: all three.",modes_locked:"Averages exist for power only. Tick “Power” under “Quick button power/energy” to set the smoothing. Until then the card always shows the current reading.",scope:"What the quick button offers: the filtered consumer list or every consumer. Several ticked: each tap switches. One ticked: fixed, no button. Default: both.",list_enabled:"Each consumer as a row beside or below the drawing. Default: on when consumers are set.",ring_enabled:"Ring of the consumers at the house. Default: on when consumers are set.",list_always_below:"Keeps the list under the drawing even when there is room beside it. Default: off.",list_always_below_both:"Keeps the lists under the drawing even when there is room beside them. Default: off.",content_max_width:"On wide dashboards the title, drawing and list stay together as one block instead of spreading across the whole card – the lines to the list do not grow overly long. The card's background stays the full width. In pixels, 400 to 2000. Empty: no limit, the list stands at the card's right edge.",content_align:"Where the limited content stands in the card. Only takes effect when the card is wider than the content width. Default: centre.",quick_buttons:"The buttons in the card's header. For each, what it offers: several values – each tap steps on; one value – fixed, no button.",solar_sources:"Every inverter or string with a sensor of its own; the PV is their sum. A source's colour can be set in YAML (color), otherwise orange tones.",pv_source_kwp:'Needed on every source for the "% kWp" scale. Default: none.',pv_source_excluded:"For sources feeding in past the inverter (balcony plant): their power is added to the measured house value. Default: off.",list_solar:"Each PV source as a row with a fan of its own, above the consumers or, with “Square · solar left”, on the left. A single source is always shown, at night too. Default: off.",list_solar_always:"Every PV source stays in the list, at 0 W too, whatever the list scope. Default: off.",ring_solar:"Ring of the sources at the PV node. Default: on.",pv_scales:'What the quick button offers: "100%" - the ring shows each source\'s share and is always full; "% kWp" - the power relative to peak power. Several ticked: each tap switches. One ticked: fixed, no button. Default: both, as far as possible.',pv_scale_peak_locked:'"% kWp" needs the peak power (kWp) of every source. Enter it under "PV sources" to choose this scale.',pv_scale_share_locked:'"100%" needs at least two sources - with one the ring would always be full.',quick_style:'How the quick buttons look. "Segment buttons, compact" also makes the cycling buttons flatter; "Single buttons" shows with expanded quick buttons. Default: segment buttons.',expanded_modes:"Every value as its own button side by side instead of one button that cycles. Default: off.",expanded_energy_periods:"Every value as its own button side by side instead of one button that cycles. Default: off.",energy_highlight:"In the energy mode the power/energy quick button is filled in the theme's accent colour, so the mode shows at a glance. Default: on.",expanded_pv_scales:"Every value as its own button side by side instead of one button that cycles. Default: off.",expanded_scope:"Filtered and Complete as two buttons instead of one filter button. Default: off.",consumer_position:"Top/bottom gives a consumer a fixed position in the list. With several consumers at the top/bottom, the order of the consumer list here in the editor decides as well.",condition_values:"One or more states; = means 'is one of them', ≠ 'is none of them'. Numbers are compared as numbers.",condition_number:"One number, in the sensor's unit.",consumers_held_limit:"{held} consumers are shown always or by a condition, the maximum is {limit}. No other consumer appears then.",indicator_label_ring:"Empty: State of charge. Shown in the tooltip and the detail window.",indicator_label_other:"Empty: the entity's name. Shown in the tooltip and the detail window.",indicator_min:"Empty = 0. The value at an empty display.",indicator_max:"Empty = 100. The value at a full display.",idle_value:"What is shown as the value while the consumer is below its minimum power, that is, while it is off. With power, that is, while it is on, the power is always shown there. Useful for a wallbox, say: while it is not charging, the car's state of charge is shown instead of the power.",in_energy:"In the energy mode icon ring, bars, icon fill and extra values show the value of now, the tooltip says “now”; the value column keeps showing kWh. Default: on.",rest_min_w:"Below this the rest leaves the list. Empty: the consumers' minimum power. A high value hides power nothing accounts for; the filter button does not lift it.",rest_position:"Only with top/bottom: then its place in this list counts, also among pinned consumers. Otherwise the rest is sorted in by power.",rest_show:'"Always": the rest stays below its minimum power too. Negative, or without a house value, it shows "—". It does not count towards the maximum number of consumers.',values:"Values as text below name and power, two side by side - e.g. today's kWh from an energy meter. The card computes nothing, it shows the entity's state. “Show in the list: always” keeps the row and its values visible at 0 W too. Without an entity the place stays empty - that puts a value under the power on purpose.",entry_frame_all:"Frame is on for all consumer entries.",list_consumer_frame:"Each row of the consumer list - the rest too - gets a rounded frame in its colour, like a pill. While it is off, single entries can still have one, under the entry's “Display”. Default: off.",list_solar_frame:"Each PV row gets a rounded frame in its source's colour, like a pill. Default: off.",list_arc:"All rows of a list - PV rows and consumers - stand on one arc: the rows in the middle stay out, further up and down they move in towards the drawing. Default: off.",list_history_consumers:"A small line in each consumer row, the rest too, shows roughly the power of the last hours - from Home Assistant's statistics. None in the energy mode. Default: off.",list_history_solar:"The same for the PV rows. Default: off.",list_history_place:"Automatic: next to the power where there is room, otherwise below the row. Default: automatic.",list_history_hours:"How far back the line reaches, in whole hours from 1 to 24. Default: 12 h."},outage:{banner:"Island mode — no grid",label:"Grid status"},example:{banner:"Example values — pick your sensors in the editor"},pv_scale:{share:"100%",peak:"% kWp",share_title:"PV: share of each source, the ring is always full",peak_title:"PV: power relative to peak power",peak_period_title:"PV: mean power over the period relative to peak power",chip:"PV scale: {mode}, next: {next}"},detail:{import:"Import",export:"Export",discharge:"Discharge",charge:"Charge",soc:"State of charge",periods:"Period",open:"{name}: open history","48h":"48 h",mean:"Five-minute mean",aggregation:"5-minute mean · band: lowest to highest reading",reading:"reading",consumers:"Consumers",log:"log",all:"all",none:"none",picks:"Pick lines",early_bar:"measured, not in the card's figure"}},de:{node:{solar:"PV",grid:"Netz",house:"Haus",battery:"Batterie",grid_import:"Netz · Bezug",grid_export:"Netz · Einspeisung",battery_charging:"Batterie · lädt",battery_discharging:"Batterie · entlädt",derived_suffix:"· berechnet",derived_alone:"berechnet",partial:"ohne {names}",no_grid:"kein Netz"},list:{rest:"Rest",title:"Verbraucher",show_all:"Alle Verbraucher anzeigen, auch ohne Leistung",filter_on:"Nur aktive Verbraucher anzeigen",charge_label:"Ladestand",charge:"{label} {value}",charge_stale:"{label} {value} · Stand {time}",charge_unknown:"{label} unbekannt",indicator_now:"{text} · jetzt",history_tip:"{hours} h · max. {max} (5-Min-Mittel)"},view:{now:"Jetzt",average:"Ø {minutes} min",off_in_period:"Mittelwerte gibt es nur in der kW-Ansicht",since:"seit {time}",chip:"Ansicht: {mode}, weiter zu {next}",cache_reset:"Energie-Cache löschen"},energy:{today:"Heute",yesterday:"Gestern","24h":"24 h",week:"Woche",last_week:"Letzte Woche","7d":"7 Tage",month:"Monat",last_month:"Letzter Monat","30d":"30 Tage",year:"Jahr","365d":"365 Tage",from:"{period} ab {date}",chip:"Energie: {mode}, weiter zu {next}",filled:"{percent} der Zeit aus Nachbarwerten ergänzt",since:"Statistik erst ab {date}",none:"Keine Statistik",rest:"Enthält ergänzte, spätere oder fehlende Verbraucherwerte",late:"Statistik erst ab {date}, der Zeitraum zählt ab dann",late_by:"{sensor} hat erst ab {date} Statistik, der Zeitraum zählt für alle ab dann",early:"Die Karte zählt erst ab {date}, weil {sensor} erst ab dann Statistik hat; nur so geht die Bilanz auf. Die grauen Balken davor sind gemessen, aber nicht im Wert der Karte (dort {values}).",early_plain:"Die Karte zählt erst ab {date}, weil {sensor} erst ab dann Statistik hat; nur so geht die Bilanz auf. Die grauen Balken davor sind gemessen, aber nicht im Wert der Karte.",no_statistics:"Energie-Modus: Nicht alle Hauptsensoren (PV, Netz, Batterie, Haus) haben eine Langzeitstatistik; die Karte bleibt bei der Leistung.",fixed:"Energie: {period}"},state:{unavailable:"—"},error:{config:{object:"{field} muss ein Objekt sein.",string:"{field} muss ein nicht leerer Text sein.",boolean:"{field} muss true oder false sein.",number:"{field} muss eine Zahl sein.",list:"{field} muss eine Liste sein.",non_empty:"{field} darf nicht leer sein.",enum:"{field} muss einer dieser Werte sein: {allowed}.",min:"{field} muss mindestens {min} sein.",positive:"{field} muss größer als 0 sein.",missing_entities:"{field} fehlt: mindestens drei der vier Bilanzgrößen müssen als Sensor angegeben sein.",mixed_form:"{field}: entweder Entitäts-ID, die entity/invert-Form, die Zwei-Entitäten-Form oder derived - keine Mischform.",two_derived:"Nur eine Bilanzgröße darf abgeleitet werden; {field} wäre die zweite.",soc_without_battery:"{field} ist ohne entities.battery wirkungslos und wird ignoriert.",soc_stops:"{field} braucht mindestens zwei Stützstellen in aufsteigender Reihenfolge, die erste bei 0, die letzte bei 100.",soc_stop_entry:"{field} braucht einen numerischen at-Wert und eine Farbe.",consumer_entity:"{field} hat keine entity und wird übersprungen.",duplicate_consumer:"{field}: die Entität {entity} ist mehrfach angegeben; der weitere Eintrag wird übersprungen.",solar_house:"{field}: erlaubt ist nur „excluded“ (nicht im Hauswert enthalten); der Wert wird ignoriert.",pv_scale:"{field}: „% kWp“ braucht kWp an jeder Quelle, „100 %“ mindestens zwei Quellen; die Karte nimmt, was möglich ist.",unknown_key:"Unbekannte Option {field} - wird ignoriert.",order_fixed:"{first} muss kleiner als {second} sein — {second} wurde auf {value} angehoben.",clamped:"{field} muss zwischen {min} und {max} liegen — es wird {value} verwendet.",grid_status_no_outage:"{field} braucht eine Entität und mindestens einen Ausfall-Zustand — ohne beides wird der Netzstatus ignoriert.",empty_choice:"{field}: Eine leere Liste gilt als nicht gesetzt; es gilt der Standard.",energy_derived:"{field}: Der Energie-Modus geht nicht mit abgeleitetem Netz oder abgeleiteter Batterie; er bleibt aus.",charge_no_soc:"{field} hat keine soc-Entität und wird ignoriert.",charge_no_plugged:"{field}: show plugged braucht eine plugged-Entität - stattdessen nach Leistung.",condition_incomplete:"{field} braucht Entität, Operator und Wert - bis dahin wie nach Leistung.",condition_number:"{field}: {operator} vergleicht mit genau einer Zahl - die Bedingung ist nie erfüllt.",unknown_type:"{field}: unbekannter Typ – der Eintrag wird übersprungen.",rest_twice:"{field}: ein weiterer Rest-Eintrag – nur der erste gilt.",rest_not_here:"{field} gibt es beim Rest nicht und wird ignoriert.",rest_both:"{field} und der Rest-Eintrag setzen beide diesen Wert – der Eintrag gilt.",show_twice:"{field}: show und charge.show sind beide gesetzt - show gilt, charge.show wird ignoriert.",values_not_list:"{field} ist keine Liste und wird ignoriert.",extra_no_entity:"{field} hat keine entity und wird ignoriert.",not_for_node:"{field} gibt es bei diesem Knoten nicht und wird ignoriert.",rounded:"{field}: nur ganze Zahlen – gerundet auf {value}.",order_used:"{field}: Wegen der Reihenfolge rechnet die Karte mit {value}.",clamped_min:"{field} muss mindestens {min} sein – verwendet wird {value}.",unknown_value:"{field}: unbekannter Wert, erlaubt sind {allowed} – die Karte nimmt den Standard.",indicator_no_entity:"{field} hat keine Entität und wird ignoriert.",idle_value_missing:"{field}: idle_value {slot} ist nicht eingerichtet - die Wertspalte zeigt die Leistung.",indicators_twice:"{field}: indicators und charge sind beide gesetzt - indicators gilt, charge wird ignoriert.",value_not_entry:"{field} ist kein Eintrag und wird ignoriert."}},editor:{title:"Titel",entities:"Basis-Entitäten",solar:"PV-Leistung",grid:"Netzleistung",house:"Hausverbrauch",battery:"Batterieleistung",battery_soc:"Ladezustand",consumers:"Verbraucher",entity:"Entität",name:"Name",color:"Farbe",display:"Darstellung",max_consumers:"Höchstzahl Verbraucher",min_consumer_w:"Mindestleistung (W)",update_interval_s:"Takt (Sekunden)",rest_label:"Bezeichnung für den Rest",list_enabled:"Verbraucherliste anzeigen",list_always_below:"Liste immer unten",list_always_below_both:"Listen immer unten",content_max_width:"Größte Inhaltsbreite",content_align:"Ausrichtung des Inhalts",content_align_left:"Links",content_align_center:"Mitte",content_align_right:"Rechts",ring_enabled:"Verbraucher-Ring anzeigen",ring_animation:"Animation des Verbraucher-Rings",ring_overtake:"Überholen",ring_fade:"Farben überblenden",ring_jump:"Springen",view:"Ansicht",mode_current:"Aktuell",mode_short:"Kurzer Mittelwert",mode_long:"Langer Mittelwert",avg_short_minutes:"Kurzes Fenster (Minuten)",avg_long_minutes:"Langes Fenster (Minuten)",energy_periods:"Verfügbare Werte",energy_today:"Heute",energy_yesterday:"Gestern",energy_24h:"24 h",energy_week:"Woche",energy_last_week:"Letzte Woche",energy_7d:"7 Tage",energy_month:"Monat",energy_last_month:"Letzter Monat",energy_30d:"30 Tage",energy_year:"Jahr",energy_365d:"365 Tage",flow:"Flüsse",inactive_lines:"Linien ohne Fluss",lines_show:"Anzeigen",lines_dim:"Abschwächen",lines_hide:"Ausblenden",animation:"Bewegung",anim_auto:"Systemeinstellung folgen",anim_on:"Immer",anim_off:"Aus",design:"Aussehen der Punkte",design_none:"Einfache Punkte",dot_size:"Punktgröße",line_width:"Liniendicke",invert:"Vorzeichen umdrehen",source_entity:"Eine Entität",source_split_grid:"Zwei Entitäten (Bezug / Einspeisung)",source_split_battery:"Zwei Entitäten (Entladen / Laden)",source_derived:"Abgeleitet aus den anderen Größen",source_none:"Keine Batterie",grid_import:"Bezug",grid_export:"Einspeisung",battery_discharge:"Entladen",battery_charge:"Laden",colors:"Farben",icons:"Icons",color_solar:"PV",color_house:"Haus",color_grid_import:"Netz · Bezug",color_grid_export:"Netz · Einspeisung",color_battery_charge:"Batterie · lädt",color_battery_discharge:"Batterie · entlädt",color_rest:"Rest",color_reset:"Auf Standard zurücksetzen",color_default:"Standard",color_css:"CSS",color_pick:"Farbe wählen",color_hue:"Farbton",color_sv:"Sättigung und Helligkeit",color_hex:"Hex-Wert",color_mode:"Schreibweise",color_used:"In dieser Karte verwendet",colors_consumers:"Verbraucher",colors_soc:"Ladestand",yaml_only:"Nur im YAML bearbeitbar – die Werte dort haben eine Form, die dieser Editor nicht anzeigen kann.",color_at:"Bei Prozent",color_remove:"Stufe entfernen",color_add_stop:"Stufe hinzufügen",min_w:"Mindestleistung (W)",icon:"Icon",peak_w:"Höchstleistung der Anlage (W)",flow_fine:"Feineinstellung der Bewegung",slow_below_w:"Beschleunigung ab (W)",more_dots_above_w:"Mehr Punkte ab (W)",max_dots_at_w:"Alle Punkte ab (W)",max_dots:"Höchstzahl Punkte",slow_s:"Ruhe-Tempo (Sekunden pro Runde)",fast_s:"Höchsttempo (Sekunden pro Runde)",full_speed_w:"Höchsttempo ab (W)",power_unit:"Leistung anzeigen in",power_kw:"Kilowatt (kW)",power_w:"Watt (W), ganze Zahlen",power_decimals:"Nachkommastellen (kW)",grid_status_section:"Netzausfall (optional)",grid_status:"Entität für den Netzstatus",grid_status_outage:"Zustände, die „kein Netz“ bedeuten",grid_status_ok:"Zustände, die „Netz liegt an“ bedeuten",layout:"Anordnung",layout_cross:"Kreuz",layout_square_right:"Quadrat · PV rechts",layout_square_left:"Quadrat · PV links",layout_triangle:"Dreieck · Haus Mitte",layout_triangle_battery:"Dreieck · Batterie Mitte",flow_lines:"Linienform",flow_radial:"Linien radial aus dem Kreis",lines_curved:"Geschwungen",lines_straight:"Gerade",appearance:"Erscheinungsbild der Karte",appearance_auto:"Wie das Theme",appearance_light:"Hell",appearance_dark:"Dunkel",rest:"Rest",dot_color:"Farbe der Punkte",colors_dots:"Punkte",dot_color_follow:"Punkte in der Farbe ihrer Linie",colors_arrows:"Pfeile",arrow_colors_red_green:"Pfeile rot/grün: Bezug und Entladen rot, Einspeisung und Laden grün (sonst in der Farbe ihrer Richtung) – im Energie-Modus und im Detailfenster",power_auto:"Automatisch",power_digits:"Relevante Stellen",consumer_add:"Verbraucher hinzufügen",consumer_new:"Neuer Verbraucher",consumer_remove:"Verbraucher entfernen",charge:"Ladestand",consumer_show:"In der Liste zeigen",consumer_up:"Nach oben",consumer_down:"Nach unten",nodes:"Basis-Entitäten: Beschriftung & Zusatzwerte",node_show_name:"Name anzeigen",node_show_state:"Zustandswort anzeigen",node_in_energy:"Auch im Energie-Modus zeigen",node_inside_entity:"Zusatzwert im Kreis",node_inside_position:"Lage im Kreis",node_inside_decimals:"Stellen",node_inside_size:"Größe",node_inside_weight:"Schriftstärke",node_label_entity:"Zusatzwert beim Text",node_label_prefix:"Vorsatz",node_label_decimals:"Stellen",node_label_size:"Größe",node_label_weight:"Schriftstärke",position_above:"über dem Icon",position_below:"unter dem Wert",decimals_ha:"Wie in Home Assistant",decimals_0:"0 Nachkommastellen",decimals_1:"1 Nachkommastelle",decimals_2:"2 Nachkommastellen",decimals_3:"3 Nachkommastellen",decimals_sig2:"2 signifikante Stellen",decimals_sig3:"3 signifikante Stellen",decimals_sig4:"4 signifikante Stellen",weight_normal:"normal",weight_medium:"mittel",weight_bold:"fett",colors_extras:"Zusatzwerte",color_extra_inside:"{node} · im Kreis",color_extra_label:"{node} · beim Text",colors_hint:"Die Farben stehen weiter unten in der Gruppe „Farben“.",group_smoothing:"Glättung",group_energy:"Leistung/Energie",group_scope:"Listenumfang",modes:"Verfügbare Werte",scope:"Verfügbare Werte",energy_power:"Leistung",scope_filtered:"Gefiltert",scope_full:"Vollständig",quick_buttons:"Quick-Buttons",note_min:"Mindestens {min}.",note_max:"Höchstens {max}.",note_integer:"Nur ganze Zahlen.",note_order:"Die Reihenfolge stimmt nicht.",note_order_avg_short_minutes:"Das kurze Fenster muss kürzer sein als das lange.",note_order_avg_long_minutes:"Das lange Fenster muss länger sein als das kurze.",note_order_fast_s:"Die schnelle Umlaufzeit muss kürzer sein als die langsame.",note_order_slow_s:"Die langsame Umlaufzeit muss länger sein als die schnelle.",note_order_min_w:"Muss unter den Schwellen für die Punkte liegen.",note_order_slow_below_w:"Die Schwellen müssen von oben nach unten größer werden.",note_order_more_dots_above_w:"Die Schwellen müssen von oben nach unten größer werden.",note_order_max_dots_at_w:"Die Schwellen müssen von oben nach unten größer werden.",note_order_full_speed_w:"Muss größer sein als die Schwelle für langsame Punkte.",source_sources:"Mehrere Quellen (je Wechselrichter)",solar_sources:"PV-Quellen",source_add:"Quelle hinzufügen",source_remove:"Quelle entfernen",pv_source_entity:"Entität",pv_source_name:"Name",pv_source_kwp:"Spitzenleistung (kWp)",pv_source_icon:"Icon",pv_source_excluded:"Nicht im Hauswert enthalten",list_solar:"PV-Liste anzeigen",list_solar_always:"Alle PV-Quellen immer anzeigen",ring_solar:"PV-Ring anzeigen",group_pv_scale:"PV-Skala",pv_scales:"Verfügbare Werte",pv_scale_share:"100 %",pv_scale_peak:"% kWp",group_quick_style:"Alle Quick-Buttons",quick_style:"Darstellung",quick_style_segment:"Segment-Buttons",quick_style_segment_compact:"Segment-Buttons kompakt",quick_style_single:"Einzel-Buttons",expanded_modes:"Aufklappen",expanded_energy_periods:"Aufklappen",energy_highlight:"Energie-Modus farbig hervorheben",expanded_pv_scales:"Aufklappen",expanded_scope:"Aufklappen",consumer_position:"Position in der Liste",position_sorted:"Nach Leistung",position_top:"Oben",position_bottom:"Unten",show_power:"Nach Leistung (Standard)",show_always:"Immer",show_condition:"Bedingung",condition_entity:"Sensor",condition_operator:"Operator",condition_values:"Wert(e)",condition_number:"Wert",consumer_display:"Darstellung",highlight_bold:"Fett",highlight_band:"Farbband",operator_0:"gleich",operator_1:"ungleich",operator_2:"größer als",operator_3:"kleiner als",operator_4:"größer oder gleich",operator_5:"kleiner oder gleich",indicators:"Zusatzanzeigen (Ring, Balken & Füllung)",indicator_ring:"Icon-Ring",indicator_bar_top:"Balken oben",indicator_bar_bottom:"Balken unten",indicator_fill:"Icon-Füllung",indicator_entity:"Entität",indicator_label_ring:"Bezeichnung",indicator_label_other:"Bezeichnung",indicator_min:"Min",indicator_max:"Max",idle_value:"Ohne Leistung zeigen",idle_power:"Leistung",in_energy:"Zusatzwerte und -anzeigen auch im Energie-Modus zeigen",highlight:"Hervorheben",incomplete:"{name}: noch nicht vollständig ausgewählt.",held:"{message} Die Vorschau zeigt den letzten gültigen Stand; geschrieben wird erst, wenn das ergänzt ist.",rest_entry:"Rest – was die gezeigten Verbraucher nicht erklären",entry_ignored:"Wird von der Karte übersprungen (nur ein Rest-Eintrag zählt, unbekannte Typen gar nicht).",values:"Zusatzwerte",value_entity:"Entität",value_prefix:"Vorsatz",value_decimals:"Stellen",value_add:"Zusatzwert hinzufügen",value_remove:"Zusatzwert entfernen",value_up:"Zusatzwert nach oben",value_down:"Zusatzwert nach unten",list_consumer_frame:"Rahmen um Verbraucher-Einträge",list_solar_frame:"Rahmen um PV-Zeilen",list_arc:"Bogenförmige Liste",list_history_consumers:"Verlaufslinie bei Verbrauchern",list_history_solar:"Verlaufslinie bei PV-Zeilen",list_history_place:"Lage der Verlaufslinie",list_history_hours:"Zeitraum der Verlaufslinie",history_place_auto:"automatisch",history_place_inline:"neben der Leistung",history_place_below:"unter der Zeile",entry_frame:"Rahmen um diesen Eintrag",value_place:"Zeile {line} · {side}",value_left:"links, unter dem Namen",value_right:"rechts, unter der Leistung",value_placeholder:"leer",badge_ring:"Ring",badge_bars:"Balken",badge_fill:"Füllung",badge_indicator:"Zusatzanzeige",badge_indicators:"Zusatzanzeigen"},editor_help:{min_consumer_w:"Verbraucher unterhalb dieser Leistung werden ausgeblendet und zählen zum Rest. Standard: 10 W.",max_consumers:"Nur die stärksten Verbraucher erscheinen; alle weiteren zählen zum Rest. Leer = alle (Standard).",update_interval_s:"Wie oft die Liste neu sortiert wird. Die Werte selbst ändern sich sofort. Standard: 5 Sekunden.",rest_label:"Name für den nicht einzeln gemessenen Anteil. Standard: „Rest“.",design:"Wie die laufenden Punkte aussehen. „Einfache Punkte“ ist ein Kreis ohne alles; die übrigen geben ihm einen hellen Kern und je nach Design ein Glühen. Tempo und Anzahl der Punkte hängen an der Leistung, nicht am Design. Standard: Einfache Punkte.",dot_size:"100 % ist die Größe der Punkte auf einer Karte mit großen Knoten. Kleinere Karten – Liste neben der Zeichnung, Handy – nehmen von sich aus etwas kleinere Punkte. Standard: 100 %.",line_width:"100 % sind 3 px für die Verbindungen und 2 px für die Linien zur Liste, auf einer Karte mit großen Knoten. Kleinere Karten nehmen von sich aus etwas dünnere Linien. Standard: 100 %.",avg_short_minutes:"Zeitraum für den kurzen Mittelwert. Standard: 2.",avg_long_minutes:"Zeitraum für den langen Mittelwert. Standard: 15.",energy_periods:"Was der Quick-Button anbietet: die Leistung und Energie über einen Zeitraum, berechnet aus der Statistik der Leistungssensoren. Mehrere angehakt: Jeder Tipp schaltet weiter. Einer angehakt: fest, ohne Knopf. Standard: Leistung, Heute, 24 h, Woche – aber nur, wenn PV, Netz, Batterie und Haus eine Statistik haben, sonst nur Leistung. Netz und Batterie mit zwei Sensoren zeigen beide Richtungen; mit einem Sensor mit Vorzeichen zeigt das Netz den Saldo, die Batterie keine Zahl. Jahr und 365 Tage: Die Karte lädt dafür die Tageswerte im Hintergrund und speichert sie im Browser.",energy_periods_locked:"Geht nicht mit abgeleitetem Netz oder abgeleiteter Batterie.",inactive_lines:"Verbindungen, auf denen gerade nichts fließt. „Ausblenden“ beruhigt das Bild nachts. Standard: Anzeigen.",animation:"„Systemeinstellung folgen“ richtet sich nach „Bewegung reduzieren“ des Geräts — das steht im Betriebssystem, nicht in Home Assistant. Standard: Systemeinstellung folgen.",ring_animation:"Wie der Verbraucher-Ring einer umsortierten Liste folgt. „Überholen“: Jedes Segment wandert an seinen neuen Platz, wer nach vorn rückt, überholt auf einer inneren Bahn. „Farben überblenden“: Die Plätze bleiben, ihre Farben blenden in die neue Reihenfolge über. „Springen“: keine Bewegung, neue Werte sind sofort da. Bei Bewegung „Aus“ springt der Ring immer. Standard: Überholen.",battery_soc:"Ladezustand in Prozent. Wird nie gemittelt.",color:"Beliebiger CSS-Wert, z. B. #7e57c2 oder var(--primary-color). Leer = automatisch.",solar:"Positive Werte = Erzeugung. Meldet der Sensor die Erzeugung negativ, Vorzeichen umdrehen.",grid:"Positiv = Bezug aus dem Netz, negativ = Einspeisung. Ist es beim Sensor umgekehrt, Vorzeichen umdrehen.",house:"Gesamtverbrauch des Hauses. Ohne eigenen Sensor „Abgeleitet“ wählen.",battery:"Positiv = Entladen, negativ = Laden (Konvention von Home Assistant). Ist es beim Sensor umgekehrt, Vorzeichen umdrehen.",grid_import:"Nur der Bezug, als Betrag ≥ 0.",grid_export:"Nur die Einspeisung, als Betrag ≥ 0.",battery_discharge:"Nur das Entladen, als Betrag ≥ 0.",battery_charge:"Nur das Laden aus allen Quellen, als Betrag ≥ 0.",derived:"Wird aus den drei anderen Größen berechnet, damit die Bilanz aufgeht. Nur eine Größe kann abgeleitet sein.",min_w:"Ab dieser Leistung gilt eine Verbindung als aktiv: Punkte laufen, Netz und Batterie zeigen ihren Zustand. Darunter ist alles neutral. Standard: 10 W.",icon_battery:"Leer = Icon folgt dem Ladezustand.",peak_w:"Ein Wert für die ganze Bewegung: Bei dieser Leistung laufen die meisten Punkte am schnellsten. Die drei Schwellen der Feineinstellung ergeben sich daraus (1/12, 1/3, 1/1), solange sie leer sind. Standard 6000 W.",flow_fine:"Nur nötig, wenn die Höchstleistung allein nicht reicht. Ein gesetzter Wert hat Vorrang vor der Ableitung aus der Höchstleistung. Stimmt die Reihenfolge nicht, hebt die Karte den zweiten Wert an und meldet es in der Browser-Konsole.",slow_below_w:"Darunter läuft ein einzelner Punkt im Ruhe-Tempo, je weniger fließt, desto etwas langsamer. Ab hier wird er schneller. Standard: Höchstleistung / 12.",more_dots_above_w:"Ab hier kommen weitere Punkte dazu, unabhängig vom Tempo. Standard: Höchstleistung / 3.",max_dots_at_w:"Ab hier laufen so viele Punkte wie erlaubt. Dazwischen: immer mehr Punkte. Standard: Höchstleistung.",slow_s:"Zeit für eine Runde an der unteren Schwelle. Darunter etwas langsamer, je weniger fließt (bis +30 %). Standard 5.",fast_s:"Zeit für eine Runde, wenn viel fließt. Standard 1,8.",max_dots:"Wie viele Punkte auf einer Verbindung höchstens laufen. Standard 5.",full_speed_w:"Ab hier läuft der Punkt so schnell wie möglich. Dazwischen: ein Punkt, der schneller wird. Standard: wie „Mehr Punkte ab“.",power_unit:"Kilowatt, Watt oder automatisch. „Automatisch“ wählt je Wert: unter 1000 W ganze Watt, darüber Kilowatt — sonst steht ein Verbraucher mit 30 W als „0,0 kW“ da. Standard: Kilowatt.",power_decimals:"Nur bei Kilowatt; Watt werden immer als ganze Zahl gezeigt. Standard 2.",grid_status:"Nur wenn die Anlage einen Netzausfall meldet — viele tun es nicht. Ohne diese Angabe zeigt die Karte keinen Ausfall an; alles andere funktioniert.",grid_status_outage:"Pflichtangabe. Jede Integration benennt ihre Zustände anders, hier wird nichts geraten. Einzutragen ist der Rohwert, nicht die Anzeige von Home Assistant: Ein Aufzählungssensor zeigt einen übersetzten Namen, aus „Nicht erkannt“ wird also `not_detected`. Wer aus der Liste auswählt, umgeht die Frage.",grid_status_ok:"Optional. Leer gelassen gelten die eigenen Optionen der Entität ohne die Ausfall-Zustände als „Netz liegt an“; alles andere, auch unavailable, lässt den letzten Zustand stehen.",layout:"Wo die vier Knoten stehen. Beim Quadrat · PV links stehen die PV-Zeilen links der Zeichnung, die Verbraucher rechts; ist die Karte dafür zu schmal, stehen beide Listen darunter. Standard: Kreuz.",flow_lines:"Wie die Verbindungen zwischen den Knoten laufen. Standard: geschwungen beim Kreuz, gerade bei den anderen Anordnungen.",flow_radial:"Jede Linie zur Liste verlässt ihren Kreis auf eigenem Radius, in Richtung ihrer Zeile, und weicht anderen Kreisen und Beschriftungen aus; unter der Zeichnung kommt sie aus dem Haus-Symbol. Ausgeschaltet beginnen die Linien an einem Punkt, solange Platz ist, und rücken auseinander, je enger es wird. Standard: an.",appearance:"Zeigt diese eine Karte hell oder dunkel – unabhängig vom Theme und ohne den Rest des Dashboards zu verändern. Es legt zugleich fest, welchen der beiden Wertesätze ein Fluss-Design nimmt. „Wie das Theme“ liest den Untergrund aus; das klappt fast immer, aber nicht bei Themes ohne eigenen Kartenhintergrund. Hell und Dunkel verwenden die Standardfarben von Home Assistant, nicht die eines eigenen Themes.",icon_rest:"Leer = ein schlichter Punkt.",dot_color:"Leer = jeder Punkt hat die Farbe seines Flusses und zeigt damit, woher die Energie kommt. Eine Farbe hier gilt für alle Punkte der Karte; die Linien behalten ihre.",power_digits:"Wie viele Ziffern die Zahl aussagt — nicht wie viele hinter dem Komma stehen. Mit 3: 1,23 kW · 12,3 kW · 123 kW. Eine Nachkommastelle bedeutet bei 1,23 kW etwas anderes als bei 123 kW; die Aussagekraft bleibt so gleich. Watt sind immer ganz. Standard: 3.",consumers_list:"Aufklappen zum Bearbeiten, am Griff ziehen zum Sortieren. Die Farbe steht unter „Farben“.",consumer_min_w:"Überschreibt die globale Mindestleistung – etwa 50 W für eine Wärmepumpe, damit ihr Standby nicht als Verbraucher zählt.",consumer_show:"Ab der Mindestleistung steht ein Verbraucher immer in der Liste. „Immer“ oder eine Bedingung halten ihn zusätzlich, auch bei 0 W – etwa die Wallbox, solange das Auto angesteckt ist. Gehaltene Zeilen zählen zur Höchstzahl Verbraucher.",node_show_state:"Ohne Zustandswort zeigt nur noch die Farbe, ob eingespeist oder bezogen, geladen oder entladen wird.",node_in_energy:"Die Zusatzwerte bleiben im Energie-Modus stehen und zeigen den aktuellen Wert; der Tooltip sagt „jetzt“. Im Kreis am Netz stehen dort Bezug und Einspeisung, dieses Feld entfällt dann. Standard: an.",node_inside_entity:"Eine beliebige Entität. Im Kreis ist nur Platz für Zahl und Einheit. Zeigt immer den aktuellen Zustand, auch in den Ø-Ansichten.",node_label_entity:"Eine beliebige Entität, direkt am Kreis. Zeigt immer den aktuellen Zustand, auch in den Ø-Ansichten.",node_label_prefix:"Freier Text vor dem Wert, z. B. „Autarkie“.",node_inside_decimals:"„Wie in Home Assistant“ übernimmt die Angezeigte Genauigkeit aus den Einstellungen der Entität. Signifikante Stellen gelten unabhängig von der Einheit: 1,23 · 12,3 · 123. Auf Text, Geldbeträge, Dauer und Zeitpunkte wirkt die Auswahl nicht – sie stehen immer so da wie in Home Assistant.",node_label_decimals:"„Wie in Home Assistant“ übernimmt die Angezeigte Genauigkeit aus den Einstellungen der Entität. Signifikante Stellen gelten unabhängig von der Einheit: 1,23 · 12,3 · 123. Auf Text, Geldbeträge, Dauer und Zeitpunkte wirkt die Auswahl nicht – sie stehen immer so da wie in Home Assistant.",node_inside_size:"In Prozent des Knotenwerts.",node_label_size:"In Prozent der Beschriftung (12 px).",node_inside_position:"Über dem Icon steht der Wert dort, wo die Batterie ihren Ladezustand zeigt, und Antippen öffnet seine eigene Historie. Unter dem Wert öffnet Antippen die Entität des Knotens.",modes:"Was der Quick-Button anbietet: Jetzt, kurzer und langer Mittelwert. Mehrere angehakt: Jeder Tipp schaltet weiter. Einer angehakt: fest, ohne Knopf. Standard: alle drei.",modes_locked:"Mittelwerte gibt es nur für die Leistung. Ist unter „Quick-Button Leistung/Energie“ „Leistung“ angehakt, lässt sich die Glättung einstellen. Bis dahin zeigt die Karte immer den Augenblickswert.",scope:"Was der Quick-Button anbietet: die gefilterte Verbraucherliste oder alle Verbraucher. Mehrere angehakt: Jeder Tipp schaltet um. Einer angehakt: fest, ohne Knopf. Standard: beide.",list_enabled:"Jeder Verbraucher als Zeile neben oder unter der Zeichnung. Standard: an, wenn Verbraucher eingetragen sind.",ring_enabled:"Ring der Verbraucher am Haus. Standard: an, wenn Verbraucher eingetragen sind.",list_always_below:"Die Liste bleibt unter der Zeichnung, auch wenn daneben Platz wäre. Standard: aus.",list_always_below_both:"Die Listen bleiben unter der Zeichnung, auch wenn daneben Platz wäre. Standard: aus.",content_max_width:"Auf breiten Dashboards rücken Titel, Zeichnung und Liste als ein Block zusammen, statt sich über die ganze Karte zu verteilen – die Linien zur Liste werden dann nicht übermäßig lang. Der Kartenhintergrund bleibt voll breit. In Pixeln, 400 bis 2000. Leer: keine Grenze, die Liste steht am rechten Kartenrand.",content_align:"Wo der begrenzte Inhalt in der Karte steht. Wirkt nur, wenn die Karte breiter ist als die Inhaltsbreite. Standard: Mitte.",quick_buttons:"Die Knöpfe im Kopf der Karte. Je Knopf, was er anbietet: mehrere Werte – jeder Tipp schaltet weiter; ein Wert – fest, ohne Knopf.",solar_sources:"Jeder Wechselrichter oder String mit eigenem Sensor; die PV ist ihre Summe. Die Farbe einer Quelle lässt sich im YAML setzen (color), sonst Orange-Töne.",pv_source_kwp:"Für die Skala „% kWp“ an jeder Quelle nötig. Ohne Angabe: keine.",pv_source_excluded:"Für Quellen, die am Wechselrichter vorbei einspeisen (Balkonkraftwerk): Ihre Leistung wird zum gemessenen Hauswert addiert. Standard: aus.",list_solar:"Jede PV-Quelle als Zeile mit eigenem Fächer, über den Verbrauchern oder bei „Quadrat · PV links“ auf der linken Seite. Eine einzelne Quelle steht immer da, auch nachts. Standard: aus.",list_solar_always:"Jede PV-Quelle steht in der Liste, auch bei 0 W, unabhängig vom Listenumfang. Standard: aus.",ring_solar:"Ring der Quellen am PV-Knoten. Standard: an.",pv_scales:"Was der Quick-Button anbietet: „100 %“ – der Ring zeigt den Anteil jeder Quelle und ist immer voll; „% kWp“ – die Leistung im Verhältnis zur Spitzenleistung. Mehrere angehakt: Jeder Tipp schaltet um. Einer angehakt: fest, ohne Knopf. Standard: beide, soweit möglich.",pv_scale_peak_locked:"„% kWp“ braucht die Spitzenleistung (kWp) an jeder Quelle. Ist sie unter „PV-Quellen“ eingetragen, lässt sich die Skala wählen.",pv_scale_share_locked:"„100 %“ braucht mindestens zwei Quellen – mit einer wäre der Ring immer voll.",quick_style:"Wie die Quick-Buttons aussehen. „Segment-Buttons kompakt“ macht auch die Buttons zum Durchschalten flacher; „Einzel-Buttons“ wirkt bei aufgeklappten Quick-Buttons. Standard: Segment-Buttons.",expanded_modes:"Alle Werte als eigene Buttons nebeneinander statt eines Buttons zum Durchschalten. Standard: aus.",expanded_energy_periods:"Alle Werte als eigene Buttons nebeneinander statt eines Buttons zum Durchschalten. Standard: aus.",energy_highlight:"Im Energie-Modus ist der Quick-Button Leistung/Energie in der Akzentfarbe des Themes gefüllt, damit man den Modus sofort erkennt. Standard: an.",expanded_pv_scales:"Alle Werte als eigene Buttons nebeneinander statt eines Buttons zum Durchschalten. Standard: aus.",expanded_scope:"Gefiltert und Vollständig als zwei Buttons statt eines Filter-Knopfs. Standard: aus.",consumer_position:"Mit oben/unten kann man einem Verbraucher in der Liste eine feste Position zuordnen. Bei mehreren Verbrauchern mit oben/unten entscheidet zusätzlich die Reihenfolge der Verbraucherliste hier im Editor.",condition_values:"Einer oder mehrere Zustände; = heißt „ist einer davon“, ≠ „ist keiner davon“. Zahlen werden als Zahlen verglichen.",condition_number:"Eine Zahl in der Einheit des Sensors.",consumers_held_limit:"{held} Verbraucher sind immer oder per Bedingung sichtbar, die Höchstzahl ist {limit}. Andere Verbraucher erscheinen dann nicht.",indicator_label_ring:"Leer: Ladestand. Steht im Tooltip und im Detailfenster.",indicator_label_other:"Leer: der Name der Entität. Steht im Tooltip und im Detailfenster.",indicator_min:"Leer = 0. Wert bei leerer Anzeige.",indicator_max:"Leer = 100. Wert bei voller Anzeige.",idle_value:"Was als Wert angezeigt wird, solange der Verbraucher unter seiner Mindestleistung liegt, also aus ist. Mit Leistung, also wenn er an ist, steht dort immer die Leistung. Sinnvoll etwa bei einer Wallbox: Wird nicht geladen, steht statt der Leistung der Ladestand des Autos da.",in_energy:"Im Energie-Modus zeigen Icon-Ring, Balken, Icon-Füllung und Zusatzwerte den aktuellen Wert, der Tooltip sagt „jetzt“; die Wertspalte zeigt weiter kWh. Standard: an.",rest_min_w:"Darunter verschwindet der Rest aus der Liste. Leer: die Mindestleistung der Verbraucher. Ein hoher Wert blendet nicht zugeordnete Leistung aus; der Filter-Knopf hebt ihn nicht auf.",rest_position:"Wirkt nur mit oben/unten: dann zählt der Platz in dieser Liste, auch gegenüber angepinnten Verbrauchern. Sonst wird der Rest nach Leistung einsortiert.",rest_show:"„Immer“: Der Rest bleibt auch unter seiner Mindestleistung stehen. Ist er negativ oder fehlt der Hauswert, steht dort „—“. Er zählt nicht zur Höchstzahl der Verbraucher.",values:"Werte als Text unter Name und Leistung, je zwei nebeneinander – z. B. die kWh von heute aus einem Verbrauchszähler. Die Karte rechnet nichts, sie zeigt den Zustand der Entität. „In der Liste anzeigen: immer“ hält die Zeile samt Werten auch bei 0 W sichtbar. Ohne Entität bleibt der Platz leer – so steht ein Wert gezielt unter der Leistung.",entry_frame_all:"Rahmen ist für alle Verbraucher-Einträge eingeschaltet.",list_consumer_frame:"Jede Zeile der Verbraucherliste – auch der Rest – bekommt einen abgerundeten Rahmen in ihrer Farbe, wie eine Pille. Ausgeschaltet gibt es den Rahmen auch einzeln, unter „Darstellung“ des Eintrags. Standard: aus.",list_solar_frame:"Jede PV-Zeile bekommt einen abgerundeten Rahmen in der Farbe ihrer Quelle, wie eine Pille. Standard: aus.",list_arc:"Alle Zeilen einer Liste – PV-Zeilen und Verbraucher – stehen auf einem gemeinsamen Bogen: Die Zeilen in der Mitte bleiben außen, nach oben und unten rücken sie zur Zeichnung hin. Standard: aus.",list_history_consumers:"Eine kleine Linie in jeder Verbraucher-Zeile, auch beim Rest, zeigt ungefähr die Leistung der letzten Stunden – aus der Statistik von Home Assistant. Im Energie-Modus ohne Linie. Standard: aus.",list_history_solar:"Dasselbe für die PV-Zeilen. Standard: aus.",list_history_place:"Automatisch: neben der Leistung, wenn genug Platz ist, sonst unter der Zeile. Standard: automatisch.",list_history_hours:"Wie weit die Linie zurückreicht, in ganzen Stunden von 1 bis 24. Standard: 12 h."},outage:{banner:"Inselbetrieb — kein Netz",label:"Netzstatus"},example:{banner:"Beispielwerte — Sensoren im Editor auswählen"},pv_scale:{share:"100 %",peak:"% kWp",share_title:"PV: Anteil jeder Quelle, der Ring ist immer voll",peak_title:"PV: Leistung im Verhältnis zur Spitzenleistung",peak_period_title:"PV: mittlere Leistung im Zeitraum im Verhältnis zur Spitzenleistung",chip:"PV-Skala: {mode}, weiter: {next}"},detail:{import:"Bezug",export:"Einspeisung",discharge:"Entladen",charge:"Laden",soc:"Ladestand",periods:"Zeitraum",open:"{name}: Verlauf öffnen","48h":"48 h",mean:"5-Minuten-Mittel",aggregation:"5-Minuten-Mittel · Fläche: kleinster bis größter Wert",reading:"Messwert",consumers:"Verbraucher",log:"log",all:"alle",none:"keine",picks:"Linien wählen",early_bar:"gemessen, nicht im Wert der Karte"}}};function Le(e){const t="undefined"!=typeof document?document.documentElement?.lang:void 0;return(e?.language||t||"en").split("-")[0].toLowerCase()}function Re(e,t){let i=e;for(const e of t.split(".")){if("object"!=typeof i||null===i)return;i=i[e]}return"string"==typeof i?i:void 0}function Fe(e,t,i){const s=Le(t),n=Re(Ie[s],e)??Re(Ie.en,e)??e;return i?n.replace(/\{(\w+)\}/g,(e,t)=>t in i?String(i[t]):e):n}const Oe=new Set(["unavailable","unknown","none",""]),De=e=>e.trim().toLowerCase();function qe(e,t,i,s){switch(function(e,t,i){if(void 0===e)return"hold";const s=De(e);return Oe.has(s)?"hold":t.outage.includes(s)?"outage":t.ok.length>0?t.ok.includes(s)?"ok":"hold":i&&i.length>0?i.some(e=>De(e)===s)?"ok":"hold":"ok"}(t,i,s)){case"outage":return!0;case"ok":return!1;default:return e}}function Be(e,t){const i=e.states[t]?.attributes.options;if(Array.isArray(i))return i.filter(e=>"string"==typeof e)}function Ve(e,t){console.warn(Fe("error.config.grid_status_no_outage",t,{field:e}))}const je=["ring","bar_top","bar_bottom","fill"];class Ke extends Error{constructor(e,t){super(e),this.field=t,this.name="ConfigError"}}const He="__rest__",Ze=["solar","house","grid_import","grid_export","battery_charge","battery_discharge","rest"],Ue={solar:"mdi:white-balance-sunny",grid:"mdi:transmission-tower",house:"mdi:home"},Qe=["current","avg_short","avg_long"],Ge=["power","today","yesterday","24h","week","last_week","7d","month","last_month","30d","year","365d"],Ye=["power","today","24h","week"],Je=["filtered","full"],Xe=["share","peak"],et=["auto","on","off"],tt=["show","dim","hide"],it=["zero_grid","supply_house"],st=["overtake","fade","jump"],nt=["auto","light","dark"],ot=new Set(["type","title","entities","consumers","min_consumer_w","max_consumers","update_interval_s","list","ring","view","flow","colors","icons","power","appearance","content","nodes","memory_id","layout","debug"]),rt=new Set(["view_layout","layout_options","grid_options","visibility","card_mod"]),at={positive:"import",negative:"export"},lt={positive:"discharge",negative:"charge"};function ct(e){return"object"==typeof e&&null!==e&&!Array.isArray(e)}function dt(e,t,i,s){return new Ke(Fe(e,i,{field:t,...s}),t)}function ht(e,t,i){if(!ct(e))throw dt("error.config.object",t,i);return e}function ut(e,t,i){if("string"!=typeof e||""===e.trim())throw dt("error.config.string",t,i);return e}const mt=e=>null==e||"string"==typeof e&&""===e.trim();function ft(e,t,i){if(!mt(e))return ut(e,t,i)}function pt(e,t,i){return mt(e)?{}:ht(e,t,i)}const gt=["auto","inline","below"],_t=new Set(["consumers","solar","place","hours"]);function wt(e,t){const i=pt(e,"list.history",t);hi(i,_t,"list.history",t);const s=Mt("string"==typeof i.hours&&""!==i.hours.trim()&&Number.isFinite(Number(i.hours))?Number(i.hours):i.hours,"list.history.hours",12,t);return{consumers:xt(i.consumers,"list.history.consumers",!1,t),solar:xt(i.solar,"list.history.solar",!1,t),place:Et(i.place,gt,"list.history.place","auto",t),hours:s}}const yt=new Set(["on","true","yes"]),bt=new Set(["off","false","no",""]);function vt(e,t){const i={cacheReset:!1};if(mt(e))return i;if(!ct(e))return console.warn(Fe("error.config.unknown_value",t,{field:"debug",allowed:"cache_reset: on"})),i;const s=e.cache_reset;if(null==s||!1===s)return i;if(!0===s)return{cacheReset:!0};if("string"==typeof s){const e=s.trim().toLowerCase();if(yt.has(e))return{cacheReset:!0};if(bt.has(e))return i}return console.warn(Fe("error.config.unknown_value",t,{field:"debug.cache_reset",allowed:"on, off"})),i}function xt(e,t,i,s){if(mt(e))return i;if("boolean"!=typeof e)throw dt("error.config.boolean",t,s);return e}function kt(e,t,i,s){if(mt(e))return i;if("number"!=typeof e||!Number.isFinite(e))throw dt("error.config.number",t,s);return e}let $t;const St={min_consumer_w:{min:0},max_consumers:{min:1,integer:!0},update_interval_s:{min:1},"view.avg_short_minutes":{min:1,max:120,integer:!0},"view.avg_long_minutes":{min:2,max:240,integer:!0},"flow.min_w":{min:0},"flow.peak_w":{min:1},"flow.slow_below_w":{min:0},"flow.more_dots_above_w":{min:0},"flow.max_dots_at_w":{min:0},"flow.full_speed_w":{min:0},"flow.max_dots":{min:2,max:10,integer:!0},"flow.slow_s":{min:.1},"flow.fast_s":{min:.1},"flow.dot_size":{min:40,max:150},"flow.line_width":{min:30,max:150},"consumers.min_w":{min:0},"entities.solar.kwp":{min:.01,max:1e4},"nodes.size":{min:60,max:150},"power.decimals":{min:1,max:3,integer:!0},"power.digits":{min:2,max:4,integer:!0},"content.max_width":{min:400,max:2e3,integer:!0},"list.history.hours":{min:1,max:24,integer:!0}};function Mt(e,t,i,s,n=St[t]){let o=kt(e,t,i,s);n.integer&&!Number.isInteger(o)&&(o=Math.round(o),console.warn(Fe("error.config.rounded",s,{field:t,value:o})),$t?.push({field:t,used:o,reason:"integer"}));const{min:r,max:a}=n;if(o<r||void 0!==a&&o>a){const e=o<r?"min":"max";o=o<r?r:a,console.warn(void 0===a?Fe("error.config.clamped_min",s,{field:t,min:r,value:o}):Fe("error.config.clamped",s,{field:t,min:r,max:a,value:o})),$t?.push({field:t,used:o,reason:e})}return o}function At(e,t){const i=e.flatMap((e,t)=>e.set?[t]:[]),s=i.map(t=>e[t].value).sort((e,t)=>e-t),n=e.map(e=>e.value);i.forEach((e,t)=>{n[e]=s[t]});for(let t=n.length-1;t>0;t--){if(!e[t].set||e[t-1].set||n[t]>=n[t-1]+e[t].gap)continue;const i=St[e[t-1].field]?.min??Number.NEGATIVE_INFINITY;n[t]-e[t].gap>=i&&(n[t-1]=n[t]-e[t].gap)}for(let t=1;t<n.length;t++)n[t]<n[t-1]+e[t].gap&&(n[t]=n[t-1]+e[t].gap);const o=e.map((e,t)=>n[t]!==e.value);return e.forEach((e,i)=>{o[i]&&console.warn(Fe("error.config.order_used",t,{field:e.field,value:n[i]}))}),o.some(Boolean)&&e.forEach((e,t)=>{(e.set||o[t])&&$t?.push({field:e.field,used:n[t],reason:"order"})}),n}function Et(e,t,i,s,n){if(mt(e))return s;if("string"!=typeof e||!t.includes(e))throw dt("error.config.enum",i,n,{allowed:t.join(", ")});return e}function zt(e,t,i,s,n){return mt(e)?s:"string"==typeof e&&t.includes(e)?e:(console.warn(Fe("error.config.unknown_value",n,{field:i,allowed:t.join(", ")})),s)}const Ct=["left","center","right"];function Pt(e,t){const i=pt(e,"content",t),s=zt(i.align,Ct,"content.align","center",t);return mt(i.max_width)?{}:{content:{maxWidth:Mt(i.max_width,"content.max_width",0,t),align:s}}}const Nt=["cross","square_right","square_left","triangle","triangle_battery"],Tt=["curved","straight"],Wt=["segment","segment_compact","single"],It=["modes","energy_periods","pv_scales","scope"];function Lt(e,t){if(mt(e))return[];const i=Array.isArray(e)?e:[e],s=[];for(const e of i)"string"==typeof e&&It.includes(e)?s.includes(e)||s.push(e):console.warn(Fe("error.config.unknown_value",t,{field:"view.expanded",allowed:It.join(", ")}));return s}function Rt(e,t,i,s){if(mt(e))return;if(!Array.isArray(e))throw dt("error.config.list",i,s);for(const n of e)Et(n,t,i,t[0],s);const n=t.filter(t=>e.includes(t));if(0!==n.length)return n;console.warn(Fe("error.config.empty_choice",s,{field:i}))}function Ft(e,t,i,s){if(mt(e))return{kind:"absent"};if("string"==typeof e)return"derived"===e?{kind:"derived"}:{kind:"single",entity:e,invert:!1};if(!ct(e))throw dt("error.config.mixed_form",t,s);const n=Object.keys(e),o="entity"in e,r=void 0!==i&&(i.positive in e||i.negative in e);if(o&&r)throw dt("error.config.mixed_form",t,s);if(o){if(n.some(e=>"entity"!==e&&"invert"!==e))throw dt("error.config.mixed_form",t,s);const i=e.entity;if("string"!=typeof i||""===i.trim())throw dt("error.config.mixed_form",t,s);const o=e.invert;if(!mt(o)&&"boolean"!=typeof o)throw dt("error.config.boolean",`${t}.invert`,s);return{kind:"single",entity:i,invert:!0===o}}if(i&&r){if(n.some(e=>e!==i.positive&&e!==i.negative))throw dt("error.config.mixed_form",t,s);const o=e[i.positive],r=e[i.negative];if("string"!=typeof o||""===o.trim()||"string"!=typeof r||""===r.trim())throw dt("error.config.mixed_form",t,s);return{kind:"split",positive:o,negative:r}}throw dt("error.config.mixed_form",t,s)}function Ot(e,t,i){if(mt(e))return[];if(!Array.isArray(e))throw dt("error.config.list",t,i);const s=[];for(const n of e){if(mt(n))continue;if("string"!=typeof n)throw dt("error.config.string",t,i);const e=De(n);""===e||s.includes(e)||s.push(e)}return s}const Dt=Object.freeze(["#e65100","#ffc107","#ff9800","#ffd54f","#f4511e","#ffb74d"]);function qt(e,t,i){if("absent"===e.kind)throw dt("error.config.missing_entities",t,i)}const Bt=["solar_inside","solar_label","grid_inside","grid_label","house_inside","house_label","battery_label"];function Vt(e,t){const i=Object.fromEntries(Bt.map(e=>[e,"var(--secondary-text-color)"]));if(!ct(e))return i;for(const s of Bt){const n=ft(e[s],`colors.${s}`,t);n&&(i[s]=n)}return mt(e.battery_inside)||console.warn(Fe("error.config.not_for_node",t,{field:"colors.battery_inside"})),i}const jt=["red_green","direction"];function Kt(e,t){const i={...be,socStops:ve.map(e=>({...e})),consumerPalette:[...xe],arrows:"red_green"},s=pt(e,"colors",t);for(const e of Ze){const n=ft(s[e],`colors.${e}`,t);n&&(i[e]=n)}return i.arrows=zt(s.arrows,jt,"colors.arrows","red_green",t),mt(s.soc_stops)||(i.socStops=function(e,t){const i="colors.soc_stops";if(!Array.isArray(e))throw dt("error.config.list",i,t);if(e.length<2)throw dt("error.config.soc_stops",i,t);const s=[];for(let n=0;n<e.length;n++){const o=e[n];if(!ct(o)||"number"!=typeof o.at||!Number.isFinite(o.at)||"string"!=typeof o.color||""===o.color.trim())throw dt("error.config.soc_stop_entry",`${i}[${n}]`,t,{index:n});s.push({at:o.at,color:o.color})}for(let e=1;e<s.length;e++)if(s[e].at<s[e-1].at)throw dt("error.config.soc_stops",i,t);if(0!==s[0].at)throw dt("error.config.soc_stops",i,t);if(100!==s[s.length-1].at)throw dt("error.config.soc_stops",i,t);return s}(s.soc_stops,t)),mt(s.consumer_palette)||(i.consumerPalette=function(e,t){const i="colors.consumer_palette";if(!Array.isArray(e))throw dt("error.config.list",i,t);if(0===e.length)throw dt("error.config.non_empty",i,t);return e.map((e,s)=>ut(e,`${i}[${s}]`,t))}(s.consumer_palette,t)),i}const Ht=["kW","W","auto"];function Zt(e,t){const i=pt(e,"power",t);return{unit:Et(i.unit,Ht,"power.unit","kW",t),decimals:Mt(i.decimals,"power.decimals",2,t),digits:Mt(i.digits,"power.digits",3,t)}}const Ut=["charging","plugged","always"];const Qt=/^(binary_sensor|input_boolean)\./,Gt=["power",...je];function Yt(e,t,i,s){if(mt(e))return;const n=ht(e,i,s),o=ft(n.entity,`${i}.entity`,s);if(o)return{entity:o,min:kt(n.min,`${i}.min`,0,s),max:kt(n.max,`${i}.max`,100,s),label:ft(n.label,`${i}.label`,s),color:"fill"===t?void 0:ft(n.color,`${i}.color`,s)};console.warn(Fe("error.config.indicator_no_entity",s,{field:i}))}const Jt=new Set(["entity","prefix","decimals"]);function Xt(e,t,i){if(mt(e))return;const s=ht(e,t,i),n={};for(const e of je){const o=Yt(s[e],e,`${t}.${e}`,i);o&&(n[e]=o)}let o=Et(s.idle_value,Gt,`${t}.idle_value`,"power",i);"power"===o||n[o]||(console.warn(Fe("error.config.idle_value_missing",i,{field:t,slot:o})),o="power");const r=function(e,t,i){if(mt(e))return[];if(!Array.isArray(e))return console.warn(Fe("error.config.values_not_list",i,{field:t})),[];const s=[];return e.forEach((e,n)=>{const o=`${t}[${n}]`;if(null==e)return void s.push({entity:"",decimals:"ha"});if(!ct(e))return void console.warn(Fe("error.config.value_not_entry",i,{field:o}));const r=e;mt(r.entity)||"string"==typeof r.entity||console.warn(Fe("error.config.value_not_entry",i,{field:`${o}.entity`}));const a="string"==typeof r.entity?r.entity.trim():"";if(hi(r,Jt,o,i),!a)return void s.push({entity:"",decimals:"ha"});const l="string"==typeof r.prefix?r.prefix.trim():"";s.push({entity:a,prefix:l||void 0,decimals:di(r.decimals,`${o}.decimals`,i)})}),s}(s.values,`${t}.values`,i);return 0!==Object.keys(n).length||0!==r.length?{slots:n,...r.length>0?{values:r}:{},idleValue:o,inEnergy:xt(s.in_energy,`${t}.in_energy`,!0,i)}:void 0}const ei=["top","bottom"],ti=["always","condition"],ii=["=","!=",">","<",">=","<="];function si(e){return!0===e?"on":!1===e?"off":"number"==typeof e&&Number.isFinite(e)?String(e):"string"==typeof e&&""!==e.trim()?De(e):void 0}const ni=["solar","grid","house","battery"],oi=["above","below"],ri=["normal","medium","bold"],ai=["ha","sig2","sig3","sig4"],li=new Set(["show_name","show_state","inside","label","in_energy"]),ci={inside:new Set(["entity","position","decimals","size","weight"]),label:new Set(["entity","prefix","decimals","size","weight"])};function di(e,t,i){if(mt(e))return"ha";if("string"==typeof e&&ai.includes(e))return e;const s="string"==typeof e&&/^\d$/.test(e)?Number(e):e;if(0===s||1===s||2===s||3===s)return s;throw dt("error.config.enum",t,i,{allowed:"ha, 0, 1, 2, 3, sig2, sig3, sig4"})}function hi(e,t,i,s){for(const n of Object.keys(e))t.has(n)||console.warn(Fe("error.config.unknown_key",s,{field:`${i}.${n}`}))}function ui(e,t,i,s){if(mt(e))return;const n=ht(e,i,s);hi(n,ci[t],i,s);const o="string"==typeof n.entity?n.entity.trim():"";if(!o)return void console.warn(Fe("error.config.extra_no_entity",s,{field:i}));const r={entity:o,decimals:di(n.decimals,`${i}.decimals`,s),size:Mt(n.size,`${i}.size`,100,s,St["nodes.size"]),weight:Et(n.weight,ri,`${i}.weight`,"normal",s)};if("inside"===t)return{...r,position:Et(n.position,oi,`${i}.position`,"above",s)};if(!mt(n.prefix)&&"string"!=typeof n.prefix)throw dt("error.config.string",`${i}.prefix`,s);const a="string"==typeof n.prefix?n.prefix.trim():"";return{...r,prefix:a||void 0}}function mi(e,t){const i=Object.fromEntries(ni.map(e=>[e,{showName:!0,showState:!0,inEnergy:!0}]));if(mt(e))return i;const s=ht(e,"nodes",t);hi(s,new Set(ni),"nodes",t);for(const e of ni){if(mt(s[e]))continue;const n=`nodes.${e}`,o=ht(s[e],n,t);hi(o,li,n,t);const r=i[e];r.showName=xt(o.show_name,`${n}.show_name`,!0,t),r.inEnergy=xt(o.in_energy,`${n}.in_energy`,!0,t);const a=xt(o.show_state,`${n}.show_state`,!0,t);"grid"===e||"battery"===e?r.showState=a:mt(o.show_state)||console.warn(Fe("error.config.not_for_node",t,{field:`${n}.show_state`})),"battery"!==e?r.inside=ui(o.inside,"inside",`${n}.inside`,t):mt(o.inside)||console.warn(Fe("error.config.not_for_node",t,{field:`${n}.inside`})),r.label=ui(o.label,"label",`${n}.label`,t)}return i}function fi(e,t,i){if(mt(e))return;const s=ht(e,t,i),n=xt(s.bold,`${t}.bold`,!1,i),o=xt(s.band,`${t}.band`,!1,i);return n||o?{bold:n,band:o}:void 0}function pi(e,t,i){const{charge:s,hold:n,old:o}=function(e,t,i,s=!1){if(mt(e))return{old:!1};const n=ht(e,t,i),o=ft(n.soc,`${t}.soc`,i);if(!o)return console.warn(Fe("error.config.charge_no_soc",i,{field:t})),{old:!1};const r={slots:{ring:{entity:o,min:0,max:100,label:ft(n.label,`${t}.label`,i),percent:!0}},idleValue:"ring",inEnergy:!0},a=!mt(n.show)||!mt(n.plugged)||!mt(n.unplugged);if(s)return{charge:r,old:a};const l=Et(n.show,Ut,`${t}.show`,"charging",i),c=ft(n.plugged,`${t}.plugged`,i);if("always"===l)return{charge:r,hold:{kind:"always"},old:a};if("plugged"!==l)return{charge:r,old:a};if(!c)return console.warn(Fe("error.config.charge_no_plugged",i,{field:t})),{charge:r,old:a};const d=Qt.test(c)?[]:Ot(n.unplugged,`${t}.unplugged`,i);return{charge:r,hold:d.length>0?{kind:"condition",entity:c,operator:"!=",values:d}:{kind:"condition",entity:c,operator:"=",values:["on"]},old:a}}(e.charge,`${t}.charge`,i,!mt(e.show)),r=function(e,t,i){if(mt(e.show))return;if("always"===Et(e.show,ti,`${t}.show`,"always",i))return{kind:"always"};const s=`${t}.condition`,n=mt(e.condition)?{}:ht(e.condition,s,i),o=ft(n.entity,`${s}.entity`,i),r=mt(n.operator)?void 0:Et(n.operator,ii,`${s}.operator`,"=",i),a=(Array.isArray(n.value)?n.value:[n.value]).filter(e=>!mt(e));if(!o||!r||0===a.length)return void console.warn(Fe("error.config.condition_incomplete",i,{field:s}));if("="===r||"!="===r){const e=[];for(const t of a){const i=si(t);void 0===i||e.includes(i)||e.push(i)}return 0===e.length?void console.warn(Fe("error.config.condition_incomplete",i,{field:s})):{kind:"condition",entity:o,operator:r,values:e}}const l="number"==typeof n.value?n.value:Number(n.value);return Array.isArray(n.value)||"boolean"==typeof n.value||!Number.isFinite(l)?(console.warn(Fe("error.config.condition_number",i,{field:s,operator:r})),{kind:"condition",entity:o,operator:r,invalid:!0}):{kind:"condition",entity:o,operator:r,limit:l}}(e,t,i);!mt(e.show)&&o&&console.warn(Fe("error.config.show_twice",i,{field:t}));const a=ct(e.indicators)?e.indicators:{},l=void 0!==s&&ct(e.indicators)&&je.every(e=>mt(a[e])),{idle_value:c,...d}=a,h=Xt(l?d:e.indicators,`${t}.indicators`,i);return mt(e.indicators)||!s||l||console.warn(Fe("error.config.indicators_twice",i,{field:t})),{indicators:l?{...s,...h?.values?{values:h.values}:{},idleValue:"power"===c||"ring"===c?c:s.idleValue,inEnergy:mt(a.in_energy)?s.inEnergy:xt(a.in_energy,`${t}.indicators.in_energy`,!0,i)}:mt(e.indicators)?s:h,highlight:fi(e.highlight,`${t}.highlight`,i),...xt(e.frame,`${t}.frame`,!1,i)?{frame:!0}:{},hold:mt(e.show)?n:r,position:mt(e.position)?void 0:Et(e.position,ei,`${t}.position`,"top",i)}}function gi(e,t,i,s,n){return void 0===e?t:(s&&console.warn(Fe("error.config.rest_both",n,{field:i})),e)}const _i={debug:new Set(["cache_reset"]),entities:new Set(["solar","grid","battery","house","battery_soc","grid_status"]),list:new Set(["enabled","title","rest_label","always_below","consumer_frame","solar_frame","arc","history","scope","default_scope","solar","solar_always"]),ring:new Set(["enabled","animation","solar"]),content:new Set(["max_width","align"]),view:new Set(["default_mode","avg_short_minutes","avg_long_minutes","show_selector","remember","energy_highlight","modes","energy_periods","default_energy","pv_scales","default_pv_scale","expanded","quick_style"]),flow:new Set(["min_w","peak_w","slow_below_w","full_speed_w","more_dots_above_w","max_dots_at_w","max_dots","slow_s","fast_s","animation","inactive_lines","battery_task","design","dot_color","dot_size","line_width","lines","radial"]),colors:new Set([...Ze,...Bt,"battery_inside","arrows","soc_stops","consumer_palette"]),icons:new Set(["solar","grid","house","battery","rest"]),power:new Set(["unit","decimals","digits"])};function wi(e,t,i){$t=i;const s=console.warn;i&&(console.warn=()=>{});try{return function(e,t){const i=ht(e,"config",t);if(function(e,t){for(const i of Object.keys(e))ot.has(i)||rt.has(i)||console.warn(Fe("error.config.unknown_key",t,{field:i}));for(const[i,s]of Object.entries(_i))ct(e[i])&&hi(e[i],s,i,t)}(i,t),mt(i.entities))throw dt("error.config.missing_entities","entities",t);const s=ht(i.entities,"entities",t),n=Array.isArray(s.solar)?function(e,t){const i=new Set,s=[];return e.forEach((e,n)=>{const o=`entities.solar[${n}]`,r="string"==typeof e?{entity:e}:e;if(!ct(r)||"string"!=typeof r.entity||""===r.entity.trim())return void console.warn(Fe("error.config.consumer_entity",t,{field:o,index:n}));const a=r.entity.trim();if("derived"===a)throw dt("error.config.mixed_form",o,t);if(i.has(a))return void console.warn(Fe("error.config.duplicate_consumer",t,{field:o,entity:a}));i.add(a);const l=r.invert;if(!mt(l)&&"boolean"!=typeof l)throw dt("error.config.boolean",`${o}.invert`,t);const c=ft(r.house,`${o}.house`,t);void 0!==c&&"excluded"!==c&&console.warn(Fe("error.config.solar_house",t,{field:`${o}.house`})),s.push({key:a,entity:a,name:ft(r.name,`${o}.name`,t),kwp:mt(r.kwp)?void 0:Mt(r.kwp,`${o}.kwp`,1,t,St["entities.solar.kwp"]),icon:ft(r.icon,`${o}.icon`,t),color:ft(r.color,`${o}.color`,t)??Dt[n%Dt.length],invert:!0===l,excluded:"excluded"===c})}),s}(s.solar,t):[],o=Array.isArray(s.solar)?n.length>0?{kind:"sum"}:{kind:"absent"}:Ft(s.solar,"entities.solar",void 0,t),r=Ft(s.grid,"entities.grid",at,t),a=Ft(s.battery,"entities.battery",lt,t),l=Ft(s.house,"entities.house",void 0,t),c="absent"===l.kind?{kind:"derived"}:l;qt(o,"entities.solar",t),qt(r,"entities.grid",t);const d=[["entities.solar",o],["entities.grid",r],["entities.battery",a],["entities.house",c]].filter(([,e])=>"derived"===e.kind).map(([e])=>e);if(d.length>1)throw dt("error.config.two_derived",d[1],t);let h;h=ft(s.battery_soc,"entities.battery_soc",t),void 0!==h&&"absent"===a.kind&&(console.warn(Fe("error.config.soc_without_battery",t,{field:"entities.battery_soc"})),h=void 0);const u=function(e,t,i){if(mt(e))return;if("string"==typeof e)return void Ve(t,i);const s=ht(e,t,i),n=ut(s.entity,`${t}.entity`,i),o=Ot(s.outage,`${t}.outage`,i),r=Ot(s.ok,`${t}.ok`,i);if(0!==o.length)return{entity:n,outage:o,ok:r};Ve(t,i)}(s.grid_status,"entities.grid_status",t),m=Kt(i.colors,t),{consumers:f,rest:p}=function(e,t,i){if(mt(e))return{consumers:[]};if(!Array.isArray(e))throw dt("error.config.list","consumers",i);const s=new Set,n=[];let o,r=0;for(let a=0;a<e.length;a++){const l=e[a],c=`consumers[${a}]`;if(ct(l)&&!mt(l.type)){if("rest"!==l.type){console.warn(Fe("error.config.unknown_type",i,{field:`${c}.type`}));continue}r++,o?console.warn(Fe("error.config.rest_twice",i,{field:c})):o={entry:l,field:c,after:n.length};continue}if(!ct(l)||"string"!=typeof l.entity||""===l.entity.trim()){console.warn(Fe("error.config.consumer_entity",i,{field:c,index:a}));continue}const d=l.entity;s.has(d)?console.warn(Fe("error.config.duplicate_consumer",i,{field:c,entity:d})):(s.add(d),n.push({key:d,entity:d,name:ft(l.name,`${c}.name`,i),color:ft(l.color,`${c}.color`,i)??t[(a-r)%t.length],icon:ft(l.icon,`${c}.icon`,i),minW:mt(l.min_w)?void 0:Mt(l.min_w,`${c}.min_w`,0,i,St["consumers.min_w"]),...pi(l,c,i)}))}return{consumers:n,rest:o}}(i.consumers,m.consumerPalette,t),g=function(e,t){if(!e)return{rest:{always:!1}};const{entry:i,field:s}=e,n=e=>console.warn(Fe("error.config.rest_not_here",t,{field:`${s}.${e}`}));mt(i.entity)||n("entity"),mt(i.charge)||n("charge");let o=!1;mt(i.show)||(o="always"===Et(i.show,ti,`${s}.show`,"always",t),o||n("show")),mt(i.condition)||n("condition");let r=i.indicators;if(ct(r)&&!mt(r.idle_value)){n("indicators.idle_value");const{idle_value:e,...t}=r;r=t}return{rest:{minW:mt(i.min_w)?void 0:Mt(i.min_w,`${s}.min_w`,0,t,St["consumers.min_w"]),position:mt(i.position)?void 0:Et(i.position,ei,`${s}.position`,"top",t),always:o,highlight:fi(i.highlight,`${s}.highlight`,t),...xt(i.frame,`${s}.frame`,!1,t)?{frame:!0}:{},indicators:Xt(r,`${s}.indicators`,t),order:e.after-.5},name:ft(i.name,`${s}.name`,t),icon:ft(i.icon,`${s}.icon`,t),color:ft(i.color,`${s}.color`,t)}}(p,t),_=ct(i.colors)?i.colors:{},w=ct(i.icons)?i.icons:{};m.rest=gi(g.color,m.rest,"colors.rest",!mt(_.rest),t)??m.rest;const y=function(e,t){const i={...Ue},s=pt(e,"icons",t);for(const e of["solar","grid","house","battery","rest"]){const n=ft(s[e],`icons.${e}`,t);n&&(i[e]=n)}return i}(i.icons,t),b=gi(g.icon,y.rest,"icons.rest",!mt(w.rest),t);b&&(y.rest=b);const v=Mt(i.min_consumer_w,"min_consumer_w",10,t),x=mt(i.max_consumers)?Number.POSITIVE_INFINITY:Mt(i.max_consumers,"max_consumers",1,t),k=Mt(i.update_interval_s,"update_interval_s",5,t),$=pt(i.list,"list",t),S=pt(i.ring,"ring",t),M=f.length>0,A=pt(i.view,"view",t),[E,z]=At([{field:"view.avg_short_minutes",value:Mt(A.avg_short_minutes,"view.avg_short_minutes",2,t),set:!mt(A.avg_short_minutes),gap:0},{field:"view.avg_long_minutes",value:Mt(A.avg_long_minutes,"view.avg_long_minutes",15,t),set:!mt(A.avg_long_minutes),gap:1}],t),C=pt(i.flow,"flow",t),P=Mt(C.min_w,"flow.min_w",10,t),N=Mt(C.peak_w,"flow.peak_w",6e3,t),T=Mt(C.max_dots,"flow.max_dots",5,t),W=[["flow.min_w",P,C.min_w,0],["flow.slow_below_w",N/12,C.slow_below_w,0],["flow.more_dots_above_w",N/3,C.more_dots_above_w,1],["flow.max_dots_at_w",N,C.max_dots_at_w,1]].map(([e,i,s,n])=>({field:e,value:"flow.min_w"===e?P:Mt(s,e,i,t),set:!mt(s),gap:n})),[I,L,R,F]=At(W,t),[O,D]=At([{field:"flow.fast_s",value:Mt(C.fast_s,"flow.fast_s",1.8,t),set:!mt(C.fast_s),gap:0},{field:"flow.slow_s",value:Mt(C.slow_s,"flow.slow_s",5,t),set:!mt(C.slow_s),gap:1}],t);let q=R;mt(C.full_speed_w)||(q=Mt(C.full_speed_w,"flow.full_speed_w",R,t),q<=L&&(q=L+1,console.warn(Fe("error.config.order_used",t,{field:"flow.full_speed_w",value:q})),$t?.push({field:"flow.full_speed_w",used:q,reason:"order"})));const B=zt(i.layout,Nt,"layout","cross",t),V=function(e,t,i,s,n,o){const r=!xt(e.show_selector,"view.show_selector",!0,o),a=Et(e.default_mode,Qe,"view.default_mode","current",o),l=Et(e.default_energy,Ge,"view.default_energy","power",o),c=Et(t.default_scope,Je,"list.default_scope","filtered",o);let d=Rt(e.modes,Qe,"view.modes",o)??(r?[a]:[...Qe]);const h="view.energy_periods";let u=Rt(e.energy_periods,Ge,h,o);const m=void 0===u&&!r;u??=r?[l]:[...Ye],!u.some(e=>"power"!==e)||"derived"!==i.kind&&"derived"!==s.kind||(console.warn(Fe("error.config.energy_derived",o,{field:h})),u=["power"]);const f=u.includes("power");f||(d=["current"]);const p=Rt(t.scope,Je,"list.scope",o)??(r?[c]:[...Je]),g=Et(e.default_pv_scale,Xe,"view.default_pv_scale","share",o),_=n.sources,w=Xe.filter(e=>"share"===e?_.length>1:_.length>0&&_.every(e=>void 0!==e.kwp)),y=Rt(e.pv_scales,Xe,"view.pv_scales",o)??(r?[g]:[...Xe]);let b=n.ring?y.filter(e=>w.includes(e)):[];return n.ring&&0===b.length&&w.length>0&&(console.warn(Fe("error.config.pv_scale",o,{field:"view.pv_scales"})),b=[w[0]]),{modes:d,defaultMode:d.includes(a)?a:d[0],power:f,energyPeriods:u.filter(e=>"power"!==e),energyDefault:m&&u.length>1,defaultEnergy:u.includes(l)?l:u[0],scope:p,defaultScope:p.includes(c)?c:p[0],pvScales:b,defaultPvScale:b.includes(g)?g:b[0]??"share"}}(A,$,r,a,{sources:n,ring:xt(S.solar,"ring.solar",!0,t)},t);return{layout:B,title:ft(i.title,"title",t),memoryId:"number"==typeof i.memory_id?String(i.memory_id):ft(i.memory_id,"memory_id",t),debug:vt(i.debug,t),sources:{solar:o,grid:r,battery:a,house:c,batterySoc:h},gridStatus:u,solarSources:n,consumers:f,rest:g.rest,minConsumerW:v,maxConsumers:x,updateIntervalS:k,list:{enabled:xt($.enabled,"list.enabled",M,t),restLabel:gi(g.name,ft($.rest_label,"list.rest_label",t),"list.rest_label",!mt($.rest_label),t),title:ft($.title,"list.title",t),alwaysBelow:xt($.always_below,"list.always_below",!1,t),consumerFrame:xt($.consumer_frame,"list.consumer_frame",!1,t),solarFrame:xt($.solar_frame,"list.solar_frame",!1,t),arc:xt($.arc,"list.arc",!1,t),history:wt($.history,t),solar:xt($.solar,"list.solar",!1,t),solarAlways:xt($.solar_always,"list.solar_always",!1,t),scope:V.scope,defaultScope:V.defaultScope},ring:{enabled:xt(S.enabled,"ring.enabled",M,t),animation:Et(S.animation,st,"ring.animation","overtake",t),solar:xt(S.solar,"ring.solar",!0,t)},view:{modes:V.modes,defaultMode:V.defaultMode,avgShortMinutes:E,avgLongMinutes:z,remember:xt(A.remember,"view.remember",!0,t),energyHighlight:xt(A.energy_highlight,"view.energy_highlight",!0,t),power:V.power,energyPeriods:V.energyPeriods,energyDefault:V.energyDefault,defaultEnergy:V.defaultEnergy,pvScales:V.pvScales,defaultPvScale:V.defaultPvScale,quickStyle:zt(A.quick_style,Wt,"view.quick_style","segment",t),expanded:Lt(A.expanded,t)},flow:{minW:I,slowBelowW:L,fullSpeedW:q,moreDotsAboveW:R,maxDotsAtW:F,maxDots:T,slowS:D,fastS:O,animation:Et(C.animation,et,"flow.animation","auto",t),design:"string"==typeof C.design&&C.design.trim()?C.design.trim():"none",dotColor:"string"==typeof C.dot_color&&C.dot_color.trim()?C.dot_color.trim():void 0,dotSize:Mt(C.dot_size,"flow.dot_size",100,t),lineWidth:Mt(C.line_width,"flow.line_width",100,t),lines:zt(C.lines,Tt,"flow.lines","cross"===B?"curved":"straight",t),radial:xt(C.radial,"flow.radial",!0,t),inactiveLines:Et(C.inactive_lines,tt,"flow.inactive_lines","show",t),batteryTask:zt(C.battery_task,it,"flow.battery_task","zero_grid",t)},appearance:Et(i.appearance,nt,"appearance","auto",t),...Pt(i.content,t),colors:m,icons:y,nodes:mi(i.nodes,t),extraColors:Vt(i.colors,t),power:Zt(i.power,t),...void 0===i.card_mod?{}:{card_mod:i.card_mod}}}(e,t)}finally{$t=void 0,console.warn=s}}function yi(){const e="abcdefghijklmnopqrstuvwxyz0123456789";return[...crypto.getRandomValues(new Uint8Array(8))].map(t=>e[t%36]).join("")}function bi(e){const t=[],i=e=>{if(Array.isArray(e))for(const t of e)i(t);else if(ct(e)){"string"==typeof e.type&&t.push(e);for(const t of["sections","cards","card"])i(e[t])}};return i(e),t}function vi(e){return"number"==typeof e?String(e):"string"==typeof e&&e.trim()?e:void 0}const xi="enerlens-card",ki="enerlens-card-editor",$i="enerlens-card-detail",Si="EnerLens Card",Mi="1.5.2",Ai={solar:"sensor.solar_power",grid:"sensor.grid_power"},Ei={solar:3200,grid:450},zi="e75ab6c+",Ci={solar_battery:"battery_charge",solar_grid:"grid_export",battery_grid:"grid_export",grid_battery:"grid_import",solar_house:"solar",battery_house:"battery_discharge",grid_house:"grid_import"},Pi=Object.keys(Ci);const Ni={solar_house:0,solar_grid:0,solar_battery:0,grid_house:1,grid_battery:1,battery_house:2,battery_grid:2},Ti={solar_house:0,solar_grid:1,solar_battery:2,grid_house:0,grid_battery:2,battery_house:0,battery_grid:1},Wi=[7,5,3],Ii=[7,5,1],Li=[7,1,3],Ri=[7,1,1];function Fi(e,t,i){let s=Number.POSITIVE_INFINITY;for(let n=0;n<8;n++){let o=0,r=0;for(let t=0;t<3;t++)n&1<<t?r|=i[t]:o+=e[t];for(let e=0;e<3;e++)r&1<<e&&(o+=t[e]);o<s&&(s=o)}return s}function Oi(e,t,i,s,n){const o=Ni[e],r=Ti[e];if(!(s[o]&1<<r))return[0,0];const a=s.slice();a[o]&=~(1<<r);let l=0,c=Math.min(t[o],i[r]);for(let e=0;e<8;e++){let s=0,d=0;for(let i=0;i<3;i++)e&1<<i?d|=a[i]:s+=t[i];for(let e=0;e<3;e++)d&1<<e&&(s+=i[e]);const h=1-(e&1<<o?0:1)-(d&1<<r?1:0);1===h?l=Math.max(l,n-s):-1===h&&(c=Math.min(c,s-n))}return[l,c]}const Di=Number.POSITIVE_INFINITY,qi={zero_grid:["solar_house","solar_battery","solar_grid","battery_house","battery_grid","grid_house","grid_battery"],supply_house:["solar_battery","solar_grid","battery_grid","grid_battery","solar_house","battery_house","grid_house"]},Bi=e=>Number.isFinite(e)&&e>0?e:0;function Vi(e,t,i,s,n,o,r={}){const a=[Bi(e),Bi(t),Bi(s)],l=[Bi(o),Bi(i),Bi(n)];let c=qi[r.task??"zero_grid"].map(e=>[e,Di]);if(r.block){const e=Fi(a,l,Wi),t=Math.max(0,e-Fi(a,l,Ri));let i=Math.max(0,e-Fi(a,l,Ii)),s=Math.max(0,e-Fi(a,l,Li));const n=t-i-s;if(n>0){const t=Math.max(0,Oi("battery_grid",a,l,Wi,e)[1]-i),o=Math.max(0,Oi("grid_battery",a,l,Wi,e)[1]-s);t+o>0&&(i+=n*t/(t+o),s+=n*o/(t+o))}c=[["battery_grid",i],["grid_battery",s],...c]}const d=function(e,t,i){const s=e.slice(),n=t.slice(),o=Wi.slice();let r=Fi(s,n,o);const a=new Map;for(const[e,t]of i){const i=Ni[e],l=Ti[e];if(!(o[i]&1<<l))continue;const[c,d]=Oi(e,s,n,o,r),h=Math.max(0,Math.min(s[i],n[l],Math.max(c,Math.min(t,d))));a.set(e,h),s[i]-=h,n[l]-=h,r-=h,o[i]&=~(1<<l)}return a}(a,l,c),h=1e-9*Math.max(1,a[0]+a[1]+a[2]+l[0]+l[1]+l[2]),u={};for(const[e,t]of d)t>h&&(u[e]=t);return u}function ji(e,t){const{minW:i,slowBelowW:s,fullSpeedW:n,moreDotsAboveW:o,maxDotsAtW:r,maxDots:a,slowS:l,fastS:c}=t.flow;if(!Number.isFinite(e)||e<i)return null;let d=l;if(e>=n)d=c;else if(e>s){d=l-(e-s)/(n-s)*(l-c)}else if(s>0){const t=s/50;d=l*(1+.3*(Math.log(s/Math.max(e,t))/Math.log(50)))}let h=1;if(e>=o){const t=(e-o)/(r-o);h=Math.min(a,2+Math.floor(t*(a-2)))}return{count:h,durationS:d}}function Ki(e,t){const i=[];for(const s of Pi){const n=e[s];if(void 0===n)continue;const o=ji(n,t);o&&i.push({connection:s,w:n,count:o.count,durationS:o.durationS,colorKey:Ci[s]})}return i}function Hi(e,t,i){const s=[],n=[],o=[],r=new Map,a=new Map;e.consumers.forEach((e,t)=>{r.set(e.key,t),e.position&&a.set(e.key,e.position)}),r.set(He,t.rest?.order??e.consumers.length),t.rest?.position&&a.set(He,t.rest.position);for(const r of e.consumers){if(!r.reading.available&&void 0!==t.energy?.consumers[r.entity]){o.push({key:r.key,name:r.name,w:0,color:r.color,entity:r.entity,icon:r.icon,threshold:r.minW??t.minConsumerW,isRest:!1,powerUnknown:!0,highlight:r.highlight,frame:r.frame,indicators:r.indicators});continue}const e=!0===r.held;if(!r.reading.available&&!e)continue;const a=r.reading.available?r.reading.w:0,l=r.minW??t.minConsumerW;if(!i&&!e&&a<l)continue;const c={key:r.key,name:r.name,w:a,color:r.color,entity:r.entity,icon:r.icon,threshold:l,isRest:!1,indicators:r.indicators,idle:Zi(r,a,l,t)||void 0,powerUnknown:!r.reading.available||void 0,highlight:r.highlight,frame:r.frame};(e?n:s).push(c)}const l=i?Number.POSITIVE_INFINITY:Math.max(0,t.maxConsumers-n.length),c=n.concat(Gi(s).slice(0,l)),d=function(e,t,i){const s=t.rest?.minW??t.minConsumerW,n=e.house.available?e.house.w-i.reduce((e,t)=>e+t.w,0):void 0,o=void 0!==n&&n>=s;if(!o&&!t.rest?.always)return;const r=void 0!==n&&n>=0;return{key:He,name:t.list.restLabel??"",w:r?n:0,color:t.colors.rest,icon:t.icons.rest,threshold:s,isRest:!0,powerUnknown:!r||void 0,highlight:t.rest?.highlight,frame:t.rest?.frame,indicators:e.rest?.indicators}}(e,t,c);d&&c.push(d);const h=[],u=[],m=[];for(const e of c){const t=a.get(e.key);("top"===t?u:"bottom"===t?m:h).push(e)}const f=(e,t)=>(r.get(e.key)??0)-(r.get(t.key)??0),p=o.filter(e=>!a.has(e.key));for(const e of o){const t=a.get(e.key);"top"===t?u.push(e):"bottom"===t&&m.push(e)}return u.sort(f).concat(Gi(h),m.sort(f),p)}function Zi(e,t,i,s){const n=e.indicators;return!(!n||"power"===n.idleValue||s.energy)&&(!e.reading.available||t<i)}function Ui(e,t){return(!e.isRest||!e.powerUnknown)&&(e.w>=e.threshold||null!==ji(e.w,t))}function Qi(e,t){const i=e.filter(e=>Ui(e,t)),s=i.reduce((e,t)=>e+t.w,0);return i.map(e=>({key:e.key,share:s>0?e.w/s:0,color:e.color,entity:e.entity,isRest:e.isRest}))}function Gi(e){return e.sort((e,t)=>t.w-e.w)}const Yi="none";let Ji=function(e){for(const t of e){const e=t.spur;"number"!=typeof t.shape?.bias&&"number"==typeof e?.bias&&(t.shape.bias=e.bias),"number"!=typeof t.shape?.bias&&(t.shape.bias=0),"number"!=typeof t.shape?.caps&&(t.shape.caps=0);for(const e of[t.dark,t.light])"number"!=typeof e?.line&&(e.line=80)}return e}([{id:"kugeln",name:"Kugeln",name_en:"Orbs",shape:{caps:5,bias:70},dark:{dot:14,core:30,coreLight:60,glow:0,glowStrength:100,line:80},light:{dot:14,core:20,coreLight:75,glow:0,glowStrength:45,line:80}},{id:"partylicht",name:"Partylicht",name_en:"Party Light",shape:{caps:5,bias:70},dark:{dot:14,core:30,coreLight:60,glow:2,glowStrength:100,line:80},light:{dot:14,core:20,coreLight:75,glow:1,glowStrength:45,line:80}},{id:"leuchtpunkte",name:"Leuchtpunkte",name_en:"Glowing Dots",shape:{caps:5,bias:95},dark:{dot:9,core:20,coreLight:100,glow:2,glowStrength:80,line:80},light:{dot:8,core:20,coreLight:75,glow:2,glowStrength:45,line:80}},{id:"electron",name:"Electron",shape:{caps:5,bias:70},dark:{dot:10,core:40,coreLight:100,glow:0,glowStrength:80,line:80},light:{dot:10,core:40,coreLight:100,glow:0,glowStrength:10,line:80}},{id:"proton",name:"Proton",shape:{caps:3,bias:100},dark:{dot:6,core:38,coreLight:100,glow:2,glowStrength:100,line:80},light:{dot:7,core:64,coreLight:100,glow:2,glowStrength:30,line:80}},{id:"neutrino",name:"Neutrino",shape:{caps:3,bias:100},dark:{dot:6,core:38,coreLight:100,glow:0,glowStrength:100,line:80},light:{dot:7,core:64,coreLight:85,glow:0,glowStrength:30,line:80}}]);function Xi(e){if(e&&e!==Yi)return Ji.find(t=>t.id===e)}function es(e,t){const i=e.name_en?.trim();return i?"de"===Le(t)?e.name:i:e.name}const ts=36e5,is=3e5,ss=864e5,ns=["solar","import","export","discharge","charge","house"],os=new Set(["solar","import","discharge"]),rs={solar:0,import:0,export:0,discharge:0,charge:0,house:0},as=new Map;function ls(e,t){let i=as.get(t);i||(i=new Intl.DateTimeFormat("en-US",{timeZone:t,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",second:"numeric"}),as.set(t,i));const s=i.formatToParts(e),n=e=>Number(s.find(t=>t.type===e)?.value??0);return Date.UTC(n("year"),n("month")-1,n("day"),n("hour"),n("minute"),n("second"))-1e3*Math.floor(e/1e3)}function cs(e,t,i,s){const n=Date.UTC(e,t,i),o=n-ls(n,s);return n-ls(o,s)}const ds={"24h":24,"7d":168,"30d":720,"365d":8760};function hs(e){return void 0!==ds[e]}const us={yesterday:"today",last_week:"week",last_month:"month"};function ms(e,t,i,s){const n=us[e];if(n)return ms(n,ms(n,t,i,s)-1,i,s);const o=ds[e];if(void 0!==o){const i="30d"===e||"365d"===e?ts:is;return Math.ceil((t-o*ts)/i)*i}const r=new Date(t+ls(t,i)),a=r.getUTCFullYear(),l=r.getUTCMonth(),c=r.getUTCDate();if("month"===e)return cs(a,l,1,i);if("year"===e)return cs(a,0,1,i);if("week"===e){return cs(a,l,c-(r.getUTCDay()-s+7)%7,i)}return cs(a,l,c,i)}function fs(e,t,i){const s=ls(e,i);if("hour"===t)return e-((e+s)%ts+ts)%ts;const n=new Date(e+s);return cs(n.getUTCFullYear(),n.getUTCMonth(),"month"===t?1:n.getUTCDate(),i)}function ps(e,t,i,s){if(hs(e))return i;const n=us[e]??e,o=new Date(t+ls(t,s)),r=o.getUTCFullYear(),a=o.getUTCMonth(),l=o.getUTCDate();return"month"===n?cs(r,a+1,1,s):"year"===n?cs(r+1,0,1,s):cs(r,a,l+("week"===n?7:1),s)}function gs(e){return e<=.02?0:e<=.1?1:2}function _s(e){const t=new Map;for(const i of e??[])null!==i.mean&&Number.isFinite(i.mean)&&t.set(i.start,i.mean);return t}class ws{constructor(e,t,i){this.hourly=_s(e),this.fiveMin=_s(t),this.hourStarts=[...this.hourly.keys()].sort((e,t)=>e-t),this.fiveStarts=[...this.fiveMin.keys()].sort((e,t)=>e-t),this.first=Math.min(...this.hourly.keys(),...this.fiveMin.keys(),i??Number.POSITIVE_INFINITY)}get exists(){return Number.isFinite(this.first)}at(e){if(e.hourly){const t=this.hourly.get(e.start);return void 0===t?void 0:{w:t,filled:!1}}const t=this.fiveMin.get(e.start);if(void 0!==t)return{w:t,filled:!1};const i=this.hourly.get(Math.floor(e.start/ts)*ts);return void 0===i?void 0:{w:i,filled:!0}}lastMeasured(e,t){const i=ys(this.hourStarts,e.start-ts,t);if(e.hourly)return void 0===i?void 0:this.hourly.get(i);const s=ys(this.fiveStarts,e.start-is,t);return void 0!==s&&(void 0===i||s+is>=i+ts)?this.fiveMin.get(s):void 0===i?void 0:this.hourly.get(i)}darkNeighbour(e,t,i){const s=e.hourly?this.hourly:this.fiveMin,n=s.get(e.start-ss);if(void 0!==n)return n<i;if(e.start+ss>=t)return!0;const o=s.get(e.start+ss);return void 0===o||o<i}neighbour(e,t){const i=e.hourly?this.hourly:this.fiveMin,s=e=>this.hourly.get(Math.floor(e/ts)*ts),n=i.get(e.start-ss)??(e.hourly?void 0:s(e.start-ss));if(void 0!==n)return n;if(e.start+ss>=t)return 0;return i.get(e.start+ss)??(e.hourly?void 0:s(e.start+ss))??0}}function ys(e,t,i){let s,n=0,o=e.length-1;for(;n<=o;){const i=n+o>>1;e[i]<=t?(s=e[i],n=i+1):o=i-1}return void 0!==s&&s>=i?s:void 0}function bs(e,t){let i=0,s=0;for(const n of ns)n!==e&&(os.has(n)?i+=t[n]:s+=t[n]);return os.has(e)?s-i:i-s}class vs{constructor(){this.own=new Map}add(e,t,i,s){const n=this.own.get(e)??{wh:0,filled:0,ms:0};n.wh+=t,n.ms+=i,s&&(n.filled+=i),this.own.set(e,n)}bars(){return[...this.own.entries()].sort((e,t)=>e[0]-t[0]).map(([e,t])=>({start:e,wh:t.wh,filledShare:t.ms>0?t.filled/t.ms:0,filledMs:t.filled,countedMs:t.ms}))}}function xs(e){const t=new Map,i=i=>{let s=t.get(i);return s||(s=new ws(e.hourly[i],e.fiveMin[i],e.since?.[i]),t.set(i,s)),s},s=ns.filter(t=>void 0!==e.roles[t]),n=["solar","house"].find(t=>void 0===e.roles[t]),o=e.solarSources?.length?e.solarSources.map(e=>({id:e,s:i(e)})):void 0,r=o?.filter(e=>e.s.exists)??[],a=t=>"solar"===t&&o?Math.min(...r.map(e=>e.s.first)):i(e.roles[t]).first,l=s.filter(t=>"solar"===t&&o?r.length>0:i(e.roles[t]).exists),c=l.length===s.length;let d=Number.NEGATIVE_INFINITY,h=Number.NEGATIVE_INFINITY;const u=s.flatMap(t=>"solar"===t&&o?o.map(e=>e.s):[i(e.roles[t])]);for(const t of[...u,...e.consumers.map(i)]){for(const e of t.hourly.keys())h=Math.max(h,e+ts);for(const e of t.fiveMin.keys())d=Math.max(d,e+is)}void 0!==e.hourlyEnd&&(h=e.hourlyEnd),d=Math.max(d,h),void 0!==e.dataEnd&&(d=e.dataEnd);const m=Math.max(e.from,Math.min(e.to,d)),f=void 0===e.neighbourTo?m:Math.max(m,Math.min(e.neighbourTo,d)),p=e.tz??"UTC",g=new Map,_=e=>{const t=Math.floor(e/9e5);let i=g.get(t);return void 0===i&&(i=function(e,t){return fs(fs(e,"day",t)-1,"day",t)}(e,p),g.set(t,i)),i},w=(t,i)=>{const s=t.lastMeasured(i,_(i.start));return void 0!==s&&(s<e.pvZeroBelowW||t.darkNeighbour(i,f,e.pvZeroBelowW))},y=Math.max(e.from,...l.map(a)),b=Math.min(y,m),v=m-b,x=function(e,t,i){const s=[];let n=e;for(;n<t;)if(n%ts===0&&n+ts<=Math.min(t,i))s.push({start:n,end:n+ts,hourly:!0}),n+=ts;else{const e=Math.min(t,(Math.floor(n/is)+1)*is);s.push({start:n,end:e,hourly:!1}),n=e}return s}(b,m,h),k={...rs},$={...rs},S=new Map,M=new Map,A={},E=new Map(r.map(e=>[e.id,{wh:0,filledMs:0,counted:0}]));for(const t of x){const s=(t.end-t.start)/ts,a={...rs},d=new Set,h=[];let u=0;for(const n of l){if("solar"===n&&o){let i=0;for(const{id:n,s:o}of r){if(t.start<o.first)continue;const r=E.get(n),a=o.at(t);let l,c=!1;if(a?(l=a.w,c=a.filled):w(o,t)?l=0:(l=o.neighbour(t,f),c=!0),e.houseExcluded?.includes(n)&&(u+=l),r.wh+=l*s,r.counted+=t.end-t.start,e.bucketOf){const i=M.get(n)??new vs;M.set(n,i),i.add(e.bucketOf(t.start),l*s,t.end-t.start,c)}c&&(r.filledMs+=t.end-t.start,d.add("solar")),i+=l}a.solar=i;continue}const l=i(e.roles[n]),c=l.at(t);c?(a[n]=c.w,c.filled&&d.add(n)):"solar"===n&&w(l,t)?a.solar=0:h.push(n)}if(1===h.length&&!n&&c){const e=h[0];"house"===e?a.house=Math.max(0,bs(e,a))-u:a[e]=Math.max(0,bs(e,{...a,house:a.house+u})),d.add(e)}else for(const s of h)a[s]=i(e.roles[s]).neighbour(t,f),d.add(s);let m=0;n&&(m=bs(n,a),a[n]=Math.max(0,m),d.size>0&&d.add(n));for(const i of ns){const o=(i===n?m:a[i])*s;if(k[i]+=o,d.has(i)&&($[i]+=t.end-t.start),e.bucketOf){const s=S.get(i)??new vs;S.set(i,s),s.add(e.bucketOf(t.start),o,t.end-t.start,d.has(i))}}if(c){const t=Vi(a.solar,a.import,a.export,a.discharge,a.charge,"house"===n?a.house:a.house+u,{block:!0,task:e.batteryTask});for(const[e,i]of Object.entries(t))A[e]=(A[e]??0)+i*s}}const z={};for(const e of ns){const t=e===n?c:l.includes(e);z[e]=t?{wh:k[e],filledShare:v>0?$[e]/v:0,filledMs:$[e],countedMs:v}:null}const C={},P=new Map,N=e.bucketOf;for(const t of e.consumers){const s=N?{buckets:new vs,of:N}:void 0,n=i(t),o=e.darkConsumers?.includes(t)?e=>w(n,e):void 0;C[t]=ks(n,x,b,f,e.to,s,o),s&&C[t]&&P.set(t,s.buckets)}const T=o?Object.fromEntries(o.map(({id:t,s:i})=>{const s=E.get(t);if(!s||i.first>=e.to)return[t,null];const n={wh:s.wh,filledShare:s.counted>0?s.filledMs/s.counted:0,filledMs:s.filledMs,countedMs:s.counted};return i.first>b&&(n.since=i.first),[t,n]})):void 0;let W,I;if(e.bucketOf){W={};for(const e of ns)z[e]&&(W[e]=S.get(e)?.bars()??[]);I={};for(const[e,t]of[...M,...P])I[e]=t.bars()}const L=b>e.from?l.find(e=>a(e)===b):void 0;return{from:b,to:m,dataEnd:d,lateStart:b>e.from,...L?{lateBy:L}:{},main:z,consumers:C,sources:T,flows:A,bars:W,entityBars:I}}function ks(e,t,i,s,n,o,r){if(!e.exists||e.first>=n)return null;let a=0,l=0,c=0;for(const i of t){if(i.start<e.first)continue;const t=e.at(i),n=!t&&!0===r?.(i),d=t?t.w:n?0:e.neighbour(i,s),h=t?t.filled:!n;h&&(l+=i.end-i.start),a+=d*(i.end-i.start)/ts,c+=i.end-i.start,o?.buckets.add(o.of(i.start),d*(i.end-i.start)/ts,i.end-i.start,h)}const d={wh:a,filledShare:c>0?l/c:0,filledMs:l,countedMs:c};return e.first>i&&(d.since=e.first),d}const $s=36e5,Ss=["solar","import","export","discharge","charge","house"];function Ms(e){return Math.ceil(e/$s)*$s}const As=new Map;function Es(e,t){let i=As.get(t);i||(i=new Intl.DateTimeFormat("en-CA",{timeZone:t,year:"numeric",month:"2-digit",day:"2-digit"}),As.set(t,i));const s=i.formatToParts(e),n=e=>s.find(t=>t.type===e)?.value??"";return`${n("year")}-${n("month")}-${n("day")}`}const zs=new Map;function Cs(e,t,i){const s=`${e}|${i}`,n=zs.get(s);if(n&&t>=n.lastEnd&&t<n.nextEnd)return n.days.slice();const{days:o,nextEnd:r}=function(e,t,i){const s=[];let n=fs(e,"day",i);Ms(n)<e&&(n=fs(n+936e5,"day",i));for(;;){const e=fs(n+936e5,"day",i),o=Ms(n),r=Ms(e);if(r>t)return{days:s,nextEnd:r};s.push({name:Es(n+432e5,i),start:o,end:r}),n=e}}(e,t,i);return zs.size>50&&zs.clear(),zs.set(s,{days:o,lastEnd:o.at(-1)?.end??e,nextEnd:r}),o.slice()}function Ps(e,t){if(!e)return null;const i=e.countedMs??t,s={wh:e.wh,filledMs:e.filledMs??e.filledShare*i,countedMs:i};return void 0!==e.since&&(s.since=e.since),s}function Ns(e,t){const i=xs({...e,from:t.start,to:t.end,consumers:[]}),s=i.to-i.from,n={};for(const e of Ss)e in i.main&&(n[e]=Ps(i.main[e],s));const o=i.sources?Object.fromEntries(Object.entries(i.sources).map(([e,t])=>[e,Ps(t,s)])):void 0;return{from:i.from,to:i.to,main:n,sources:o,flows:i.flows}}function Ts(e,t,i,s=[]){if(0===i.length)return{};const n=Ws(e,t.start,t.end,i,s);return Object.fromEntries(i.map(e=>[e,Ps(n.consumers[e],n.to-n.from)]))}function Ws(e,t,i,s,n,o){return xs({...e,roles:{},solarSources:void 0,houseExcluded:void 0,from:t,to:i,consumers:s,darkConsumers:n,bucketOf:o})}class Is{constructor(e){this.bucketOf=e,this.totals=new Map,this.bars=new Map}addDay(e,t,i){i&&(this.totals.set(e,Fs(this.totals.get(e),i)),this.barsOf(e).add(this.bucketOf(t),i.wh,i.filledMs,i.countedMs))}addResult(e){for(const[t,i]of Object.entries(e.consumers)){const s=Ps(i,e.to-e.from);if(!s)continue;this.totals.set(t,Fs(this.totals.get(t),s));const n=this.barsOf(t);for(const i of e.entityBars?.[t]??[])n.add(i.start,i.wh,i.filledMs??0,i.countedMs??0)}}result(e,t,i){const s={};for(const[t,n]of this.totals){const o={wh:n.wh,filledMs:n.filledMs,countedMs:n.countedMs,bars:this.bars.get(t)?.bars()??[]},r=n.since??(void 0!==i[t]&&i[t]>e?i[t]:void 0);void 0!==r&&(o.since=r),s[t]=o}return{from:e,to:t,series:s}}barsOf(e){let t=this.bars.get(e);return t||(t=new Rs,this.bars.set(e,t)),t}}function Ls(e,t,i,s,n){return function(e){const t=e.to-e.from,i={};for(const s of Ss)s in e.main&&(i[s]=Ps(e.main[s],t));return{from:e.from,to:e.to,main:i,sources:e.sources?Object.fromEntries(Object.entries(e.sources).map(([e,i])=>[e,Ps(i,t)])):void 0,flows:e.flows,consumers:Object.fromEntries(Object.entries(e.consumers).map(([e,i])=>[e,Ps(i,t)])),bars:e.bars,entityBars:e.entityBars,dataEnd:e.dataEnd}}(xs({...e,from:t,to:i,consumers:s,bucketOf:n}))}class Rs{constructor(){this.own=new Map}add(e,t,i,s){const n=this.own.get(e)??{wh:0,filled:0,ms:0};n.wh+=t,n.filled+=i,n.ms+=s,this.own.set(e,n)}bars(){return[...this.own.entries()].sort((e,t)=>e[0]-t[0]).map(([e,t])=>({start:e,wh:t.wh,filledShare:t.ms>0?t.filled/t.ms:0,filledMs:t.filled,countedMs:t.ms}))}}function Fs(e,t){return e?(e.wh+=t.wh,e.filledMs+=t.filledMs,e.countedMs+=t.countedMs,void 0!==t.since&&(void 0===e.since||t.since<e.since)&&(e.since=t.since),e):{...t}}const Os=36e5,Ds=864e5,qs={startMs:1e4,pauseMs:1e3,openMs:3e3,retryMs:3e4,retryMaxMs:6e5,tickMs:3e5,recheckMs:Ds},Bs=60*Ds;function Vs(e){return"year"===e||"365d"===e}const js=`${xi} ${Mi} ${zi}`;function Ks(e,t,i,s){const n=["entity",js,e,t,i];return void 0!==s&&n.push(s),JSON.stringify(n)}const Hs="enerlens-energy",Zs=new Map,Us=new Map,Qs=new Map,Gs=new Set,Ys=new Map;let Js,Xs=!1,en=!1;function tn(){return Js||(Js=new Promise(e=>{let t=!1;const i=i=>{t||(t=!0,e(i))},s=setTimeout(()=>i(void 0),qs.openMs);try{const e=globalThis.indexedDB;if(!e||zi.endsWith("+"))return clearTimeout(s),void i(void 0);const n=e.open(Hs,1);n.onupgradeneeded=()=>{const e=n.result;e.objectStoreNames.contains("days")||e.createObjectStore("days"),e.objectStoreNames.contains("meta")||e.createObjectStore("meta",{keyPath:"key"})},n.onsuccess=()=>{clearTimeout(s);const e=n.result;t?e.close():(e.onversionchange=()=>{e.close(),Js=void 0},e.onclose=()=>{Js=en?Promise.resolve(void 0):void 0,en=!0},i(e))},n.onerror=()=>{clearTimeout(s),i(void 0)},n.onblocked=()=>{clearTimeout(s),i(void 0)}}catch{clearTimeout(s),i(void 0)}}),Js)}function sn(){const e=Js;Js=Promise.resolve(void 0),e?.then(e=>{try{e?.close()}catch{}}),console.warn("EnerLens: the browser's energy cache does not answer - memory only from now on")}function nn(e,t=!0){return new Promise((i,s)=>{const n=setTimeout(()=>{t&&sn(),s(new Error("EnerLens: IndexedDB timeout"))},qs.openMs);e.then(e=>{clearTimeout(n),i(e)},e=>{clearTimeout(n),s(e)})})}function on(e){return new Promise((t,i)=>{e.oncomplete=()=>t(),e.onerror=()=>i(e.error),e.onabort=()=>i(e.error)})}function rn(e){return new Promise((t,i)=>{e.onsuccess=()=>t(e.result),e.onerror=()=>i(e.error)})}const an=(e,t)=>`${e}\0${t}`;function ln(e,t,i,s){let n=Number.POSITIVE_INFINITY;const o=e=>void 0===e?e:Math.max(e,s);for(const s of i){const i=o(e[s]),r=o(t[s]);i!==r&&(n=Math.min(n,i??Number.POSITIVE_INFINITY,r??Number.POSITIVE_INFINITY))}return n===Number.POSITIVE_INFINITY?void 0:n}async function cn(e,t=!0,i=0,s="UTC"){let n=Zs.get(e);if(n||(n=new Map,Zs.set(e,n)),!t||Gs.has(e))return n;Gs.add(e);const o=await tn();if(!o)return n;try{const t=o.transaction(["days","meta"],"readonly"),r=IDBKeyRange.bound(an(e,""),an(e,"￿")),a=t.objectStore("days"),[l,c,d]=await nn(Promise.all([rn(a.getAll(r)),rn(a.getAllKeys(r)),rn(t.objectStore("meta").get(e))])),h=Us.get(e);let u;if(d&&h){const e=d.since,t=[...new Set([...Object.keys(e),...Object.keys(h.since)])],n=ln(e,h.since,t,i);void 0!==n&&(u=Es(Math.max(n,0)-Ds,s))}const m=[];c.forEach((t,i)=>{const s=String(t).slice(e.length+1);void 0!==u&&s>=u?m.push(s):n.has(s)||n.set(s,l[i])}),d&&!h&&Us.set(e,d),void 0!==u&&m.length>0&&await hn(e,u)}catch(e){console.warn("EnerLens: day cache not readable, memory only",e)}return n}async function dn(e,t,i){const s=Zs.get(e)??new Map;Zs.set(e,s);for(const[e,i]of t)s.set(e,i);if(!i){const i=Ys.get(e)??new Set;for(const[e]of t)i.add(e);return void Ys.set(e,i)}const n=Ys.get(e);Ys.delete(e);const o=new Map(t);for(const e of n??[]){const t=s.get(e);t&&!o.has(e)&&o.set(e,t)}const r=await tn();if(r)try{const t=r.transaction(["days","meta"],"readwrite"),i=t.objectStore("days");for(const[t,s]of o)i.put(s,an(e,t));const s=Us.get(e);s&&t.objectStore("meta").put(s),await nn(on(t))}catch(e){console.warn("EnerLens: day cache not writable, memory only",e)}}async function hn(e,t){const i=await tn();if(i)try{const s=i.transaction(["days"],"readwrite");s.objectStore("days").delete(IDBKeyRange.bound(an(e,t),an(e,"￿"))),await nn(on(s))}catch(e){console.warn("EnerLens: day cache not writable, memory only",e)}}let un;function mn(){return void 0!==un}function fn(){return un||(un=gn(async()=>{Zs.clear(),Us.clear(),Qs.clear(),Gs.clear(),Ys.clear(),Zn.clear(),Sn.clear(),Mn.clear(),An.clear(),ro.clear(),lo.clear(),Bn.clear(),Xn.clear(),Yn.clear(),Jn.clear(),Tn=void 0,eo=0,to=0,io.clear(),Xs=!1,await new Promise(e=>{let t,i=!1;const s=s=>{if(!i){i=!0,clearTimeout(n);try{t?.close()}catch{}e(s)}},n=setTimeout(()=>{sn(),s(!1)},qs.openMs);try{const e=globalThis.indexedDB;if(!e)return void s(!1);let n=!1;const o=e.open(Hs);o.onupgradeneeded=()=>{n=!0,o.transaction?.abort()},o.onsuccess=()=>{if(t=o.result,i)return void t.close();if(!t.objectStoreNames.contains("days")||!t.objectStoreNames.contains("meta"))return void s(!0);const e=t.transaction(["days","meta"],"readwrite");e.objectStore("days").clear(),e.objectStore("meta").clear(),e.oncomplete=()=>s(!0),e.onerror=()=>s(!1),e.onabort=()=>s(!1)},o.onerror=()=>s(n),o.onblocked=()=>s(!1)}catch{s(!1)}})?console.info("EnerLens: energy cache cleared"):console.warn("EnerLens: energy cache cleared in this page only - the browser's could not be reached")}).finally(()=>{un=void 0})),un}let pn=Promise.resolve();function gn(e){const t=pn.then(e,e);return pn=t.catch(()=>{}),t}const _n=e=>new Promise(t=>setTimeout(t,e));function wn(e,t){return Ks(e.tz,t,e.inverted.has(t))}function yn(e,t){for(const[i,s]of Object.entries(e.pairs))if(s.includes(t))return i;return t}function bn(e,t){const i=e.dark.includes(t);return Ks(e.tz,t,e.inverted.has(yn(e,t)),i?e.base.pvZeroBelowW:void 0)}function vn(e){return e.consumers.map(t=>({id:t,key:wn(e,t),dark:!1}))}function xn(e){return e.sensors.map(t=>({id:t,key:bn(e,t),dark:e.dark.includes(t)}))}function kn(e){return[...new Set([e.balance,...vn(e).map(e=>e.key),...xn(e).map(e=>e.key)])]}function $n(e,t){return fs(e-400*Ds,"day",t)}const Sn=new Map,Mn=new Map,An=new Map;async function En(e,t,i,s){const n={},o=e.rows(await e.ask("day",i-32*Ds,i,t),t);for(const e of t)(o[e]?.length??0)>0&&(n[e]=0);const r=t.filter(e=>void 0===n[e]);if(r.length>0){const t=e.rows(await e.ask("day",i,s,r),r),o=new Map;for(const i of r){const s=t[i]??[];if(0===s.length)continue;const n=Math.min(...s.map(e=>e.start)),r=fs(n,"month",e.tz),a=o.get(r)??new Map;a.set(i,n),o.set(r,a)}for(const t of o.values()){const s=[...t.keys()],o=Math.min(...t.values())-Ds,r=Math.max(...t.values())+Ds+Os,a=e.rows(await e.ask("hour",o,r,s),s);for(const e of s){const t=a[e]??[];if(0===t.length)continue;const s=Math.min(...t.map(e=>e.start));n[e]=s<i-Ds?0:s}}}for(const e of t)Mn.set(e,n[e]??null)}function zn(e,t){return[...e.mains,...e.sources].some(e=>void 0!==t[e])}function Cn(e){return[...new Set([...e.mains,...e.sources].map(t=>yn(e,t)))]}async function Pn(e,t,i){const s=`${e.ids.join(",")}|${JSON.stringify(e.pairs)}|${t}`;let n=Sn.get(s);if(n){const o=An.get(s);if(o&&i>=o.next){const r=e.ids.filter(e=>null==Mn.get(e)),a=Math.min(2*o.wait,Os);An.set(s,{next:i+o.wait,wait:a}),n=n.then(()=>r.length>0?En(e,r,t,i):void 0),Sn.set(s,n),n.catch(()=>Sn.delete(s)),n.then(()=>{Cn(e).some(e=>null==Mn.get(e))||An.delete(s)},()=>{})}}else Sn.size>20&&(Sn.clear(),An.clear()),n=En(e,e.ids,t,i).then(()=>{Cn(e).some(e=>null==Mn.get(e))?An.set(s,{next:i+qs.tickMs,wait:qs.tickMs}):An.delete(s)}),Sn.set(s,n),n.catch(()=>Sn.delete(s));await n;const o={};for(const t of e.ids){const e=Mn.get(t);null!=e&&(o[t]=e)}for(const[t,i]of Object.entries(e.pairs))if(void 0!==o[t])for(const e of i)o[e]=o[t];return o}function Nn(e){return null!=e&&e.filledMs>0}let Tn;async function Wn(e,t,i,s,n){const o=new Set,r=new Map;for(const e of t)for(const t of e.empty??[]){const i=r.get(t.key)??[];i.push([e.day.name,{kind:"entity",value:null,checked:s,filled:!1}]),r.set(t.key,i)}for(const[t,i]of r)await dn(t,i,e.persist);let a=t.filter(e=>e.balance||e.own.length>0);const l=a[0]?.day,c=a.at(-1)?.day;if(!l||!c)return{changed:o,stored:0};const d=a.some(e=>e.balance),h=a.flatMap(t=>t.own.map(t=>yn(e,t.id))),u=[...new Set([...d?e.ids:[],...h])],m=e.rows(await e.ask("hour",l.start-2*Ds,c.end+Ds+Os,u));let f=co(m,Os)??Number.NEGATIVE_INFINITY;void 0!==n&&(f=Math.max(f,n));const p=Zs.get(e.balance);!d&&a.every(e=>p?.has(e.day.name))?f=Math.max(f,c.end+Ds):f<c.end+Ds&&(f=Math.max(f,await async function(e,t){if(Tn&&Math.abs(t-Tn.at)<qs.tickMs)return Tn.end;const i=e.rows(await e.ask("hour",t-108e5,void 0,e.ids));let s=Number.NEGATIVE_INFINITY;for(const e of Object.values(i))for(const t of e)s=Math.max(s,t.start+Os);return Tn={at:t,end:s},s}(e,s))),a=a.filter(e=>e.day.end+Ds<=f);const g={...e.base,hourly:m,fiveMin:{},since:i,neighbourTo:s,dataEnd:f,hourlyEnd:f},_=[],w=new Map;for(const{day:t,balance:i,own:n}of a){if(i){const e=Ns(g,t),i={kind:"balance",...e,checked:s,filled:Object.values(e.main).some(Nn)||Object.values(e.sources??{}).some(Nn)},n=p?.get(t.name);n&&!Rn(n,i)?o.add(t.name):n&&(i.stable=(n.stable??0)+1),_.push([t.name,i])}if(n.length>0){const i=Ts(g,t,[...new Set(n.map(e=>e.id))],n.filter(e=>e.dark).map(e=>e.id)),r=n.some(t=>!t.dark&&e.dark.includes(t.id))?Ts(g,t,[...new Set(n.filter(e=>!e.dark).map(e=>e.id))],[]):i;for(const e of n){const n=(e.dark?i:r)[e.id]??null,a={kind:"entity",value:n,checked:s,filled:Nn(n)},l=Zs.get(e.key)?.get(t.name);l&&!Fn(l,a)?o.add(t.name):l&&(a.stable=(l.stable??0)+1);const c=w.get(e.key)??[];c.push([t.name,a]),w.set(e.key,c)}}}_.length>0&&await dn(e.balance,_,e.persist);for(const[t,i]of w)await dn(t,i,e.persist);return{changed:o,stored:a.length}}const In=(e,t)=>Math.abs(e-t)<=1e-6*Math.max(1,Math.abs(e),Math.abs(t));function Ln(e,t){return e&&t?In(e.wh,t.wh)&&In(e.filledMs,t.filledMs)&&In(e.countedMs,t.countedMs):!e==!t}function Rn(e,t){if("balance"!==e.kind)return!1;const i=new Set([...Object.keys(e.main),...Object.keys(t.main)]);for(const s of i)if(!Ln(e.main[s],t.main[s]))return!1;const s=new Set([...Object.keys(e.sources??{}),...Object.keys(t.sources??{})]);for(const i of s)if(!Ln(e.sources?.[i],t.sources?.[i]))return!1;const n=new Set([...Object.keys(e.flows),...Object.keys(t.flows)]);for(const i of n)if(!In(e.flows[i]??0,t.flows[i]??0))return!1;return!0}function Fn(e,t){return"entity"===e.kind&&Ln(e.value,t.value)}function On(e,t,i=["year","365d"]){const s=[];return i.includes("year")&&s.push(ms("year",e,t,1)),i.includes("365d")&&s.push(fs(ms("365d",e,t,1),"day",t)),{from:s.length>0?Math.min(...s):ms("year",e,t,1),to:e}}function Dn(e,t,i){const s=t[e];return void 0===s?void 0:Math.max(s,i)}function qn(e,t,i,s,n,o={}){const r=(e,t)=>!o.all&&!0===Zs.get(e)?.has(t),a=vn(e),l=xn(e),c=[];for(const d of t){const t=d.start>=s;if(!t&&!o.early)continue;const h=[],u=[],m=e=>{if(r(e.key,d.name)||h.some(t=>t.key===e.key))return;if(u.some(t=>t.key===e.key))return;const s=Dn(e.id,i,n);void 0!==s&&s<d.end?h.push(e):void 0===s||o.all?t&&a.includes(e)&&h.push(e):u.push(e)};for(const e of a)m(e);for(const e of l)m(e);const f=t&&!r(e.balance,d.name);(f||h.length>0||u.length>0)&&c.push({day:d,balance:f,own:h,...u.length>0?{empty:u}:{}})}return c}const Bn=new Map;async function Vn(e,t,i,s,n=qs.pauseMs,o,r,a=Number.POSITIVE_INFINITY){if(0===t.length)return!1;let l=0;for(const c of function(e,t){const i=new Map;for(const s of e){const e=fs(s.day.start+432e5,"month",t),n=i.get(e)??[];n.push(s),i.set(e,n)}return[...i.entries()].sort((e,t)=>e[0]-t[0]).map(([,e])=>e)}(t,e.tz)){if(o?.())throw new Error("EnerLens: stale long period request");const t=c.some(e=>e.balance||e.own.length>0),d=`${e.balance}|${c[0].day.name.slice(0,7)}`,h=Bn.get(d);if(t&&void 0!==h&&s-h.at<h.wait)continue;if(t&&l>=a)return!0;t&&l>0&&await _n(n),t&&l++;const{stored:u}=await Wn(e,c,i,s,r);if(t&&0===u){const e=h?Math.min(2*h.wait,Os):qs.tickMs;Bn.set(d,{at:s,wait:e})}else Bn.delete(d)}return!1}async function jn(e,t,i,s){const n=new Map([...xn(e),...vn(e)].map(e=>[e.key,e.id])),o=[];let r=!1;const a=Es(i-2*Ds,e.tz),l=Es(s,e.tz);for(const t of kn(e)){const e=Zs.get(t);for(const t of e?.keys()??[])t<l&&e?.delete(t)}const c=e.persist?Us:Qs;for(const l of kn(e)){const d=c.get(l)??(e.persist?void 0:Us.get(l)),h=l===e.balance?[...e.mains,...e.sources]:[n.get(l)??JSON.parse(l)[3]],u={key:l,lastUsed:i,since:Object.fromEntries(h.filter(e=>void 0!==t[e]).map(e=>[e,t[e]]))};let m=!d||Es(d.lastUsed,e.tz)!==Es(i,e.tz);if(d){const i=ln(d.since,t,h,s);if(void 0!==i){m=!0,r=!0;const t=Es(Math.max(i,0)-Ds,e.tz),s=Zs.get(l),n=[...s?.keys()??[]].filter(e=>e>=t);for(const e of n)s?.delete(e);e.persist&&t<=a&&await hn(l,t)}JSON.stringify(d.since)!==JSON.stringify(u.since)&&(m=!0)}c.set(l,u),m&&o.push(l)}if(r&&(Sn.clear(),An.clear(),ro.clear(),lo.clear()),!e.persist)return;const d=kn(e).filter(e=>Ys.has(e));for(const e of d)await dn(e,[],!0);await async function(e){if(0===e.length)return;const t=await tn();if(t)try{const i=t.transaction(["meta"],"readwrite");for(const t of e){const e=Us.get(t);e&&i.objectStore("meta").put(e)}await nn(on(i))}catch(e){console.warn("EnerLens: day cache not writable, memory only",e)}}(o.filter(e=>!d.includes(e)))}function Kn(e,t,i,s){const n=fs(t,"day",i),o=fs(n-1,"day",i),r=Cs(e,t,i).filter(e=>e.end+Ds<=s&&e.end<=Math.ceil(o/Os)*Os),a=r.at(-1);return{days:r,liveFrom:a?a.end:e}}function Hn(e,t,i,s){const n=[...e.sensors,...e.consumers].map(e=>Dn(e,t,i)).filter(e=>void 0!==e);return Math.min(s,...n)}const Zn=new Map;async function Un(e,t,i,s=!1,n,o=!1,r=Number.POSITIVE_INFINITY){e.persist&&await async function(e){if(Xs)return;Xs=!0;const t=await tn();if(t)try{const i=t.transaction(["days","meta"],"readwrite"),s=i.objectStore("meta"),n=await nn(rn(s.getAll()),!1),o=new Date(e-400*Ds).toISOString().slice(0,10),r=i.objectStore("days");for(const t of n)e-t.lastUsed>Bs?(s.delete(t.key),r.delete(IDBKeyRange.bound(an(t.key,""),an(t.key,"￿")))):r.delete(IDBKeyRange.bound(an(t.key,""),an(t.key,o),!1,!0));await nn(on(i),!1)}catch(e){console.warn("EnerLens: day cache clean-up failed",e)}}(t);const a=On(t,e.tz,e.long),l=$n(t,e.tz);await Promise.all(kn(e).map(t=>cn(t,e.persist,l,e.tz)));const c=await Pn(e,l,t);if(await jn(e,c,t,l),!zn(e,c))return!1;const d=Zn.get(e.balance);if(!o&&!s&&void 0!==d&&t-d<qs.tickMs)return!1;const h=Math.max(a.from,Gn(e,c,a.from)),{days:u}=Kn(o?h:Hn(e,c,a.from,h),t,e.tz,Math.floor(t/Os)*Os-Os),m={early:!o},{setup:f,since:p}=o?{setup:e,since:c}:await async function(e,t,i,s){const n=[...Jn.values()].map(e=>e.setup).filter(t=>t.tz===e.tz&&t.persist===e.persist),o=Qn(e,n);if(o.length===e.consumers.length)return{setup:e,since:t};const r=[...new Set([...e.ids,...o])],a={...e,consumers:o,ids:r,rows:t=>e.rows(t,r,e.inverted)};return await Promise.all(kn(a).map(t=>cn(t,e.persist,i,e.tz))),{setup:a,since:await Pn(a,i,s)}}(e,c,l,t),g=await Vn(f,qn(f,u,p,h,a.from,m),p,t,i,n,void 0,r);return!o&&(!!g||(qn(f,u,p,h,a.from,m).length>0?Zn.set(e.balance,t):Zn.delete(e.balance),!1))}function Qn(e,t){const i=new Set(e.consumers);for(const s of t)for(const t of s.consumers)e.inverted.has(t)===s.inverted.has(t)&&i.add(t);return[...i]}function Gn(e,t,i){let s=i;for(const i of e.mains)void 0!==t[i]&&(s=Math.max(s,t[i]));const n=e.sources.map(e=>t[e]).filter(e=>void 0!==e);return n.length>0&&(s=Math.max(s,Math.min(...n))),s}const Yn=new Map,Jn=new Map,Xn=new Map;let eo=0,to=0;const io=new Map;function so(e,t){const i=`${e.balance}|${e.consumers.join(",")}`;return Jn.set(i,{setup:e,seen:t}),i}function no(e){Jn.delete(e)}async function oo(e,t,i){const s=Qn(e,t),n=[...new Set([...e.ids,...s])],o={...e,consumers:s,ids:n,rows:t=>e.rows(t,n,e.inverted)},r=On(i,e.tz,e.long),a=$n(i,e.tz),l={...await Pn(e,a,i)};if(!zn(e,l))return;for(const s of t)s!==e&&Object.assign(l,{...await Pn(s,a,i),...l});const c=Math.max(r.from,Gn(e,l,r.from)),{days:d}=Kn(Hn(e,l,r.from,c),i,e.tz,Math.floor(i/Os)*Os-Os);if(!Zs.get(e.balance)||0===d.length)return;const h=new Set(d.map(e=>e.name)),u=`${e.balance}|`;for(const e of Xn.keys())e.startsWith(u)&&!h.has(e.slice(u.length))&&Xn.delete(e);const m=Yn.get(e.balance);for(const e of m??[])h.has(e)||m?.delete(e);const f=new Map(qn(o,d,l,c,r.from,{all:!0,early:!0}).map(e=>[e.day.name,e])),p=t=>{const i=f.get(t.name);let s=Number.POSITIVE_INFINITY,n=!1,o=Number.POSITIVE_INFINITY;const r=[...i?.balance?[e.balance]:[],...i?.own.map(e=>e.key)??[]];for(const e of r){const i=Zs.get(e)?.get(t.name);s=Math.min(s,i?.checked??0),n||=!0===i?.filled,o=Math.min(o,i?.stable??0)}const a=Xn.get(`${e.balance}|${t.name}`)??0;return{checked:Math.max(s===Number.POSITIVE_INFINITY?0:s,a),filled:n,stable:o===Number.POSITIVE_INFINITY?0:o}},g=new Set(d.slice(-7).map(e=>e.name)),_=()=>[...d].sort((e,t)=>p(e).checked-p(t).checked)[0];let w=d.find(e=>m?.has(e.name));const y=io.get(e.balance)??0;io.set(e.balance,y+1),w||y%2!=1||(w=_()),w??=[...d].reverse().find(e=>g.has(e.name)&&(e=>i-p(e).checked>=qs.recheckMs)(e)),w??=d.find(e=>{const t=p(e);return t.filled&&i-t.checked>=qs.recheckMs*2**Math.min(t.stable,3)}),w??=_();const b=w?f.get(w.name):void 0;return w&&b?{own:e,shared:o,days:d,pick:w,job:b,since:l}:void 0}const ro=new Map;async function ao(e,t,i,s,n){if(t>i-3*Ds)return n();const o=`${Es(i,s)}|${e}`;if(ro.has(o))return ro.get(o);const r=await n();return ro.size>50&&ro.clear(),ro.set(o,r),r}const lo=new Map;function co(e,t){let i;for(const s of Object.values(e))for(const e of s)(void 0===i||e.start+t>i)&&(i=e.start+t);return i}async function ho(e,t,i,s,n,o,r=!1){const a=e.tz,l=ms(t,i,a,s);if(o?.())throw new Error("EnerLens: stale long period request");await Un(e,i,n,!0,o,!0);const c=On(i,a,e.long);let d=await Pn(e,$n(i,a),i),h=Math.max(l,Gn(e,d,l));const u=Math.floor(i/Os)*Os,m=fs(fs(i,"day",a)-1,"day",a),f=Math.min(m-2*Ds,Math.max(h,m)-2*Ds),p=e.rows(await e.ask("hour",f)),g=e.rows(await e.ask("5minute",u-Ds)),_=function(e,t,i,s){let n=t;const o=[...e.mains,...e.sources,...e.consumers];for(const e of o){if(void 0!==t[e])continue;let o;for(const t of[...i[e]??[],...s[e]??[]])(void 0===o||t.start<o)&&(o=t.start);void 0!==o&&(n===t&&(n={...t}),n[e]=o)}return n}(e,d,p,g);_!==d&&(d=_,h=Math.max(l,Gn(e,d,l)));let w=co(p,Os)??function(e,t){let i;for(const s of Zs.get(e.balance)?.values()??[])"balance"!==s.kind||s.to<=t||(void 0===i||s.to+Ds>i)&&(i=s.to+Ds);return i}(e,h)??h;const y=Math.max(w,co(g,3e5)??w),{days:b,liveFrom:v}=zn(e,d)?Kn(h,i,a,w):{days:[],liveFrom:h};await Vn(e,qn(e,b,d,h,c.from),d,i,n,o,w);const x={...e.base,hourly:p,fiveMin:g,since:d,neighbourTo:i,dataEnd:y,hourlyEnd:w},k=e=>fs(e,"month",a),$=[],S=b[0];if(S&&h<S.start){const t=`head|${e.balance}|${e.ids.join(",")}|${e.consumers.join(",")}|${h}|${S.start}`;$.push(await ao(t,S.start,i,a,async()=>{const t=e.rows(await e.ask("hour",h-2*Ds,S.start+Ds+Os)),i=Math.ceil(h/Os)*Os,s=i>h?e.rows(await e.ask("5minute",h,i)):{};return Ls({...x,hourly:t,fiveMin:s},h,S.start,e.consumers,k)}))}const M=b.filter(t=>!Zs.get(e.balance)?.has(t.name)),A=new Map,E=new Map;for(const e of M){const t=fs(e.start+432e5,"month",a);E.set(t,[...E.get(t)??[],e])}for(const t of E.values()){const i=t[0],s=t[t.length-1],n=e.rows(await e.ask("hour",i.start-2*Ds,s.end+Ds+Os)),o={...x,hourly:n};for(const i of t){const t=Ns(o,i);A.set(i.name,{from:t.from,to:t.to,main:t.main,sources:t.sources,flows:t.flows,consumers:Ts(o,i,e.consumers),dataEnd:i.end})}}for(const t of b){const i=A.get(t.name);if(i){$.push(i);continue}const s=Zs.get(e.balance)?.get(t.name),n={};for(const i of e.consumers){const s=Zs.get(wn(e,i))?.get(t.name);n[i]=s?.value??null}$.push({from:s.from,to:s.to,main:s.main,sources:s.sources,flows:s.flows,consumers:n,dataEnd:t.end})}const z=S?v:h;if(z<i){let t=p,s=x;if(z-2*Ds<f){const n=await async function(e,t,i,s){const n=`${Es(s,e.tz)}|${e.ids.join(",")}|${[...e.inverted].join(",")}|${t}|${i}`,o=lo.get(n);if(o)return o;const r=e.rows(await e.ask("hour",t,i));return lo.size>10&&lo.clear(),lo.set(n,r),r}(e,z-2*Ds,f,i);t=function(e,t){const i={};for(const s of new Set([...Object.keys(e),...Object.keys(t)])){const n=t[s]??[],o=n[0]?.start??Number.POSITIVE_INFINITY;i[s]=[...(e[s]??[]).filter(e=>e.start<o),...n]}return i}(n,p);const o=co(t,Os);void 0!==o&&o>w&&(w=o,s={...x,hourlyEnd:o,dataEnd:Math.max(y,o)})}$.push(Ls({...s,hourly:t},z,i,e.consumers,k))}const C=function(e,t,i,s){let n=0;for(let t=1;t<e.length;t++)e[t].from>e[t-1].to&&(n=t);const o=e.slice(n),r=o[0]?.from??t,a=o.at(-1)?.to??t,l=a-r,c={},d=new Map,h=new Map,u=new Map,m=new Map,f={},p=new Set,g=new Set;let _=!1;const w=(e,t)=>{let i=e.get(t);return i||(i=new Rs,e.set(t,i)),i},y=(e,t,i,n)=>{if(i)for(const t of i)e.add(t.start,t.wh,t.filledMs??0,t.countedMs??0);else e.add(s(t.from),n.wh,n.filledMs,n.countedMs)};for(const e of o){for(const t of Ss){const i=e.main[t];if(!i)continue;d.set(t,Fs(d.get(t),i));let s=h.get(t);s||(s=new Rs,h.set(t,s)),y(s,e,e.bars?.[t],i)}if(e.sources){_=!0;for(const[t,i]of Object.entries(e.sources))g.add(t),i&&(u.set(t,Fs(u.get(t),i)),y(w(m,t),e,e.entityBars?.[t],i))}for(const[t,i]of Object.entries(e.consumers))p.add(t),i&&(u.set(t,Fs(u.get(t),i)),y(w(m,t),e,e.entityBars?.[t],i));for(const[t,i]of Object.entries(e.flows))f[t]=(f[t]??0)+i}for(const e of Ss){const t=d.get(e),i=o.some(t=>e in t.main);i&&(c[e]=t?{wh:t.wh,filledShare:l>0?t.filledMs/l:0}:null)}const b=e=>{const t=u.get(e);if(!t)return null;const s={wh:t.wh,filledShare:t.countedMs>0?t.filledMs/t.countedMs:0},n=i[e];return void 0!==n&&n>r&&(s.since=n),s},v=Object.fromEntries([...p].map(e=>[e,b(e)])),x=_?Object.fromEntries([...g].map(e=>[e,b(e)])):void 0,k={};for(const[e,t]of h)c[e]&&(k[e]=t.bars());const $={};for(const[e,t]of m)$[e]=t.bars();return{from:r,to:a,dataEnd:o.at(-1)?.dataEnd??a,lateStart:r>t,main:c,consumers:v,sources:x,flows:f,bars:k,entityBars:$}}($,l,d,k);if(C.lateStart){const t=function(e,t,i){const s=["solar","import","export","discharge","charge","house"];for(const n of s){const s=e.base.roles[n];if(!s)continue;const o=e.sources.length>0&&!e.mains.includes(s)?[Math.min(...e.sources.map(e=>t[e]??Number.POSITIVE_INFINITY))]:[t[s]];if(o.some(e=>e===i))return n}}(e,d,C.from);t&&(C.lateBy=t);const s=await async function(e,t,i,s,n,o,r,a,l,c){const d=new Map;for(const t of xn(e))e.windowed.includes(t.id)&&d.set(t.id,t);for(const t of vn(e))d.has(t.id)||d.set(t.id,t);const h=new Map;for(const e of d.keys()){const t=n[e];if(void 0===t)continue;const o=Math.max(i,t);o<s&&h.set(e,o)}if(0===h.size)return;const u=[...h.keys()],m=e.dark.filter(e=>h.has(e)),f=Math.min(...h.values()),p=Kn(f,o,e.tz,r).days.filter(e=>e.end<=s),g=(e,t)=>(h.get(e)??Number.POSITIVE_INFINITY)<t.end,_=(e,t)=>Zs.get(d.get(e)?.key??"")?.get(t.name),w=e=>u.filter(t=>g(t,e)&&!_(t,e));if(p.some(e=>w(e).length>0)){if(!l)return"pending";const t=p.map(e=>({day:e,balance:!1,own:w(e).map(e=>d.get(e))})).filter(e=>e.own.length>0);await Vn(e,t,n,o,0,c,r)}const y=new Is(a),b=async(i,s)=>{if(i>=s)return;const n=`early|${e.tz}|${e.base.pvZeroBelowW}|${[...e.inverted].join(",")}|${u.join(",")}|${m.join(",")}|${i}|${s}`;y.addResult(await ao(n,s,o,e.tz,async()=>{const n=[...new Set(u.map(t=>yn(e,t)))],o=e.rows(await e.ask("hour",i-2*Ds,s+Ds+Os,n),n),r=Math.ceil(i/Os)*Os,l=r>i?e.rows(await e.ask("5minute",i,r,n),n):{};return Ws({...t,hourly:o,fiveMin:l},i,s,u,m,a)}))};if(0===p.length)return await b(f,s),y.result(i,s,n);await b(f,p[0].start);const v=new Map;for(const t of p){if(0===w(t).length)continue;const i=fs(t.start+432e5,"month",e.tz);v.set(i,[...v.get(i)??[],t])}const x=new Map;for(const i of v.values()){const s=[...new Set(i.flatMap(w))],n=[...new Set(s.map(t=>yn(e,t)))],o=i[0],r=i[i.length-1],a=e.rows(await e.ask("hour",o.start-2*Ds,r.end+Ds+Os,n),n);for(const e of i){const i=w(e);x.set(e.name,Ts({...t,hourly:a},e,i,m.filter(e=>i.includes(e))))}}for(const e of p){const t=x.get(e.name);for(const i of u)g(i,e)&&y.addDay(i,e.start,t&&i in t?t[i]:_(i,e)?.value)}return await b(p[p.length-1].end,s),y.result(i,s,n)}(e,x,l,C.from,d,i,w,k,r,o);"pending"===s?C.earlyPending=!0:s&&(C.early=s)}return C}const uo=36e5,mo=864e5;function fo(e){return"year"===e||"365d"===e?"month":"today"===e||"24h"===e||"yesterday"===e?"hour":"day"}const po="#positive",go="#negative",_o="#pv-sum";function wo(e){const t={},i=new Set,s=new Map,n=(e,s)=>{"single"===s.kind&&(t[e]=s.entity,s.invert&&i.add(s.entity))},{solar:o,grid:r,battery:a,house:l}=e.sources;if(n("solar",o),"sum"===o.kind){t.solar=_o;for(const t of e.solarSources)t.invert&&i.add(t.entity)}n("house",l);const c=(e,n,o)=>{if("split"===o.kind)t[e]=o.positive,t[n]=o.negative;else if("single"===o.kind){const r={positive:o.entity+po,negative:o.entity+go};s.set(o.entity,r),t[e]=r.positive,t[n]=r.negative,o.invert&&i.add(o.entity)}};return c("import","export",r),c("discharge","charge",a),{roles:t,inverted:i,signed:s}}function yo(e,t){const i=["solar","import","export","discharge","charge","house"],s=[],n=[];for(const o of i){const i=e.roles[o];if(i)if(i!==_o)s.push(i),"solar"===o&&n.push(i);else for(const e of t.solarSources)s.push(e.entity),n.push(e.entity)}const o=s.filter(t=>t!==e.roles.house);return{sensors:[...new Set(s)],dark:n,windowed:[...new Set(o)]}}function bo(e,t){const i=Object.values(e.roles).filter(e=>e!==_o).map(e=>e.endsWith(po)||e.endsWith(go)?e.slice(0,e.lastIndexOf("#")):e),s="sum"===t.sources.solar.kind?t.solarSources.map(e=>e.entity):[];return[...new Set([...i,...s,...t.consumers.map(e=>e.entity)])]}function vo(e){return[...bo(wo(e),{...e,consumers:[]})].sort()}const xo=new Map;function ko(e,t){const i={...e};for(const[s,n]of t){const t=e[s];t&&(i[n.positive]=t.map(e=>({start:e.start,mean:null===e.mean?null:Math.max(e.mean,0)})),i[n.negative]=t.map(e=>({start:e.start,mean:null===e.mean?null:Math.max(-e.mean,0)})))}return i}function $o(e,t,i){const s={};if(!e||"object"!=typeof e)return s;const n=e;for(const e of t){const t=n[e];if(!Array.isArray(t))continue;const o=i.has(e)?-1:1;s[e]=t.flatMap(e=>{const t=e,i="number"==typeof t.start?t.start:Date.parse(String(t.start)),s="number"==typeof t.mean?o*t.mean:null;return Number.isFinite(i)?[{start:i,mean:s}]:[]})}return s}async function So(e,t,i,s,n,o){let r;const a=new Promise((e,i)=>{r=setTimeout(()=>i(new Error(`EnerLens: statistics (${t}) did not answer within ${n} ms`)),n)});try{return await Promise.race([e.callWS({type:"recorder/statistics_during_period",start_time:new Date(i).toISOString(),...void 0!==o?{end_time:new Date(o).toISOString()}:{},statistic_ids:s,period:t,types:["mean"],units:{power:"W"}}),a])}finally{void 0!==r&&clearTimeout(r)}}function Mo(e,t){return hs(e)?0:t}function Ao(e){const t=e.locale?.first_weekday,i=t?["sunday","monday","tuesday","wednesday","thursday","friday","saturday"].indexOf(t):-1;if(i>=0)return i;try{const t=new Intl.Locale(e.locale?.language??e.language??"en"),i=(t.getWeekInfo?.()??t.weekInfo)?.firstDay;if(i)return i%7}catch{}return 1}function Eo(e){const t=Intl.DateTimeFormat().resolvedOptions().timeZone;return"local"===e.locale?.time_zone?t:e.config?.time_zone??t}async function zo(e,t,i,s=Date.now(),n=1e4,o={}){const r=wo(t),{roles:a,inverted:l,signed:c}=r,d=bo(r,t),h=Eo(e);if(Vs(i)){const r=Po(e,t,!0===o.preview,n);return Co(await gn(()=>ho(r,i,s,Ao(e),o.pauseMs??0,o.stale,!0===o.early)),e,t,i,s)}const u=ms(i,s,h,Ao(e)),m=function(e){return void 0!==us[e]}(i),f=m?ps(i,u,s,h):s,p=Math.floor(s/uo)*uo,g=Math.ceil(u/uo)*uo,_=u<g&&u<p-mo,w=Math.floor(f/uo)*uo,y=m&&w<f&&f<=p-mo,b=Math.min(u-mo,fs(fs(u,"day",h)-1,"day",h)),v=!m||f>p-mo,[x,k,$,S,M]=await Promise.all([So(e,"hour",b,d,n,m?f+mo:void 0),v?So(e,"5minute",p-mo,d,n):Promise.resolve({}),So(e,"day",u-32*mo,d,n),_?So(e,"5minute",u,d,n,g):Promise.resolve({}),y?So(e,"5minute",w,d,n,f):Promise.resolve({})]),A=$o(k,d,l);for(const e of[S,M])for(const[t,i]of Object.entries($o(e,d,l)))A[t]=[...i,...A[t]??[]];const E=ko($o($,d,l),c),z=fo(i),C=e=>fs(e,z,h),P=function(e,t){const i={};for(const[s,n]of Object.entries(e)){const e=Math.min(...n.map(e=>e.start));e<t&&(i[s]=e)}return i}(E,u-mo),N={neighbourTo:s,tz:h,roles:a,hourly:ko($o(x,d,l),c),fiveMin:ko(A,c),pvZeroBelowW:t.flow.minW,batteryTask:t.flow.batteryTask,since:P,solarSources:a.solar===_o?t.solarSources.map(e=>e.entity):void 0,houseExcluded:t.solarSources.filter(e=>e.excluded).map(e=>e.entity)},T=xs({...N,bucketOf:C,from:u,to:f,consumers:t.consumers.map(e=>e.entity)}),W=a.solar===_o?t.solarSources.map(e=>e.entity):[];if(m&&function(e,t,i,s){const n=t=>{const i=e[t];return i&&i.length>0?Math.min(...i.map(e=>e.start)):void 0};return Object.values(t).some(e=>{if(!e)return!1;const t=(e===_o?i.map(n):[n(e)]).filter(e=>void 0!==e);return t.length>0&&Math.min(...t)>=s})}(E,a,W,f)){T.from=u,T.lateStart=!1;for(const e of Object.keys(T.main))T.main[e]=null;for(const e of Object.keys(T.consumers))T.consumers[e]=null;if(T.sources)for(const e of Object.keys(T.sources))T.sources[e]=null;T.flows={}}else if(T.lateStart){const e=yo(r,t),i=[...e.windowed,...t.consumers.map(e=>e.entity).filter(t=>!e.windowed.includes(t))],s=new Is(C);s.addResult(Ws(N,u,T.from,i,e.dark,C)),T.early=s.result(u,T.from,P)}const I=Co(T,e,t,i,s,u);return I.final=m&&(T.dataEnd>=f+mo||s>=f+mo+216e5),I}function Co(e,t,i,s,n,o=ms(s,n,Eo(t),Ao(t))){const{roles:r,inverted:a,signed:l}=wo(i),c=Eo(t),d=fo(s),h=function(e,t,i,s,n,o,r=e.from,a=new Map,l=[],c="zero_grid"){const d=Math.max((e.to-e.from)/uo,1/12),h=new Map;for(const[t,n]of Object.entries(i)){const i=e.main[t]?.wh;h.set(n,void 0===i?null:s.has(n)?-i:i)}for(const[t,i]of Object.entries(e.consumers))h.set(t,i?.wh??null);for(const[t,i]of Object.entries(e.sources??{})){const e=i?.wh;h.set(t,void 0===e?null:s.has(t)?-e:e)}for(const[e,t]of a){const i=h.get(t.positive),n=h.get(t.negative),o=null==i||null==n?null:i-n;h.set(e,null===o?null:s.has(e)?-o:o)}const u=e=>{const t=gs(e);return{tier:t,note:t>0?Fe("energy.filled",n,{percent:No(e,n)}):""}},m={};for(const t of Object.keys(e.main)){const i=e.main[t];m[t]=i?u(i.filledShare):{tier:0,note:""}}const f={};let p=m.house?.tier??0;for(const[i,s]of Object.entries(e.consumers)){let e;e=s?void 0!==s.since?{tier:2,note:Fe("energy.since",n,{date:To(s.since,n,Lo(t))})}:u(s.filledShare):{tier:2,note:Fe("energy.none",n)},f[i]=e,p=Math.max(p,e.tier),e.tier}if(e.sources){let i={tier:0,note:""};for(const[s,o]of Object.entries(e.sources)){let e;e=o?void 0!==o.since?{tier:2,note:Fe("energy.since",n,{date:To(o.since,n,Lo(t))})}:u(o.filledShare):{tier:2,note:Fe("energy.none",n)},f[s]=e,e.tier>i.tier&&(i=e)}m.solar=i}const g={tier:p,note:p>0?Fe("energy.rest",n):""},_=!0===i.discharge?.endsWith(po),w={},y=Object.keys(i).every(t=>null!==e.main[t]);if(i.import?.endsWith(po)&&y){const t=t=>Math.max(0,(e.main[t]?.wh??0)/d),s=t("import")-t("export"),n=l.reduce((t,i)=>t+(e.sources?.[i]?.wh??0),0),o=void 0===i.house?t("house"):Math.max(0,((e.main.house?.wh??0)+n)/d);Object.assign(w,Vi(t("solar"),Math.max(s,0),Math.max(-s,0),_?0:t("discharge"),_?0:t("charge"),o,{block:!0,task:c}))}else if(!i.import?.endsWith(po))for(const[t,i]of Object.entries(e.flows))_&&t.includes("battery")||(w[t]=i/d);return{period:t,from:e.from,to:e.to,lateStart:e.lateStart,hours:d,meanW:e=>{const t=h.get(e);return null==t?null:t/d},flowsW:w,marks:{roles:m,consumers:f,rest:g},fetchedAt:o,start:r}}(e,s,r,a,t,n,Mo(s,o),l,i.solarSources.filter(e=>e.excluded).map(e=>e.entity),i.flow.batteryTask);if(h.detail={step:d,bars:e.bars??{},entityBars:e.entityBars??{},axisFrom:fs(o,d,c),axisTo:ps(s,o,n,c)},e.lateBy&&(h.lateBy=e.lateBy),e.early){const t={from:e.early.from,to:e.early.to,roles:{},sources:{}};for(const[i,s]of Object.entries(r)){if("house"===i)continue;const n=e.early.series[s];n&&(t.roles[i]=n)}if(r.solar===_o){for(const s of i.solarSources){const i=e.early.series[s.entity];i&&(t.sources[s.entity]=i)}const s=1===i.solarSources.length?i.solarSources[0]:void 0;s&&t.sources[s.entity]&&(t.roles.solar=t.sources[s.entity])}for(const s of i.consumers){const i=e.early.series[s.entity];i&&!t.sources[s.entity]&&(t.sources[s.entity]=i)}h.detail.early=t}return e.earlyPending&&(h.detail.earlyPending=!0),h}function Po(e,t,i,s=1e4){const n=wo(t),{roles:o,inverted:r,signed:a}=n,l=bo(n,t),c=Eo(e),d=o.solar===_o?t.solarSources.map(e=>e.entity):[],h=t.solarSources.filter(e=>e.excluded).map(e=>e.entity),u=t.consumers.map(e=>e.entity),m=new Set([...Object.values(o).map(e=>e?e.replace(/#(positive|negative)$/,""):""),...d]);return{tz:c,ids:l,rows:(e,t=l,i=r)=>ko($o(e,t,i),a),base:{roles:o,pvZeroBelowW:t.flow.minW,batteryTask:t.flow.batteryTask,tz:c,solarSources:d.length>0?d:void 0,houseExcluded:h},mains:Object.values(o).filter(e=>void 0!==e&&e!==_o),sources:d,pairs:Object.fromEntries([...a].map(([e,t])=>[e,[t.positive,t.negative]])),long:t.view.energyPeriods.filter(Vs),consumers:u,...yo(n,t),inverted:r,balance:(f={tz:c,roles:o,inverted:[...r].filter(e=>m.has(e)),signed:[...a.keys()],sources:d,excluded:h,batteryTask:t.flow.batteryTask,minW:t.flow.minW},JSON.stringify(["balance",js,f.tz,Object.entries(f.roles).sort(),[...f.inverted].sort(),[...f.signed].sort(),[...f.sources].sort(),[...f.excluded].sort(),f.batteryTask,f.minW])),ask:(t,i,n,o)=>So(e,t,i,o??l,s,n),persist:!i};var f}function No(e,t){return new Intl.NumberFormat(t.locale?.language??t.language,{style:"percent",maximumFractionDigits:0}).format(Math.max(e,.01))}function To(e,t,i=!1,s=Date.now()){const n=t.locale?.language??t.language,o=Eo(t),r=e=>new Intl.DateTimeFormat("en",{timeZone:o,year:"numeric"}).format(e);return new Intl.DateTimeFormat(n,{timeZone:o,day:"numeric",month:"numeric",...r(e)===r(s)?{}:{year:"numeric"},...i?{hour:"2-digit",minute:"2-digit"}:{}}).format(e)}function Wo(e,t,i){const s=e.lateBy;if(!s)return;return Fe(("import"===s||"export"===s)&&"split"===t.sources.grid.kind||("discharge"===s||"charge"===s)&&"split"===t.sources.battery.kind?`detail.${s}`:{solar:"node.solar",import:"node.grid",export:"node.grid",discharge:"node.battery",charge:"node.battery",house:"node.house"}[s],i)}function Io(e,t,i,s){const n=To(e.from,s,Lo(t)),o=Wo(e,i,s);return o?Fe("energy.late_by",s,{sensor:o,date:n}):Fe("energy.late",s,{date:n})}function Lo(e){return"today"===e||"24h"===e||"yesterday"===e}function Ro(e,t,i,s="kW"){if(!e)return"W"===s?"Watt":"kW";const n=Fe(`energy.${e}`,i);return t?.lateStart&&t.period===e?Fe("energy.from",i,{period:n,date:To(t.from,i,Lo(e))}):n}const Fo={unit:"kW",decimals:2,digits:3},Oo=new Set(["cs","de","fi","fr","sk","sv"]);function Do(e){return(e??"").split("-")[0].toLowerCase()}function qo(e,t){const i=e=>Math.max(t-1-Math.floor(Math.log10(e)),0),s=Math.abs(e);if(!(s>0))return Math.max(t-1,0);const n=i(s),o=Number(s.toFixed(n));return o>0?Math.min(n,i(o)):n}function Bo(e=Fo){return"kW"===e.unit?1e3/10**Math.max(0,Math.min(3,e.decimals)):1}function Vo(e,t,i=Fo){const s=Ko(Math.abs(e),t,i);return e<0&&s!==Ko(0,t,i)?`−${s}`:s}function jo(e){let t;return(i,s)=>{const n=e(i);return 0===s&&(t=void 0),n===t?"":(t=n,n)}}function Ko(e,t,i=Fo){if(void 0!==i.energyHours)return Ho(e*i.energyHours,t);const s="auto"===i.unit?function(e){return Math.round(Math.abs(e))<1e3?"W":"kW"}(e):i.unit,n="W"===s?0:"auto"===i.unit?qo(e/1e3,i.digits):i.decimals,o="W"===s?e:e/1e3;return`${new Intl.NumberFormat(Uo(t),{minimumFractionDigits:n,maximumFractionDigits:n,..."none"===t?.locale?.number_format?{useGrouping:!1}:{}}).format(Zo(o,n)?0:o)} ${s}`}function Ho(e,t){const i=new Intl.NumberFormat(Uo(t),{minimumFractionDigits:1,maximumFractionDigits:1,..."none"===t?.locale?.number_format?{useGrouping:!1}:{}}),s=e/1e3;return s>0&&s<.05?`< ${i.format(.1)} kWh`:`${i.format(Zo(s,1)?0:s)} kWh`}function Zo(e,t){return 0===Number(e.toFixed(t))}function Uo(e){switch(e?.locale?.number_format){case"comma_decimal":return["en-US","en"];case"decimal_comma":return["de","es","it"];case"space_comma":return["fr","sv","cs"];case"quote_decimal":return["de-CH"];case"none":return"en-US";case"system":return;default:return e?.locale?.language}}function Qo(e,t){if(!e)return"—";const i=Number(e.state);if(""===e.state.trim()||!Number.isFinite(i))return"—";if(t?.formatEntityState)return t.formatEntityState(e);const s=t?.entities?.[e.entity_id]?.display_precision,n="number"==typeof s?s:e.state.split(".")[1]?.length??0,o=new Intl.NumberFormat(Uo(t),{minimumFractionDigits:n,maximumFractionDigits:n,..."none"===t?.locale?.number_format?{useGrouping:!1}:{}}).format(i),r=Do(t?.locale?.language??t?.language);return`${o}${Oo.has(r)?" ":""}%`}function Go(e,t,i=Date.now()){const s=new Date(e),n=s.toLocaleTimeString(Uo(t),{hour:"2-digit",minute:"2-digit"});if(s.toDateString()===new Date(i).toDateString())return n;return`${s.toLocaleDateString(Uo(t),{day:"numeric",month:"numeric"})} ${n}`}const Yo=new Set(["monetary","duration","timestamp","date"]);function Jo(e,t){return"°"===e?"":"%"===e?Oo.has(Do(t?.locale?.language??t?.language))?" ":"":" "}function Xo(e,t){const i=e?.states?.[t]?.attributes??{};return Boolean(i.unit_of_measurement)||Boolean(i.state_class)}function er(e,t,i){if(!e||"unavailable"===e.state||"unknown"===e.state)return Fe("state.unavailable",t);const s=e.attributes.unit_of_measurement,n=Number(e.state),o=(Boolean(s)||Boolean(e.attributes.state_class))&&""!==e.state.trim()&&Number.isFinite(n),r=Yo.has(String(e.attributes.device_class??""));if("ha"===i||!o||r)return t?.formatEntityState?t.formatEntityState(e):s?`${e.state}${Jo(s,t)}${s}`:e.state;const a="number"==typeof i?0:Number(i.slice(3)),l="number"==typeof i?i:qo(n,a),c=l>20?qo(0,a):l,d=new Intl.NumberFormat(Uo(t),{minimumFractionDigits:c,maximumFractionDigits:c,..."none"===t?.locale?.number_format?{useGrouping:!1}:{}}).format(Zo(n,c)?0:n);return s?`${d}${Jo(s,t)}${s}`:d}const tr=Object.freeze({mW:.001,W:1,kW:1e3,MW:1e6,GW:1e9,TW:1e12}),ir={solar:{kind:"absent"},grid:{kind:"absent"},battery:{kind:"absent"},house:{kind:"absent"}},sr=new Set;function nr(e,t){sr.has(e)||(sr.add(e),console.warn(`[enerlens-card] ${t}`))}function or(e){if("string"!=typeof e||""===e.trim())return null;const t=Number(e);return Number.isFinite(t)?t:null}function rr(e,t){const i=e?.states?.[t];if(!i)return null;const s=or(i.state);if(null===s)return null;const n=i.attributes?.unit_of_measurement;if("string"==typeof n&&""!==n){const e=tr[n];return"number"==typeof e?s*e:(nr(`${t}|unit`,`${t}: unknown power unit "${n}", value ignored`),null)}return"power"===i.attributes?.device_class?(nr(`${t}|assume-w`,`${t}: no unit_of_measurement, assuming W`),s):(nr(`${t}|no-unit`,`${t}: neither unit_of_measurement nor device_class "power", value ignored`),null)}function ar(e){const t=Math.max(0,e),i=Math.max(0,-e);return{positive:t,negative:i,net:t-i}}function lr(e,t){if("single"===e.kind){const i=t(e.entity);return null===i?null:ar(e.invert?-i:i)}if("split"===e.kind){const i=t(e.positive),s=t(e.negative);if(null===i||null===s)return null;const n=Math.max(0,i),o=Math.max(0,s);return{positive:n,negative:o,net:n-o}}return null}function cr(e){return"single"===e.kind?{positive:e.entity,negative:e.entity}:"split"===e.kind?{positive:e.positive,negative:e.negative}:{}}function dr(e,t,i){return null===e?{available:!1,entity:t,derived:i}:{available:!0,w:e,entity:t,derived:i}}function hr(e,t,i){return null===e?{available:!1,entityPositive:t.positive,entityNegative:t.negative,derived:i}:{available:!0,positive:e.positive,negative:e.negative,net:e.net,entityPositive:t.positive,entityNegative:t.negative,derived:i}}function ur(e,t){if(!t)return{available:!1,derived:!1};const i=e?.states?.[t];return dr(i?or(i.state):null,t,!1)}function mr(e,t,i,s,n){return pr(e,t,t=>rr(e,t),i,s,n)}function fr(e,t){const i={};for(const[s,n]of Object.entries(e.slots))i[s]={...n,...t(n.entity)};return{slots:i,idleValue:e.idleValue,inEnergy:e.inEnergy,values:e.values}}function pr(e,t,i,s,n,o){const r=e=>{try{const t=i(e);return"number"==typeof t&&Number.isFinite(t)?t:null}catch{return null}},a=t?.sources??ir,{solar:l,grid:c,battery:d,house:h}=a,u="derived"===h.kind||"absent"===h.kind,m="absent"===d.kind,f=t?.flow?.minW??0,p=(t?.solarSources??[]).map(t=>{const i=r(t.entity),s=n?.get(t.entity);return{key:t.key,entity:t.entity,name:t.name??e?.states?.[t.entity]?.attributes?.friendly_name??t.entity,color:t.color,icon:t.icon,kwp:t.kwp,excluded:t.excluded,reading:dr(null===i?null:t.invert?-i:i,t.entity,!1),quiet:null===i&&void 0!==n&&(void 0===s||s<f)||void 0}}),g="sum"===l.kind?function(e,t,i){const s=t?.flow?.minW??0;let n=0,o=!1;const r=[];for(const t of e){if(t.reading.available){n+=t.reading.w,o=!0;continue}const e=i?.get(t.entity);void 0!==e&&(e>=s?r.push(t.name):o=!0)}return o?{value:ar(n),missing:r.length>0?r:void 0}:{value:null}}(p,t,n):void 0,_=g?.missing,w=g?g.value:lr(l,r),y=lr(c,r),b=m?null:lr(d,r),v=u?null:lr(h,r),x=u?[]:p.filter(e=>e.excluded),k=x.length>0,$=v&&k?ar(v.net+x.reduce((e,t)=>e+(t.reading.available?t.reading.w:0),0)):v,S=w?.net??null,M=y?.net??null,A=$?.net??null,E=m?0:b?.net??null,z=(e,t,i,s)=>null===e||null===t||null===i?null:s(e,t,i),C=u?z(S,M,E,(e,t,i)=>Math.max(0,e+t+i)):null,P="derived"===l.kind?z(A,M,E,(e,t,i)=>Math.max(0,e-t-i)):null,N="derived"===c.kind?z(A,S,E,(e,t,i)=>e-t-i):null,T="derived"===d.kind?z(A,S,M,(e,t,i)=>e-t-i):null,W=e=>_?{...e,missing:_}:e,I="derived"===l.kind?dr(P,void 0,!0):W(dr(w?.net??null,cr(l).positive,!1)),L=u?W(dr(C,void 0,!0)):dr($?.net??null,cr(h).positive,!1),R=k?{...L,corrected:!0}:L,F="derived"===c.kind?W(hr(null===N?null:ar(N),{},!0)):hr(y,cr(c),!1);let O=null;"derived"===d.kind?O=W(hr(null===T?null:ar(T),{},!0)):m||(O=hr(b,cr(d),!1));const D=(t?.consumers??[]).map(t=>{const i=e?.states?.[t.entity],n=i?.attributes?.friendly_name;return{key:t.key,entity:t.entity,name:t.name??n??t.entity,color:t.color,minW:t.minW,icon:t.icon,reading:dr(r(t.entity),t.entity,!1),indicators:t.indicators&&s?fr(t.indicators,s):void 0,held:o?.(t)??"always"===t.hold?.kind,position:t.position,highlight:t.highlight,frame:t.frame}}),q=t?.rest?.indicators,B="single"===l.kind?{key:l.entity,entity:l.entity,name:e?.states?.[l.entity]?.attributes?.friendly_name??l.entity,color:Dt[0],excluded:!1,reading:I}:void 0;return{solar:I,solarSources:p,...B?{solarRow:B}:{},grid:F,battery:O,soc:ur(e,a.batterySoc),house:R,consumers:D,rest:q&&s?{indicators:fr(q,s)}:void 0}}const gr=400,_r=200,wr=200,yr=56,br={solar:{x:_r,y:58},grid:{x:58,y:wr},house:{x:342,y:wr},battery:{x:_r,y:342}},vr="M114,200 C168,200 200,232 200,286";function xr(e){const t=e.match(/[LQC]/i)?.[0].toUpperCase()??"L",i=e.match(/-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi)??[],s=[];for(let e=0;e+1<i.length;e+=2)s.push(`${i[e]},${i[e+1]}`);const[n,...o]=s.reverse();return`M${n} ${t}${o.join(" ")}`}const kr={solar_house:"M200,114 C200,168 232,200 286,200",solar_grid:"M200,114 C200,168 168,200 114,200",solar_battery:"M200,114 L200,286",grid_house:"M114,200 L286,200",grid_battery:vr,battery_grid:xr(vr),battery_house:"M200,286 C200,232 232,200 286,200"},$r=["solar_house","solar_grid","solar_battery","grid_house","grid_battery","battery_house"];function Sr(e,t,i){const s=e=>Number(e.toFixed(3)),n=`A${s(i)},${s(i)} 0 1 0`;return`M${s(e-i)},${s(t)}${n} ${s(e+i)},${s(t)}${n} ${s(e-i)},${s(t)}Z`}const Mr=e=>e.toFixed(2);function Ar(e,t){const i=Math.hypot(t.x-e.x,t.y-e.y)||1;return{x:e.x+(t.x-e.x)/i*yr,y:e.y+(t.y-e.y)/i*yr}}function Er(e,t){const i=Math.SQRT1_2,s=e.x-_r,n=e.y-wr;return{x:_r+s*i-t*n*i,y:wr+t*s*i+n*i}}function zr(e,t){return e.replace(/(-?[\d.]+),(-?[\d.]+)/g,(e,i,s)=>{const n=Er({x:Number(i),y:Number(s)},t);return`${Mr(n.x)},${Mr(n.y)}`})}const Cr=new Map;function Pr(e,t,i){const s=`${e}|${t}|${i}`,n=Cr.get(s);if(n)return n;let o={...br},r=400;const a="triangle"===e||"triangle_battery"===e,l="triangle_battery"===e&&i,c=l?"battery":"house";if("square_right"===e||"square_left"===e){const t="square_right"===e?1:-1;o={solar:Er(br.solar,t),grid:Er(br.grid,t),house:Er(br.house,t),battery:Er(br.battery,t)}}else a&&(r=i?560:350,o={solar:{x:305,y:70},house:{x:305,y:l?490:280},battery:{x:305,y:l?280:490},grid:{x:95,y:280}});const d=(e,t)=>function(e,t){const i=Ar(e,t),s=Ar(t,e);return`M${Mr(i.x)},${Mr(i.y)} L${Mr(s.x)},${Mr(s.y)}`}(o[e],o[t]);let h;if("cross"===e&&"curved"===t)h={...kr};else if("square_right"!==e&&"square_left"!==e||"curved"!==t){const e=a&&"curved"===t,i=e&&!l?Tr(o,"grid","battery",c):d("grid","battery");h={solar_house:l?Nr(o,"house"):d("solar","house"),solar_grid:e?Tr(o,"solar","grid",c):d("solar","grid"),solar_battery:a&&!l?Nr(o,"battery"):d("solar","battery"),grid_house:e&&l?Tr(o,"grid","house",c):d("grid","house"),grid_battery:i,battery_grid:xr(i),battery_house:d("battery","house")}}else{const t="square_right"===e?1:-1;h=Object.fromEntries(Object.entries(kr).map(([e,i])=>[e,zr(i,t)]))}const u=r/2,m=Object.fromEntries(Object.keys(o).map(e=>[e,a?"solar"===e:o[e].y<u-1])),f={layout:e,viewW:gr,viewH:r,nodePos:o,paths:h,labelAbove:m,ground:a?c:null};return Cr.set(s,f),f}function Nr(e,t){const i=(e,t,i)=>({x:e.x+-.6*i,y:e.y+.8*t*i}),s=i(e.solar,1,yr),n=i(e.solar,1,216),o=i(e[t],-1,216),r=i(e[t],-1,yr);return`M${Mr(s.x)},${Mr(s.y)} C${Mr(n.x)},${Mr(n.y)} ${Mr(o.x)},${Mr(o.y)} ${Mr(r.x)},${Mr(r.y)}`}function Tr(e,t,i,s){const n=e[t],o=e[i],r=e[s],a=(n.x+o.x)/2,l=(n.y+o.y)/2,c=Math.hypot(a-r.x,l-r.y)||1,d={x:a+(a-r.x)/c*90,y:l+(l-r.y)/c*90},h=Ar(n,d),u=Ar(o,d);return`M${Mr(h.x)},${Mr(h.y)} Q${Mr(d.x)},${Mr(d.y)} ${Mr(u.x)},${Mr(u.y)}`}function Wr(e,t){return`M${-e.viewW},${-e.viewH}H${2*e.viewW}V${2*e.viewH}H${-e.viewW}Z`+Object.values(e.nodePos).map(({x:e,y:i})=>Sr(e,i,t)).join("")}const Ir=2,Lr=e=>(...t)=>({_$litDirective$:e,values:t});let Rr=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,i){this._$Ct=e,this._$AM=t,this._$Ci=i}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};const{I:Fr}=re,Or=e=>e,Dr=()=>document.createComment(""),qr=(e,t,i)=>{const s=e._$AA.parentNode,n=void 0===t?e._$AB:t._$AA;if(void 0===i){const t=s.insertBefore(Dr(),n),o=s.insertBefore(Dr(),n);i=new Fr(t,o,e,e.options)}else{const t=i._$AB.nextSibling,o=i._$AM,r=o!==e;if(r){let t;i._$AQ?.(e),i._$AM=e,void 0!==i._$AP&&(t=e._$AU)!==o._$AU&&i._$AP(t)}if(t!==n||r){let e=i._$AA;for(;e!==t;){const t=Or(e).nextSibling;Or(s).insertBefore(e,n),e=t}}}return i},Br=(e,t,i=e)=>(e._$AI(t,i),e),Vr={},jr=(e,t=Vr)=>e._$AH=t,Kr=e=>{e._$AR(),e._$AA.remove()},Hr=(e,t,i)=>{const s=new Map;for(let n=t;n<=i;n++)s.set(e[n],n);return s},Zr=Lr(class extends Rr{constructor(e){if(super(e),e.type!==Ir)throw Error("repeat() can only be used in text expressions")}dt(e,t,i){let s;void 0===i?i=t:void 0!==t&&(s=t);const n=[],o=[];let r=0;for(const t of e)n[r]=s?s(t,r):r,o[r]=i(t,r),r++;return{values:o,keys:n}}render(e,t,i){return this.dt(e,t,i).values}update(e,[t,i,s]){const n=(e=>e._$AH)(e),{values:o,keys:r}=this.dt(t,i,s);if(!Array.isArray(n))return this.ut=r,o;const a=this.ut??=[],l=[];let c,d,h=0,u=n.length-1,m=0,f=o.length-1;for(;h<=u&&m<=f;)if(null===n[h])h++;else if(null===n[u])u--;else if(a[h]===r[m])l[m]=Br(n[h],o[m]),h++,m++;else if(a[u]===r[f])l[f]=Br(n[u],o[f]),u--,f--;else if(a[h]===r[f])l[f]=Br(n[h],o[f]),qr(e,l[f+1],n[h]),h++,f--;else if(a[u]===r[m])l[m]=Br(n[u],o[m]),qr(e,n[h],n[u]),u--,m++;else if(void 0===c&&(c=Hr(r,m,f),d=Hr(a,h,u)),c.has(a[h]))if(c.has(a[u])){const t=d.get(r[m]),i=void 0!==t?n[t]:null;if(null===i){const t=qr(e,n[h]);Br(t,o[m]),l[m]=t}else l[m]=Br(i,o[m]),qr(e,n[h],i),n[t]=null;m++}else Kr(n[u]),u--;else Kr(n[h]),h++;for(;m<=f;){const t=qr(e,l[f+1]);Br(t,o[m]),l[m++]=t}for(;h<=u;){const e=n[h++];null!==e&&Kr(e)}return this.ut=r,jr(e,l),K}});function Ur(e,t,i,s="overtake",n=!1,o="share"){const r=e.filter(e=>e.share>0);if(!t||0===r.length)return H;const{r:a,strokeWidth:l}=function(e){const t=100/Math.max(1,e- -11)*11;return{r:50-t/2,strokeWidth:t}}(i),c=2*Math.PI*a,d="peak"===o,h=d?0:.0085*c,u=.014*c,m=r.length>1?r.length*h:0,f=c-m,p=r.map(e=>e.share*f);let g=0;for(const[e,t]of p.entries())t>0&&t<u&&(g+=u-t,p[e]=u);if(g>0){const e=p.indexOf(Math.max(...p));p[e]=Math.max(u,p[e]-g)}const _=d?p.reduce((e,t,i)=>r[i].isRest?e:e+t,0):0;let w=d?-_/2:0;const y=r.map((e,t)=>{const i={segment:e,index:t,length:p[t],offset:w};return w+=i.length+(r.length>1?h:0),i}),b="fade"===s;return b||y.sort((e,t)=>e.segment.key<t.segment.key?-1:e.segment.key>t.segment.key?1:0),V`<svg class="ring ${b&&n?"fade":""}" viewBox="0 0 100 100" aria-hidden="true">
    <g transform="rotate(-90 50 50)">${Zr(y,e=>b?d&&e.segment.isRest?`fade-${e.segment.key}`:`slot-${e.index}`:e.segment.key,e=>j`<circle
        class="ring-seg"
        data-key=${e.segment.key}
        data-index=${e.index}
        r=${a.toFixed(2)}
        cx="50"
        cy="50"
        stroke-width=${l.toFixed(2)}
        stroke=${e.segment.color}
        data-length=${e.length.toFixed(2)}
        data-offset=${e.offset.toFixed(2)}
        data-circ=${c.toFixed(2)}
        data-gap=${(r.length>1?h:0).toFixed(2)}
      ></circle>`)}</g>
  </svg>`}const Qr=15.8,Gr={now:()=>performance.now(),frame:e=>requestAnimationFrame(()=>e()),cancel:e=>cancelAnimationFrame(e)};class Yr{constructor(e=("function"==typeof requestAnimationFrame?Gr:void 0)){this.clock=e,this.drawn=new WeakMap,this.shownAt=new WeakMap,this.shown=[],this.lane=.8,this.last=0}update(e,t,i){const s=[...e.querySelectorAll("svg.ring circle.ring-seg")].map(e=>({el:e,index:Number(e.dataset.index),len:Number(e.dataset.length),off:Number(e.dataset.offset),circ:Number(e.dataset.circ),gap:Number(e.dataset.gap??0)})).sort((e,t)=>e.index-t.index);this.lane=function(e){const t=e/2,i=(t-5.5-2)/(t+5.5);return Math.min(.85,Math.max(.6,i))}(i);const n=s.filter(e=>this.drawn.has(e.el)),o=[...n].sort((e,t)=>(this.shownAt.get(e.el)??0)-(this.shownAt.get(t.el)??0)),r=new Map(o.map((e,t)=>[e.el,t])),a=new Map(n.map((e,t)=>[e.el,t]));for(const e of s)this.shownAt.set(e.el,e.index);this.shown=s.map(e=>e.el);const l=n.some(e=>this.drawn.get(e.el)?.circ!==e.circ);if(!t||!this.clock||0===n.length||l){for(const e of s)this.drawn.set(e.el,{len:Jr(e.len),off:Jr(e.off),circ:e.circ,gap:e.gap});return void this.halt()}for(const[e,t]of s.entries()){const i=this.drawn.get(t.el);if(!i){this.drawn.set(t.el,this.born(s,e));continue}i.len.to=t.len,i.off.to=t.off,i.gap=t.gap;const o=r.get(t.el)??0,l=a.get(t.el)??0,c=n.filter(e=>(r.get(e.el)??0)<o&&(a.get(e.el)??0)>l).map(e=>e.el),d=(i.dive?.passing??[]).filter(e=>a.has(e)&&(a.get(e)??0)>l&&!c.includes(e));if(c.length+d.length>0){const e=i.dive?.scale??{x:1,v:-(1-this.lane)*Qr,to:this.lane};e.to=this.lane,i.dive={passing:[...c,...d],scale:e}}else i.dive&&(i.dive.passing=[])}this.draw();const c=this.shown.some(e=>{const t=this.drawn.get(e);return!(void 0===t||ea(t.len)&&ea(t.off)&&void 0===t.dive)});c&&this.run()}born(e,t){const i=e[t],s=t>0?this.drawn.get(e[t-1].el):void 0;let n,o=!1;for(let i=1;i<e.length&&!n;i++)n=this.drawn.get(e[(t+i)%e.length].el),o=t+i>=e.length;const r=s?s.off.x+s.len.x:0,a=n?(o?i.circ:0)+n.off.x-r:0,l=s?Math.min(i.gap,Math.max(0,a)):0,c=s?s.off.v+s.len.v:0,d=n?n.off.v:c,h=s?.dive?{passing:[...s.dive.passing],scale:{...s.dive.scale}}:void 0;return{len:{x:0,v:d-c,to:i.len},off:{x:r+l,v:c,to:i.off},circ:i.circ,gap:i.gap,dive:h}}stop(){for(const e of this.shown){const t=this.drawn.get(e);t&&Xr(t)}this.halt()}halt(){void 0!==this.pending&&this.clock?.cancel(this.pending),this.pending=void 0;for(const e of this.shown){const t=this.drawn.get(e);t&&(t.dive=void 0)}this.draw()}run(){void 0===this.pending&&this.clock&&(this.last=this.clock.now(),this.pending=this.clock.frame(()=>this.frame()))}frame(){if(this.pending=void 0,!this.clock)return;const e=this.clock.now(),t=Math.min(.25,Math.max(0,(e-this.last)/1e3));this.last=e;let i=!1;for(const e of this.shown){const s=this.drawn.get(e);s&&(ta(s.len,t),ta(s.off,t),ea(s.len)&&ea(s.off)||(i=!0))}if(!i)for(const e of this.shown){const t=this.drawn.get(e);t&&Object.assign(t,{len:Jr(t.len.to),off:Jr(t.off.to)}),t?.dive&&(t.dive.passing=[])}for(const e of this.shown){const s=this.drawn.get(e);s?.dive&&this.dip(e,s,s.dive,t),s?.dive&&(i=!0)}this.draw(),i&&(this.pending=this.clock.frame(()=>this.frame()))}dip(e,t,i,s){const n=t.off.x+t.len.x;i.passing=i.passing.filter(i=>{const s=this.shown.includes(i)?this.drawn.get(i):void 0;return void 0!==s&&i!==e&&n+t.gap/2-.4>s.off.x}),i.scale.to=i.passing.length>0?this.lane:1,ta(i.scale,s,Qr),0===i.passing.length&&ea(i.scale,.001,Qr)&&(t.dive=void 0)}draw(){for(const e of this.shown){const t=this.drawn.get(e);if(!t)continue;const i=Math.max(0,Math.min(t.circ,t.len.x)),s=`${i.toFixed(2)} ${(t.circ-i).toFixed(2)}`,n=(-t.off.x).toFixed(2),o=t.dive?t.dive.scale.x.toFixed(3):"",r=`${s}|${n}|${o}`;r!==t.written&&(t.written=r,e.setAttribute("stroke-dasharray",s),e.setAttribute("stroke-dashoffset",n),o?e.setAttribute("transform",`translate(50 50) scale(${o}) translate(-50 -50)`):e.removeAttribute("transform"))}}}function Jr(e){return{x:e,v:0,to:e}}function Xr(e){e.len=Jr(e.len.to),e.off=Jr(e.off.to),e.dive=void 0}function ea(e,t=.05,i=3.16){return Math.abs(e.x-e.to)<t&&Math.abs(e.v)<t*i}function ta(e,t,i=3.16){const s=e.x-e.to,n=e.v+i*s,o=Math.exp(-i*t);e.x=e.to+(s+n*t)*o,e.v=(e.v-i*n*t)*o}function ia(e,t){return e.available?e.net>=t?"positive":e.net<=-t?"negative":"none":"none"}function sa(e,t){if(!e.derived)return"negative"===ia(e,t)?e.entityNegative??e.entityPositive:e.entityPositive??e.entityNegative}function na(e,t){e.dispatchEvent(new CustomEvent("enerlens-detail",{detail:t,bubbles:!0,composed:!0}))}function oa(e,t){e.dispatchEvent(new CustomEvent("hass-more-info",{detail:{entityId:t},bubbles:!0,composed:!0}))}const ra={solar:"mdi:white-balance-sunny",grid:"mdi:transmission-tower",house:"mdi:home",battery:"mdi:battery"};function aa(e,t){if(t)return t;if(!e.available)return"mdi:battery";const i=10*Math.round(e.w/10);return i<=0?"mdi:battery-outline":i>=100?"mdi:battery":`mdi:battery-${i}`}function la(e,t,i){if(e&&!t.energy)return Fe("node.partial",i,{names:e.join(", ")})}function ca(e){return e&&e.tier>0?`warn${e.tier}`:""}function da(e,t,i,s){return!e||!e.available||Math.abs(e.net)<s.flow.minW?"var(--el-line)":s.colors[e.net>0?t:i]}function ha(e,t,i){return e.available?Ko(e.w,t,i.power):Fe("state.unavailable",t)}const ua={normal:400,medium:500,bold:700};function ma(e,t,i){return`color:${t};font-size:calc(var(${i}) * ${e.size/100});font-weight:${ua[e.weight]}`}function fa(e,t){return void 0!==t.energy&&!t.nodes[e.key].inEnergy}function pa(e,t,i){return t.energy?Fe("list.indicator_now",i,{text:e}):e}function ga(e,t){return void 0!==t.nodes[e.key].inside&&!e.figures&&!fa(e,t)}function _a(e,t,i){const s=e.nodes[t],n=s.label,o=(s.showName?15:0)+(i&&s.showState?15:0)+("derived"===e.sources[t].kind?15:0);return n?o+24+(0===o?8:0):o}function wa(e,t,i,s,n="solar"===e.key){const o=t.nodes[e.key],[r,...a]=e.label.split(" · "),l=o.showState?a.join(" · "):"",c=o.showName||!0===e.outage,d=e.derived?Fe(c?"node.derived_suffix":"node.derived_alone",i):"",h=o.label,u=fa(e,t);let m="";if(h){const n=h.prefix??"",o=er(i.states[h.entity],i,h.decimals),r=t.extraColors[`${e.key}_label`],a=pa(n?`${n} ${o}`:o,t,i);m=V`<button
      class="extra-label extra"
      style=${ma(h,r,"--el-label-size")+(u?";visibility:hidden":"")}
      tabindex=${u?"-1":"0"}
      aria-hidden=${u?"true":"false"}
      title=${a}
      aria-label=${a}
      @click=${s(h.entity)}
    >${n?V`<span class="extra-prefix">${n}</span> `:""}<span class="extra-value"
        >${o}</span
      ></button>`}if(!(c||l||d||h))return"";const f=V`${c?V`<span class="label-name">${r}</span>`:""}${l?V`<span class="label-state">${l}</span>`:""}${d?V`<span class="label-state derived">${d}</span>`:""}`;return V`<div class="label">${n?V`${f}${m}`:V`${m}${f}`}</div>`}function ya(e,t,i,s=!1){const n=[];n.push({key:"solar",icon:t.icons.solar??ra.solar,color:e.solar.available&&e.solar.w>0?t.colors.solar:"var(--el-line)",label:Fe("node.solar",i),derived:e.solar.derived,value:ha(e.solar,i,t),available:e.solar.available,entity:e.solar.derived?void 0:e.solar.entity??(1===t.solarSources.length?t.solarSources[0].entity:void 0),detail:e.solar.derived?void 0:"solar",partial:la(e.solar.missing,t,i)});const o=e.grid,r=ia(o,t.flow.minW),a=s&&void 0!==t.gridStatus;n.push({key:"grid",icon:t.icons.grid??ra.grid,color:a?"var(--el-error)":da(o,"grid_import","grid_export",t),label:Fe(a||"none"===r?"node.grid":"positive"===r?"node.grid_import":"node.grid_export",i),derived:o.derived,value:a?Fe("node.no_grid",i):o.available?Ko(Math.abs(o.net),i,t.power):Fe("state.unavailable",i),available:a||o.available,outage:a,partial:la(o.missing,t,i),entity:a?t.gridStatus?.entity:sa(o,t.flow.minW),detail:a||o.derived?void 0:"grid"}),n.push({key:"house",icon:t.icons.house??ra.house,color:t.colors.house,label:Fe("node.house",i),derived:e.house.derived,value:ha(e.house,i,t),available:e.house.available,entity:e.house.derived?void 0:e.house.entity,partial:la(e.house.missing,t,i),detail:e.house.derived?void 0:"house"});const l=e.battery;if(l){const s=ia(l,t.flow.minW),o=t.sources.batterySoc,r=o?i.states[o]:void 0;n.push({key:"battery",icon:aa(e.soc,t.icons.battery),color:da(l,"battery_discharge","battery_charge",t),label:Fe("positive"===s?"node.battery_discharging":"negative"===s?"node.battery_charging":"node.battery",i),derived:l.derived,value:l.available?Ko(Math.abs(l.net),i,t.power):Fe("state.unavailable",i),available:l.available,socValue:e.soc.available?Qo(r,i):void 0,socPercent:e.soc.available?Math.max(0,Math.min(100,e.soc.w)):void 0,socFillColor:e.soc.available?Ae(e.soc.w,t.colors.socStops,Ee):void 0,entity:sa(l,t.flow.minW),detail:l.derived?void 0:"battery",socEntity:o,partial:la(l.missing,t,i)})}return t.energy&&function(e,t,i,s){const n=i.energy?.roles??{},o=va(i.layout),r=Fe("state.unavailable",s),a=(e,t,o,a,l)=>({arrow:e,color:We(i,t),text:null===o?r:Ko(o,s,i.power),entity:l,mark:n[a]}),l=(e,t,s,n)=>Math.max(e,t)<i.flow.minW?"var(--el-line)":i.colors[e>=t?s:n];for(const r of e){if("solar"===r.key&&(r.mark=n.solar),"house"===r.key&&(r.mark=n.house),"grid"===r.key){const e=t.grid,c=e.available?e.positive:null,d=e.available?e.negative:null;if(r.label=Fe("node.grid",s),r.crossed=r.outage,r.outage=!1,r.icon=i.icons.grid??ra.grid,r.color=l(c??0,d??0,"grid_import","grid_export"),"single"===i.sources.grid.kind){const t=e.available?e.net:null,i=(t??0)<0,s=a(i?o.export:o.import,i?"grid_export":"grid_import",null===t?null:Math.abs(t),i?"export":"import",e.entityPositive??e.entityNegative);s.mark=xa(n.import,n.export),r.detail="grid",r.figures={lower:s},r.entity=s.entity,r.value=s.text;continue}r.detail="grid",r.figures={upper:a(o.import,"grid_import",c,"import",e.entityPositive),lower:a(o.export,"grid_export",d,"export",e.entityNegative)},r.entity=e.entityNegative,r.value=r.figures.lower.text}if("battery"===r.key&&t.battery){const e=t.battery,n=e.available?e.positive:null,c=e.available?e.negative:null;if(r.label=Fe("node.battery",s),r.color=l(n??0,c??0,"battery_discharge","battery_charge"),r.socValue=void 0,r.socPercent=void 0,r.socEntity=void 0,r.icon=i.icons.battery??"mdi:battery","single"===i.sources.battery.kind){r.noFigure=!0,r.value="",r.entity=e.entityPositive??e.entityNegative;continue}r.detail="battery",r.figures={upper:a(o.discharge,"battery_discharge",n,"discharge",e.entityPositive),lower:a(o.charge,"battery_charge",c,"charge",e.entityNegative)},r.entity=e.entityNegative,r.value=r.figures.lower.text}}}(n,e,t,i),n}const ba={"→":{box:"0 0 18 12",d:"M1.5 6 H16 M12 2.2 L16 6 L12 9.8",shape:"wide"},"←":{box:"0 0 18 12",d:"M16.5 6 H2 M6 2.2 L2 6 L6 9.8",shape:"wide"},"↓":{box:"0 0 12 18",d:"M6 1.5 V16 M2.2 12 L6 16 L9.8 12",shape:"tall"},"↑":{box:"0 0 12 18",d:"M6 16.5 V2 M2.2 6 L6 2 L9.8 6",shape:"tall"},"↘":{box:"0 0 16 16",d:"M2 2 L14 14 M14 7.5 V14 H7.5",shape:"square"},"↖":{box:"0 0 16 16",d:"M14 14 L2 2 M2 8.5 V2 H8.5",shape:"square"},"↗":{box:"0 0 16 16",d:"M2 14 L14 2 M7.5 2 H14 V8.5",shape:"square"},"↙":{box:"0 0 16 16",d:"M14 2 L2 14 M2 7.5 V14 H8.5",shape:"square"}};function va(e){switch(e){case"square_right":return{import:"↘",export:"↖",discharge:"↗",charge:"↙"};case"square_left":return{import:"↗",export:"↙",discharge:"↖",charge:"↘"};default:return{import:"→",export:"←",discharge:"↑",charge:"↓"}}}function xa(e,t){return e?t&&t.tier>e.tier?t:e:t}function ka(e){const t=ba[e.arrow]??ba["→"];return V`<div class="value figure ${ca(e.mark)}" title=${e.mark?.note??""}>
    <svg
      class="arrow ${"tall"===t.shape?"vertical":"square"===t.shape?"diagonal":""}"
      data-arrow=${e.arrow}
      viewBox=${t.box}
      aria-hidden="true"
      style="color:${e.color}"
    >
      ${j`<path d=${t.d}></path>`}
    </svg>
    ${e.text}
  </div>`}function $a(e,t,i,s){return t.nodes[e.key].inside?.position!==s||e.figures?"":function(e,t,i){const s=t.nodes[e.key].inside;if(!s)return V``;const n=t.extraColors[`${e.key}_inside`],o=er(i.states[s.entity],i,s.decimals);return V`<div
    class="extra-inside extra"
    style=${ma(s,n,"--el-value-size")}
    title=${t.energy?pa(o,t,i):""}
  >${o}</div>`}(e,t,i)}const Sa=new Set(["solar_battery","grid_battery","battery_house","battery_grid"]);function Ma(e,t,i,s,n=[],o=123,r=!1,a=!1,l=56,c=!1,d){const h=ya(e,t,i,r),u=Pr(t.layout,t.flow.lines,null!==e.battery),m=e.battery?$r:$r.filter(e=>!Sa.has(e)),f=e=>s.get(e)??("grid_battery"===e?s.get("battery_grid"):void 0),p=[..."hide"===t.flow.inactiveLines?m.filter(e=>void 0!==f(e)):m].sort((e,t)=>Number(void 0!==f(e))-Number(void 0!==f(t)));return V`
    <div class="cross ${null===e.battery?"no-battery":""}">
      <div class="plot">
        <svg viewBox="0 0 ${u.viewW} ${u.viewH}" aria-hidden="true">
          ${c?j`<defs>
            <clipPath id="el-holes" clipPathUnits="userSpaceOnUse">
              <path class="holes" clip-rule="evenodd" d=${Wr(u,l)}></path>
            </clipPath>
          </defs>`:H}
          <g clip-path=${c?"url(#el-holes)":H}>
          ${p.map(e=>j`<path
                class="link ${void 0!==f(e)?"active":`inactive-${t.flow.inactiveLines}`}"
                style=${void 0!==f(e)?`stroke:${f(e)}`:""}
                d=${u.paths[e]}
              ></path>`)}
            <g class="dots"></g>
          </g>
        </svg>
        ${h.map(e=>{const s=function(e,t){const i=e.nodePos[t];return{left:100*i.x/e.viewW+"%",top:100*i.y/e.viewH+"%"}}(u,e.key),r=u.labelAbove[e.key],l=(e,t,i)=>s=>{t?na(s.currentTarget,{node:t,entity:e,focus:i}):e&&oa(s.currentTarget,e)},c=("house"===e.key?n:"solar"===e.key?d?.segments??[]:[]).some(e=>e.share>0);return V`
          <div
            class="node ${e.key} ${c?"has-ring":""} ${r?"label-above":""} ${u.ground===e.key?"label-ground":""} ${e.outage?"outage":""} ${t.energy?"in-period":""} ${fa(e,t)?"extras-hidden":""}"
            style="left:${s.left};top:${s.top};border-color:${c?"transparent":e.color}"
          >
            ${"house"===e.key?Ur(n,n.length>0,o,t.ring.animation,a):""}
            ${"solar"===e.key&&d?Ur(d.segments,!0,o,t.ring.animation,a,d.layout):""}
            ${void 0!==e.socPercent?V`<div class="fill-clip">
                    <div
                      class="fill"
                      style="height:${e.socPercent}%;background:${e.socFillColor}"
                    ></div>
                  </div>`:""}
            ${e.socValue?V`<div class="value">${e.socValue}</div>`:""}
            ${e.figures?.upper?ka(e.figures.upper):""}
            ${$a(e,t,i,"above")}
            ${e.outage||e.crossed?V`<div class="icon-cross">
                    <ha-icon
                      .icon=${e.icon}
                      style="color:${e.crossed?"var(--el-error)":e.color}"
                    ></ha-icon>
                    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
                      <path d="M3,3 L21,21"></path>
                      <path d="M21,3 L3,21"></path>
                    </svg>
                  </div>`:V`<ha-icon .icon=${e.icon} style="color:${e.color}"></ha-icon>`}
            ${e.noFigure?"":e.figures?ka(e.figures.lower):V`<div
                    class="value ${e.available?"":"unavailable"} ${ca(e.mark)} ${e.partial?"warn2":""}"
                    title=${e.partial??e.mark?.note??""}
                  >${e.value}</div>`}
            ${$a(e,t,i,"below")}
            ${r?wa(e,t,i,l,r):""}
            ${function(e,t,i,s,n="solar"===e.key){const o=t.nodes[e.key],r=o.label?"-2px":"-22px",a=n?r:"-22px",l=n?"-22px":r,c="above"===o.inside?.position&&ga(e,t)?o.inside:void 0,d=e.figures?.upper?.entity?{entity:e.figures.upper.entity,text:e.figures.upper.text}:e.socEntity?{entity:e.socEntity,text:e.socValue??"",focus:e.detail?"soc":void 0}:c?{entity:c.entity,text:pa(er(i.states[c.entity],i,c.decimals),t,i)}:void 0;if(d){const i="height:max(44px, calc(50% + 2px))";return V`
      <button
        class="hit upper"
        style=${c&&o.label?`top:${a};bottom:auto;${i};z-index:3`:`top:${a}`}
        aria-label=${`${e.label} ${d.text}`}
        title=${c&&t.energy?d.text:""}
        @click=${"focus"in d&&d.focus?s(d.entity,e.detail,d.focus):s(d.entity,e.figures?.upper?e.detail:void 0)}
      ></button>
      <button
        class="hit lower"
        style=${!n&&o.label?`top:auto;bottom:${l};${i}`:`bottom:${l}`}
        aria-label=${e.value?`${e.label} ${e.value}`:e.label}
        @click=${s(e.entity,e.detail)}
        ?disabled=${!e.entity&&!e.detail}
      ></button>
    `}if(!e.entity&&!e.detail)return"";const h=e.socValue?`, ${e.socValue}`:"",u=t.energy&&"below"===o.inside?.position&&ga(e,t)?`, ${pa(er(i.states[o.inside.entity],i,o.inside.decimals),t,i)}`:"";return V`<button
    class="hit"
    style="top:${a};bottom:${l}"
    aria-label=${e.value?`${e.label} ${e.value}${h}${u}`:`${e.label}${h}${u}`}
    title=${u?u.slice(2):""}
    @click=${s(e.entity,e.detail)}
  ></button>`}(e,t,i,l,r)}
            ${r?"":wa(e,t,i,l,r)}
          </div>
          `})}
      </div>
    </div>
  `}function Aa(e,t,i){if("current"===e)return Fe("view.now",i);return Fe("view.average",i,{minutes:"avg_short"===e?t.view.avgShortMinutes:t.view.avgLongMinutes})}function Ea(e,t,i){return"ArrowRight"===e||"ArrowDown"===e?(t+1)%i:"ArrowLeft"===e||"ArrowUp"===e?(t-1+i)%i:"Home"===e?0:"End"===e?i-1:-1}function za(e,t,i,s,n,o=!1,r=""){const a=e=>{o||e===s||n(e)};return V`<div
    class="quick-group ${o?"off":""}"
    role="radiogroup"
    data-quick=${e}
    aria-label=${t}
    aria-disabled=${o?"true":"false"}
    title=${o?r:""}
  >
    ${i.map((e,t)=>V`<button
        class="quick-option ${t===s?"selected":""} ${e.late?"late":""}"
        role="radio"
        aria-checked=${t===s?"true":"false"}
        tabindex=${t===(s<0?0:s)?0:-1}
        aria-label=${e.aria}
        title=${o?r:e.title??""}
        @click=${()=>a(t)}
        @keydown=${e=>((e,t)=>{const s=Ea(e.key,t,i.length);if(s<0)return;if(e.preventDefault(),o)return;const n=e.currentTarget.parentElement;a(s),setTimeout(()=>n?.querySelectorAll('[role="radio"]')[s]?.focus(),0)})(e,t)}
      >
        ${e.label}
      </button>`)}
  </div>`}function Ca(e,t,i,s,n,o,r,a,l,c,d){const h=e.view.modes.length>1,u=void 0!==a&&e.consumers.length>0&&e.list.scope.length>1,m=void 0!==l&&(l.waiting||l.labels.length>1),f=!0===l?.inPeriod,p=f?m?H:V`<div class="mode-note ${l?.late?"late":""}" title=${l?.title??""}>
          ${Fe("energy.fixed",t,{period:l?.active??""})}
        </div>`:h||"current"===s?H:V`<div class="mode-note">${Aa(s,e,t)}</div>`,g=m&&!(e.view.expanded.includes("energy_periods")&&l?.waiting);if(!(i||h||g||c||u||d||p!==H))return H;const _=new Set(e.view.expanded),w=e=>Fe(`editor.${e}`,t),y=Fe(r?"list.filter_on":"list.show_all",t),b=u?_.has("scope")?za("scope",w("group_scope"),[{label:V`<ha-icon .icon=${"mdi:filter-outline"}></ha-icon>`,aria:Fe("editor.scope_filtered",t),title:Fe("editor.scope_filtered",t)},{label:V`<ha-icon .icon=${"mdi:filter-off-outline"}></ha-icon>`,aria:Fe("editor.scope_full",t),title:Fe("editor.scope_full",t)}],r?1:0,()=>a?.()):V`<button
        class="filter-toggle ${r?"on":""}"
        aria-pressed=${r?"true":"false"}
        aria-label=${y}
        title=${y}
        @click=${a}
      >
        <ha-icon .icon=${r?"mdi:filter-off-outline":"mdi:filter-outline"}></ha-icon>
      </button>`:H,v=e.view.modes,x=h?_.has("modes")?za("modes",w("group_smoothing"),v.map(i=>({label:Aa(i,e,t),aria:Aa(i,e,t),title:i===s&&n?Fe("view.since",t,{time:n}):""})),v.indexOf(s),e=>o(v[e]),f,Fe("view.off_in_period",t)):function(e,t,i,s,n,o=!1){const r=e.view.modes,a=r[(r.indexOf(i)+1)%r.length],l=o?Fe("view.off_in_period",t):Fe("view.chip",t,{mode:Aa(i,e,t),next:Aa(a,e,t)});return V`<button
    class="mode-chip view-chip"
    aria-disabled=${o?"true":"false"}
    aria-label=${l}
    title=${o?l:s?Fe("view.since",t,{time:s}):""}
    @click=${()=>{o||n(a)}}
  >
    ${r.map(s=>V`<span class="mode-label ${s===i?"active":""}" aria-hidden="true"
        >${Aa(s,e,t)}</span
      >`)}
  </button>`}(e,t,s,n,o,f):H,k=m&&l?_.has("energy_periods")?l.waiting?H:za("energy_periods",w("group_energy"),l.options.map(e=>({label:e.label,aria:e.label,title:e.title,late:e.late})),l.selected,l.onSelect):function(e){const t=e.labels.includes(e.active)?e.labels:[...e.labels,e.active];return e.waiting?V`<button class="mode-chip energy-chip waiting" aria-hidden="true" tabindex="-1">
      ${t.map(t=>V`<span class="mode-label ${t===e.active?"active":""}">${t}</span>`)}
    </button>`:V`<button
    class="mode-chip energy-chip ${e.late?"late":""}"
    aria-label=${e.ariaLabel}
    title=${e.title}
    @click=${e.onCycle}
  >
    ${t.map(t=>V`<span class="mode-label ${t===e.active?"active":""}" aria-hidden="true"
        >${t}</span
      >`)}
  </button>`}(l):H,$=c?_.has("pv_scales")?za("pv_scales",w("group_pv_scale"),c.labels.map((e,t)=>({label:e,aria:e,title:c.titles[t]})),c.selected,c.onSelect):V`<button
    class="mode-chip energy-chip pv-scale-chip"
    aria-label=${(S=c).ariaLabel}
    title=${S.title}
    @click=${S.onCycle}
  >
    ${S.labels.map(e=>V`<span class="mode-label ${e===S.active?"active":""}" aria-hidden="true"
        >${e}</span
      >`)}
  </button>`:H;var S;return V`
    <div class="header">
      ${i?V`<div class="title">${i}</div>`:V`<span></span>`}
      <div
        class="controls qs-${e.view.quickStyle.replace("_","-")} ${e.view.energyHighlight&&l?.inPeriod?"energy-accent":""}"
      >
        ${x}
        ${p}
        ${k}
        ${$}
        ${b}
        ${function(e,t){if(!t)return H;const i=Fe("view.cache_reset",e);return V`<button
    class="filter-toggle cache-reset"
    aria-label=${i}
    title=${i}
    ?disabled=${t.busy}
    aria-busy=${t.busy?"true":"false"}
    @click=${t.onClick}
  >
    <ha-icon .icon=${"mdi:database-refresh"}></ha-icon>
  </button>`}(t,d)}
      </div>
    </div>
  `}function Pa(e){return e.solarSources.length>0?e.solarSources:e.solarRow?[e.solarRow]:[]}function Na(e){if(e.solarSources.length>0)return e.solarSources;const t=e.sources.solar;return"single"!==t.kind?[]:[{key:t.entity,entity:t.entity,color:Dt[0],invert:!0===t.invert,excluded:!1}]}function Ta(e,t,i,s){return i?(n=t.solar).available?{w:n.w}:{w:0,powerUnknown:!0}:e.reading.available?{w:e.reading.w}:e.quiet&&!s?{w:0}:{w:0,powerUnknown:!0};var n}function Wa(e,t,i){const s=Pa(e),n=1===s.length,o=!0===t.list.solarAlways,r=void 0!==t.energy,a=[];for(const l of s){const s=Ta(l,e,n,r);if(!n){if(s.powerUnknown)continue;if(!l.reading.available&&!o)continue;if(!i&&!o&&s.w<t.minConsumerW)continue}a.push({key:l.key,name:l.name,...s,color:l.color,entity:l.entity,icon:l.icon,threshold:t.minConsumerW,isRest:!1})}return a.sort((e,t)=>t.w-e.w)}function Ia(e,t,i,s){const n=e.solarSources.filter(e=>e.reading.available&&e.reading.w>0&&Ui({w:e.reading.w,threshold:t.minConsumerW},t)),o=e=>{const t=s?.indexOf(e)??-1;return-1===t?Number.POSITIVE_INFINITY:t},r=e=>e.reading.available?e.reading.w:0;n.sort((e,t)=>s&&o(e.key)-o(t.key)||r(t)-r(e));const a=n.reduce((e,t)=>e+r(t),0),l=e.solarSources.reduce((e,t)=>e+1e3*(t.kwp??0),0),c="peak"===i?Math.max(l,a):a,d=n.map(e=>({key:e.key,share:c>0?r(e)/c:0,color:e.color,entity:e.entity,isRest:!1}));if("peak"===i&&d.length>0){const e=1-d.reduce((e,t)=>e+t.share,0);e>1e-9&&d.push({key:"__pv_free__",share:e,color:"var(--el-pv-free)",isRest:!0})}return d}const La="enerlens-card-gone",Ra="ha-chart-base",Fa=5e3,Oa=36e5,Da=2e4,qa={today:0,"24h":24,"48h":48,"7d":168},Ba={today:"energy.today","24h":"energy.24h","48h":"detail.48h","7d":"energy.7d"},Va={animation:{duration:0}},ja="rest";function Ka(e){const t=e.chart,{getOption:i,dispatchAction:s}=t??{};return t&&i&&s?{getOption:()=>i.call(t),dispatchAction:e=>s.call(t,e)}:void 0}function Ha(e){return void 0!==e.start&&void 0!==e.end&&e.start<=0&&e.end>=100}function Za(e){return Ka(e)?.getOption()?.dataZoom?.[0]}function Ua(e,t,i,s=[]){if(e.startsWith("consumer:")){const s=t.consumers.find(t=>`consumer:${t.key}`===e),n=s?i?.states?.[s.entity]?.attributes?.friendly_name:void 0,o=s?.name??n??s?.entity??"";return s?{title:o,layout:"single",series:[{entity:s.entity,name:o,color:s.color,sign:1,role:"house"}],extras:Qa(s.indicators,i)}:{title:o,series:[],layout:"single",extras:[]}}if(e.startsWith("source:")){const s=Na(t).find(t=>`source:${t.key}`===e),n=s?.name??(s?i?.states?.[s.entity]?.attributes?.friendly_name:void 0)??s?.entity??"";return s?{title:n,layout:"single",series:[{entity:s.entity,name:n,color:s.color,sign:1,role:"solar",invert:s.invert,...0===t.solarSources.length?{roles:["solar"]}:{}}]}:{title:n,series:[],layout:"single"}}const n=Fe(`node.${e}`,i),o={title:n,series:[],layout:"mirrored"};if("solar"===e){const e=t.solarSources,s=t.sources.solar;if("single"===s.kind||"sum"===s.kind&&1===e.length){const i="single"===s.kind?void 0:e[0];return{title:n,layout:"single",series:[{entity:"single"===s.kind?s.entity:i?.entity??"",name:n,color:i?.color??t.colors.solar,sign:1,role:"solar",invert:"single"===s.kind?s.invert:i?.invert,roles:["solar"]}]}}return"sum"!==s.kind||e.length<2?o:{title:n,layout:"stacked",series:e.map(e=>({entity:e.entity,name:e.name??i?.states?.[e.entity]?.attributes?.friendly_name??e.entity,color:e.color,sign:1,role:"solar"})),parts:e.map(e=>({entity:e.entity,invert:e.invert,quiet:!0}))}}if("rest"===e){const e=t.sources.house,n=t.list.restLabel||Fe("list.rest",i),o=Qa(t.rest?.indicators,i);if("single"!==e.kind)return{title:n,series:[],layout:"total",extras:o};const r=t.solarSources.filter(e=>e.excluded);return{title:n,layout:"total",extras:o,series:[{entity:e.entity,name:n,color:"var(--secondary-text-color)",sign:1,role:"house"}],parts:[{entity:e.entity,invert:e.invert,quiet:!1},...r.map(e=>({entity:e.entity,invert:e.invert,quiet:!0})),...s.map(e=>({entity:e,invert:!1,quiet:!0,minus:!0}))]}}if("house"===e){const e=t.sources.house,i=t.solarSources.filter(e=>e.excluded);return"single"!==e.kind?o:0===i.length?{title:n,layout:"single",series:[{entity:e.entity,name:n,color:t.colors.house,sign:1,role:"house",invert:e.invert,roles:["house"]}]}:{title:n,layout:"total",series:[{entity:e.entity,name:n,color:t.colors.house,sign:1,role:"house"}],parts:[{entity:e.entity,invert:e.invert,quiet:!1},...i.map(e=>({entity:e.entity,invert:e.invert,quiet:!0}))]}}const r="grid"===e?t.sources.grid:t.sources.battery,a=va(t.layout);if("single"===r.kind){const i="grid"===e,s=i?"grid_import":"battery_discharge",o=i?"grid_export":"battery_charge";return{title:n,layout:"single",series:[{entity:r.entity,name:n,color:t.colors[s],downColor:t.colors[o],sign:1,role:i?"import":"discharge",invert:r.invert,roles:i?["import","export"]:["discharge","charge"],arrows:i?{up:a.import,down:a.export,upColor:We(t,s),downColor:We(t,o)}:void 0,noFigure:!i}],extras:Ya(i?void 0:t.sources.batterySoc)}}if("split"!==r.kind)return o;const[l,c]="grid"===e?["import","export"]:["discharge","charge"],d=(s,n,o)=>{const r="grid"===e?`grid_${s}`:`battery_${s}`;return{entity:n,name:Fe(`detail.${s}`,i),color:t.colors[r],arrow:a[s],arrowColor:We(t,r),sign:o,role:s}};return{title:n,layout:"mirrored",series:[d(l,r.positive,1),d(c,r.negative,-1)],extras:Ya("battery"===e?t.sources.batterySoc:void 0)}}function Qa(e,t){return Object.entries(e?.slots??{}).map(([i,s])=>({entity:s.entity,label:s.label??("ring"===i?void 0:t?.states?.[s.entity]?.attributes?.friendly_name??s.entity),percent:!0===s.percent||0===s.min&&100===s.max&&"%"===Ja(t,s.entity),inEnergy:e?.inEnergy??!0})).concat((e?.values??[]).filter(e=>""!==e.entity&&Xo(t,e.entity)).map(i=>({entity:i.entity,label:i.prefix??t?.states?.[i.entity]?.attributes?.friendly_name??i.entity,percent:"%"===Ja(t,i.entity),inEnergy:e?.inEnergy??!0})))}function Ga(e,t){return(e.extras??[]).filter(e=>!t||!1!==e.inEnergy)}function Ya(e){return e?[{entity:e,percent:!0}]:[]}function Ja(e,t){const i=e?.states?.[t]?.attributes?.unit_of_measurement;return"string"==typeof i?i:void 0}function Xa(e,t){const i=[];for(const[s,n]of e.entries()){i.push(n);const o=e[s+1];if(o&&null!==n[1]){for(let e=Math.floor(n[0]/t)*t+t;e<o[0];e+=t)i.push([e,n[1]]);null===o[1]&&o[0]>n[0]&&i.push([o[0],n[1]])}}return i}async function el(e,t,i,s,n="hour"){if("month"===n){const n=await e.callWS({type:"recorder/statistics_during_period",start_time:new Date(i).toISOString(),end_time:new Date(s).toISOString(),statistic_ids:[t],period:"month",types:["min","max"]}),o=(n?.[t]??[]).filter(e=>null!==e.min&&null!==e.max).map(e=>({start:e.start,min:e.min,max:e.max})),r=o.at(-1);return r&&s>r.start&&o.push({...r,start:s}),{line:[],band:o,last:void 0,step:24*Oa}}const o=(await ge(e,[t],Math.ceil((s-i)/6e4),Da,s))[t]??[],r="day"===n?Oa:rl,a=Xa(function(e,t,i,s){const n=e.map(e=>[Math.max(e.t,t),null===e.v?null:s(e.v)]),o=n.at(-1);return o&&o[0]<i&&n.push([i,o[1]]),n}(o,i,s,e=>e),r),l=o.at(-1)?.t,c=a[0]?.[0]??s;if(c-i<=Oa)return{line:a,band:[],last:l,step:r};const d=await e.callWS({type:"recorder/statistics_during_period",start_time:new Date(i).toISOString(),end_time:new Date(c).toISOString(),statistic_ids:[t],period:n,types:["min","max"]}),h=(d?.[t]??[]).filter(e=>null!==e.min&&null!==e.max&&e.start<c).map(e=>({start:e.start,min:e.min,max:e.max}));return{line:a,band:h,last:l,step:r}}function tl(e,t,i){const s=e?.axisValueLabel??"",n="number"==typeof e?.axisValue?e.axisValue:e?.value[0];return void 0!==n&&n>=t?`${s} · ${Fe("detail.reading",i)}`:s}function il(e,t,i,s){const n=Array.isArray(e)?e:[e];return sl([tl(n[0],t,i),...n.map(e=>`${e.seriesName}: ${"number"==typeof e.value[1]?s(e.value[1]):"—"}`)])}function sl(e){return V`${e.map((e,t)=>0===t?V`${e}`:V`<br />${e}`)}`}function nl(e,t,i){let s=0;for(const[n,o]of e.entries()){const e=t[n].get(i);if(null==e){if(o.quiet)continue;return null}const r=o.invert?-e:e;s+=o.minus?-r:r}return s}function ol(e,t){return Math.abs(e)<.5/10**t?0:e}const rl=3e5,al=9e5;function ll(e,t){const i=Ja(e,t);return i?tr[i]:"power"===e.states?.[t]?.attributes?.device_class?1:void 0}function cl(e){let t=Number.POSITIVE_INFINITY;for(const i of Object.values(e))for(const e of i)e.live&&e.start<t&&(t=e.start);return t}function dl(e,t,i){const s=i?.detail?.early;if(s){if(e.roles){const[t,i]=e.roles,n=s.roles[t],o=i?s.roles[i]:void 0;if(!n&&!o)return;const r=new Map((n?.bars??[]).map(e=>[e.start,{...e}]));for(const e of o?.bars??[]){const t=r.get(e.start);r.set(e.start,{start:e.start,wh:(t?.wh??0)-e.wh,filledShare:Math.max(t?.filledShare??0,e.filledShare)})}const a=[n?.since,o?.since].filter(e=>void 0!==e);return{wh:(n?.wh??0)-(o?.wh??0),filledMs:Math.max(n?.filledMs??0,o?.filledMs??0),countedMs:Math.max(n?.countedMs??0,o?.countedMs??0),...a.length>0?{since:Math.min(...a)}:{},bars:[...r.values()].sort((e,t)=>e.start-t.start)}}return"mirrored"===t?s.roles[e.role]:"stacked"===t||"single"===t?s.sources[e.entity]:void 0}}function hl(e,t){if(!t)return;let i=0,s=!1;for(const n of e){const e=t.meanW(n.entity);if(null===e){if(n.quiet)continue;return null}n.minus||(s=!0);const o=n.invert?-e:e;i+=n.minus?-o:o}return s?i:null}function ul(e,t,i){const s=i?.meanW(e);return null==s?s:t?.find(t=>t.entity===e)?.invert?-s:s}class ml extends ce{constructor(){super(...arguments),this._open=!1,this._period=null,this._power=!1,this._range="24h",this._busy=!1,this._ticket=0,this._shown=[],this._socGone=!1,this._withConsumers=!1,this._log=!1,this._picked=new Set,this._pickedByHand=!1,this._repick=!0,this._loaded=!1,this._extraCharts=[],this._onCardGone=e=>{e.detail===this._params?.card&&this.closeDialog()},this._renew=!1,this._renewed=new Set,this._lines=[],this._zoomFollowing=!1,this._onZoom=e=>{if(this._zoomFollowing)return;const t=e.target,i=Za(t);if(!i)return;const s=Ha(i),n=[this._chart,...this._extraCharts].filter(e=>void 0!==e&&e!==t);this._zoomFollowing=!0;try{for(const e of n){const t=Za(e);s?t&&Ha(t)||Ka(e)?.dispatchAction({type:"dataZoom",start:0,end:100,...Va}):void 0===i.startValue||void 0===i.endValue||void 0!==t?.startValue&&void 0!==t.endValue&&Math.abs(t.startValue-i.startValue)<1e3&&Math.abs(t.endValue-i.endValue)<1e3||Ka(e)?.dispatchAction({type:"dataZoom",startValue:i.startValue,endValue:i.endValue,...Va})}}finally{this._zoomFollowing=!1}},this._grownAt=0,this._loading=!1}get _socFirst(){return"soc"===this._params?.focus&&this._power}async showDialog(e){clearInterval(this._timer),this._params=e,this._open=!0,this._view=void 0,this._chart=void 0,this._extraCharts=[],this._drawn=void 0,this._busy=!1,this._giveWayTo=void 0,this._loaded=!1,this._socGone=!1,this._withConsumers=!1,this._log=!1,this._picked=new Set,this._pickedByHand=!1,this._repick=!0,this._lines=[],this._lifted=void 0,this._houseSeries=void 0,window.addEventListener(La,this._onCardGone);const t=e.card.detailState();var i;this._period=t?.period??null,this._power=null===this._period,this._range=null!==(i=e.card.detailRange())&&Object.prototype.hasOwnProperty.call(qa,i)?i:"24h",this._load(),this._timer=setInterval(()=>{this._load()},3e5),await this.updateComplete}closeDialog(){return this._open=!1,customElements.get("ha-adaptive-dialog")||this._closed(),!0}_closed(){const e=this._params;if(!e)return;const t=e.origin;window.removeEventListener(La,this._onCardGone),clearInterval(this._timer),this._timer=void 0,this._ticket++,this._params=void 0,this._open=!1,this.dispatchEvent(new CustomEvent("dialog-closed",{detail:{dialog:$i},bubbles:!0,composed:!0}));const i=this._giveWayTo;this._giveWayTo=void 0,i?oa(e.card,i):t?.focus()}get _hass(){return this.hass??this._params?.card.hass}async _chartReady(){const e=Ra;if(customElements.get(e))return!0;let t;this._pullChart().catch(e=>console.warn(e));try{return await Promise.race([customElements.whenDefined(e).then(()=>!0),new Promise(e=>{t=setTimeout(()=>e(!1),Fa)})])}finally{clearTimeout(t)}}async _pullChart(){const e=await(window.loadCardHelpers?.()),t=this._params,i=t?.card.detailState(),s=t?.entity??(t&&i?Ua(t.node,i.config).series[0]?.entity:void 0);if(!e||!s)return;const n=e.createCardElement({type:"statistics-graph",entities:[s],days_to_show:1});n.hass=this._hass,n.style.display="none",this.renderRoot.appendChild(n),await customElements.whenDefined("ha-chart-base"),n.remove()}_giveWay(){const e=this._params;e&&(this._giveWayTo=e.entity,this.closeDialog())}async _load(e=!1){const t=this._params,i=this._hass,s=t?.card.detailState();if(!t||!i||!s)return;const n=++this._ticket;this._loading=!0;const o=()=>n===this._ticket;e&&(this._busy=!0);try{const e=!this._power&&this._period,n=this._powerRange(i);this._shown=s.shown??[];const r=Ua(t.node,s.config,i,this._shown),a=[...new Set([...(r.parts??r.series).map(e=>e.entity),...this._canShowConsumers(s.config)?s.config.consumers.map(e=>e.entity):[]])],l=e?t.card.detailEnergy(e):async function(e,t,i,s){if(0===t.length)return{};let n;const o=new Promise((e,t)=>{n=setTimeout(()=>t(new Error("EnerLens: five-minute statistics did not answer")),Da)});try{return await Promise.race([e.callWS({type:"recorder/statistics_during_period",start_time:new Date(i).toISOString(),end_time:new Date(s).toISOString(),statistic_ids:t,period:"5minute",types:["mean","min","max"],units:{power:"W"}}),o])??{}}finally{clearTimeout(n)}}(i,a,n.from,Date.now()),c=e?void 0:ge(i,a,17,Da);c?.catch(()=>{}),l.catch(()=>{});const d=await this._chartReady();if(!o())return;if(!d)return void this._giveWay();let h,u="hour";const m={period:this._period,range:this._range};if(e){const e=await l;if(!o())return;if(!this._loaded&&"single"===r.layout&&null===e.meanW(r.series[0]?.entity??""))return void this._giveWay();this._view=e,this._drawEnergy(e);const t=e.detail;if(t){const e=("hour"===t.step?Oa:"month"===t.step?720*Oa:24*Oa)/2;h={from:t.axisFrom,to:t.axisTo,min:t.axisFrom-e,max:t.axisTo+e},u=t.step}else 0===r.series.length&&(h={from:e.from,to:e.to,min:e.from,max:e.to})}else{const e=await l;if(!o())return;if(!this._loaded&&"single"===r.layout&&!e[r.series[0]?.entity??""]?.length)return void(this._backTo24h()||this._giveWay());const t=Math.min(Date.now(),n.to),s=function(e,t,i){const s=t.flatMap(t=>{const i=e[t]?.at(-1);return i?[i.start+rl]:[]});if(0===s.length)return;const n=Math.max(...s);return n<i&&i-n<=al?n:void 0}(e,a,t);let d=e;if(void 0!==s&&c){try{d=function(e,t,i,s,n){const o=new Map;for(const[s,r]of Object.entries(t)){const t=r.at(-1);if(!t||t.start+rl<n-al)continue;const a=ll(e,s),l=void 0===a?[]:i[s]??[];o.set(s,l.map(e=>({t:e.t,v:null===e.v||void 0===a?null:e.v*a})))}const r=new Map;for(const e of o.values())for(const{t:t}of e){if(t<=s||t>=n)continue;const e=Math.floor((t-s)/1e4);r.set(e,Math.max(r.get(e)??t,t))}const a=[...new Set([s,...r.values(),n])].sort((e,t)=>e-t),l={...t};for(const[e,t]of o){let i=-1;const s=a.map(e=>{for(;i+1<t.length&&t[i+1].t<=e;)i++;return{start:e,mean:i<0?null:t[i].v,min:null,max:null,live:!0,held:e===n}});l[e]=[...l[e],...s]}return l}(i,e,await c,s,t)}catch(e){console.warn(e)}if(!o())return}m.power={range:n,rows:d},this._drawPower(n,d),h={...n,min:n.from,max:n.to}}const f=Ga(r,Boolean(e));if(h&&f.length>0){const e=Math.min(h.to,Date.now()),t=await Promise.allSettled(f.map(t=>el(i,t.entity,h.from,e,u)));if(!o())return;m.extras=t.map(e=>"fulfilled"===e.status?{data:e.value,min:h.min,max:h.max}:void 0),t.forEach((e,t)=>{"fulfilled"===e.status?this._drawSoc(t,e.value,h.min,h.max):(console.warn(e.reason),0===t&&(this._socGone=!0,this.requestUpdate()))})}!e&&this._loaded&&this._drawn?.range!==m.range&&t.card.keepDetailRange(m.range),this._drawn=m,this._loaded=!0,this._grownAt=Date.now(),this._renew=!1,this._renewed.clear()}catch(e){console.warn(e),o()&&!this._loaded?this._backTo24h()||this._giveWay():o()&&this._drawn&&(this._period=this._drawn.period,this._range=this._drawn.range,this._renew=!1,this._renewed.clear())}finally{o()&&(this._busy=!1,this._loading=!1)}}_pick(e){e!==this._period&&(this._period=e,this._renew=!0,this._renewed.clear(),this._load(!0))}_backTo24h(){return!(!this._power||"24h"===this._range)&&(this._range="24h",this._load(),!0)}_pickRange(e){e!==this._range&&(this._range=e,this._repick=!0,this._renew=!0,this._renewed.clear(),this._load(!0))}_powerRange(e){const t=Date.now();if("today"!==this._range)return{from:t-qa[this._range]*Oa,to:t};const i=Eo(e),s=ms("today",t,i,Ao(e));return{from:s,to:ps("today",s,t,i)}}_drawPower(e,t){const i=this._params,s=this._hass,n=i?.card.detailState();if(!i||!s||!n)return;const o=Ua(i.node,n.config,s,this._shown);if(this._houseWithConsumers(n.config))return void this._drawHouse(o,e,t);if("total"===o.layout&&o.parts)return void this._drawTotal(o,o.parts,e,t);if("stacked"===o.layout&&o.parts)return void this._drawStacked(o,o.parts,e,t);const r=o.series,a=n.config.power,l=cl(t),c="mirrored"===o.layout,d=e=>c?Ko(Math.abs(e),s,a):Vo(e,s,a),h=r.flatMap(e=>{const i=(t[e.entity]??[]).map(t=>e.invert?{...t,mean:null===t.mean?null:-t.mean,min:null===t.max?null:-t.max,max:null===t.min?null:-t.min}:t),s=this._paint(e.color),n=t=>0===t?0:e.sign*t,o=t=>null===t.min||null===t.max?null:e.sign>0?t.min:n(t.max),r={stack:`band-${e.role}`,stackStrategy:"all",showSymbol:!1};return[{...r,id:`${e.entity}|${e.role}|low`,name:`${e.role}-low`,type:"line",lineStyle:{opacity:0},data:i.map(e=>[e.start,o(e)])},{...r,id:`${e.entity}|${e.role}|span`,name:`${e.role}-span`,type:"line",lineStyle:{opacity:0},areaStyle:{color:s,opacity:.2},data:i.map(e=>[e.start,null===e.min||null===e.max?null:e.max-e.min])},{id:e.entity,name:e.name,type:"line",showSymbol:!1,lineStyle:{width:1.5},itemStyle:{color:s},data:i.map(e=>[e.start,null===e.mean?null:n(e.mean)])}]}),u=this._chartFor("_chart","power");u.options={xAxis:{type:"time",min:e.from,max:e.to},yAxis:{type:"value",minInterval:Bo(a),axisLabel:{formatter:d}},legend:{show:!1},grid:{left:64,right:16,top:16,bottom:28,containLabel:!1},tooltip:{trigger:"axis",confine:!0,formatter:e=>{const t=Array.isArray(e)?e:[e],i=e=>t.find(t=>t.seriesName===e)?.value[1],n=r.map(e=>{const t=i(e.name),s=i(`${e.role}-low`),n=i(`${e.role}-span`);if(null==t)return`${e.name}: —`;if(null==s||null==n)return`${e.name}: ${d(t)}`;const[o,r]=c?[Math.abs(s),Math.abs(s+n)].sort((e,t)=>e-t):[s,s+n];return`${e.name}: ${d(t)} (${d(o)} – ${d(r)})`});return sl([tl(t[0],l,s),...n])}}},u.data=h,this.requestUpdate()}_canShowConsumers(e){return"house"===this._params?.node&&this._power&&"single"===e.sources.house.kind}_houseWithConsumers(e){return this._withConsumers&&this._canShowConsumers(e)}_drawHouse(e,t,i){const s=this._hass,n=this._params?.card.detailState(),o=e.series[0],r=n?.config.sources.house;if(!s||!n||!o||"single"!==r?.kind)return;const a=n.config,l=e.parts??[{entity:r.entity,invert:r.invert,quiet:!1}],c=e=>new Map((i[e]??[]).map(e=>[e.start,e.mean])),d=[...new Set([...l.map(e=>e.entity),...a.consumers.map(e=>e.entity)].flatMap(e=>(i[e]??[]).map(e=>e.start)))].sort((e,t)=>e-t),h=l.map(e=>c(e.entity)),u=cl(i),m=[...l,...this._shown.map(e=>({entity:e,invert:!1,quiet:!0,minus:!0}))],f=m.map(e=>c(e.entity)),p=[...a.consumers.map(e=>{const t=c(e.entity);return{id:e.key,name:e.name??s.states?.[e.entity]?.attributes?.friendly_name??e.entity,color:e.color,values:d.map(e=>t.get(e)??null)}}),{id:ja,name:a.list.restLabel||Fe("list.rest",s),color:"var(--secondary-text-color)",values:d.map(e=>nl(m,f,e))}];this._repick&&!this._pickedByHand&&(this._repick=!1,this._picked=new Set([...a.consumers.filter((e,t)=>{const i=Math.max(...p[t].values.map((e,t)=>null===e||d[t]>=u?Number.NEGATIVE_INFINITY:e));return i>=(e.minW??a.minConsumerW)}).map(e=>e.key),ja])),this._lines=p;const g=d.map(e=>nl(l,h,e)),_=e=>Vo(e,s,a.power),w=this._log,y=e=>null!==e&&w&&e<1?1:e,b=new Map(p.map(e=>[e.id,this._paint(e.color)])),v=this._paint(o.color),x=new Map(p.map(e=>[e.id,d.map((t,i)=>[t,y(e.values[i])])])),k=d.map((e,t)=>[e,y(g[t])]),$=()=>p.filter(e=>this._picked.has(e.id)),S=(e,t,i,s,n)=>{const o=void 0!==this._lifted&&this._picked.has(this._lifted)?this._lifted:void 0;return{id:e,name:t,type:"line",showSymbol:!1,lineStyle:{width:o===e?n+1:n,opacity:void 0!==o&&o!==e?.15:1},itemStyle:{color:i},emphasis:{disabled:!0},data:s}};this._houseSeries=()=>[...$().map(e=>S(e.id,e.name,b.get(e.id)??e.color,x.get(e.id)??[],1.2)),{...S(o.entity,o.name,v,k,2),z:10}];const M=this._chartFor("_chart","power");M.options={xAxis:{type:"time",min:t.from,max:t.to},yAxis:w?{type:"log",logBase:10,min:1,axisLabel:{formatter:jo(e=>_(e<=1?0:e))}}:{type:"value",min:e=>{const t=Math.min(0,e.min),i=function(e,t=Fo){const i=Math.abs(e)/1e3;return"auto"!==t.unit||Math.round(Math.abs(e))<1e3?Bo(t):Math.max(1,1e3*10**(Math.floor(Math.log10(i))-(t.digits-1)))}(t,a.power);return Math.floor(t/i)*i},minInterval:Bo(a.power),axisLabel:{formatter:_}},legend:{show:!1},grid:{left:64,right:16,top:16,bottom:28,containLabel:!1},tooltip:{trigger:"axis",confine:!0,formatter:t=>{const i=Array.isArray(t)?t:[t],n=d.indexOf(i[0]?.value[0]??Number.NaN),o=n<0?null:g[n],r=$().map(e=>({name:e.name,v:n<0?null:e.values[n]})).filter(e=>null!==e.v).sort((e,t)=>t.v-e.v).map(e=>`${e.name}: ${_(e.v)}`);return sl([tl(i[0],u,s),V`<b>${e.series[0]?.name}: ${null===o?"—":_(o)}</b>`,...r])}}},M.data=this._houseSeries(),this.requestUpdate()}_reseries(){this._chart&&this._houseSeries&&(this._chart.data=this._houseSeries()),this.requestUpdate()}_toggleConsumers(){this._withConsumers=!this._withConsumers,this._renew||(this._renew=!0,this._renewed.clear(),this._redrawPower(),this._renew=!1,this._renewed.clear())}_toggleLog(){this._log=!this._log,this._redrawPower()}_pickLines(e){this._picked=new Set(e),this._pickedByHand=!0,this._reseries()}_redrawPower(){const e=this._drawn?.power;e&&this._drawPower(e.range,e.rows)}_lift(e,t){const i=t?e:this._lifted===e?void 0:this._lifted;i!==this._lifted&&(this._lifted=i,this._reseries())}_renderToggles(e){const t=this._hass;return t&&this._canShowConsumers(e)?V`<span class="toggles">
      <button
        class="chip toggle"
        data-toggle="consumers"
        aria-pressed=${this._withConsumers?"true":"false"}
        @click=${()=>this._toggleConsumers()}
      >${Fe("detail.consumers",t)}</button>
      ${this._withConsumers?V`<button
              class="chip toggle"
              data-toggle="log"
              aria-pressed=${this._log?"true":"false"}
              @click=${()=>this._toggleLog()}
            >${Fe("detail.log",t)}</button>`:H}
    </span>`:H}_renderPicks(e){const t=this._hass;return t&&this._houseWithConsumers(e)&&0!==this._lines.length?V`<div class="picks" role="group" aria-label=${Fe("detail.picks",t)}>
      ${this._lines.map(e=>{const t=this._picked.has(e.id);return V`<button
          class="pick"
          data-key=${e.id}
          aria-pressed=${t?"true":"false"}
          @click=${()=>{const i=new Set(this._picked);t?i.delete(e.id):i.add(e.id),this._pickLines(i)}}
          @pointerenter=${t=>"mouse"===t.pointerType&&this._lift(e.id,!0)}
          @pointerleave=${t=>"mouse"===t.pointerType&&this._lift(e.id,!1)}
          @focus=${t=>t.currentTarget.matches(":focus-visible")&&this._lift(e.id,!0)}
          @blur=${()=>this._lift(e.id,!1)}
        ><span class="swatch" style="background:${e.color}"></span>${e.name}</button>`})}
      <button class="pick all" @click=${()=>this._pickLines(this._lines.map(e=>e.id))}>
        ${Fe("detail.all",t)}
      </button>
      <button class="pick none" @click=${()=>this._pickLines([])}>
        ${Fe("detail.none",t)}
      </button>
    </div>`:H}_drawStacked(e,t,i,s){const n=this._hass,o=this._params?.card.detailState();if(!n||!o)return;const r=t.map(e=>new Map((s[e.entity]??[]).map(e=>[e.start,e.mean]))),a=[...new Set(r.flatMap(e=>[...e.keys()]))].sort((e,t)=>e-t),l=cl(s),c=t.map((e,t)=>a.map(i=>{const s=r[t].get(i);return void 0===s?0:null===s?i>=l?null:0:e.invert?-s:s})),d=e=>Vo(e,n,o.config.power),h=this._paint("var(--secondary-text-color)"),u=this._chartFor("_chart","power");u.options={xAxis:{type:"time",min:i.from,max:i.to},yAxis:{type:"value",minInterval:Bo(o.config.power),axisLabel:{formatter:d}},legend:{show:!1},grid:{left:64,right:16,top:16,bottom:28,containLabel:!1},tooltip:{trigger:"axis",confine:!0,formatter:e=>il(e,l,n,d)}},u.data=[...e.series.map((e,t)=>{const i=this._paint(e.color);return{id:e.entity,name:e.name,type:"line",stack:"pv",showSymbol:!1,lineStyle:{width:0},itemStyle:{color:i},areaStyle:{color:i,opacity:.85},data:a.map((e,i)=>[e,c[t][i]])}}),{id:"sum",name:e.title,type:"line",showSymbol:!1,z:10,lineStyle:{width:.8,color:h},itemStyle:{color:h},data:a.map((e,t)=>[e,c.some(e=>null===e[t])?null:c.reduce((e,i)=>e+i[t],0)])}],this.requestUpdate()}_drawTotal(e,t,i,s){const n=this._hass,o=this._params?.card.detailState(),r=e.series[0];if(!n||!o||!r)return;const a=t.map(e=>new Map((s[e.entity]??[]).map(e=>[e.start,e.mean]))),l=[...new Set(a.flatMap(e=>[...e.keys()]))].sort((e,t)=>e-t),c=cl(s),d=l.map(e=>[e,nl(t,a,e)]),h=e=>Vo(e,n,o.config.power),u=this._paint(r.color),m=this._chartFor("_chart","power");m.options={xAxis:{type:"time",min:i.from,max:i.to},yAxis:{type:"value",minInterval:Bo(o.config.power),axisLabel:{formatter:h}},legend:{show:!1},grid:{left:64,right:16,top:16,bottom:28,containLabel:!1},tooltip:{trigger:"axis",confine:!0,formatter:e=>il(e,c,n,h)}},m.data=[{id:r.entity,name:r.name,type:"line",showSymbol:!1,lineStyle:{width:1.5},itemStyle:{color:u},data:d}],this.requestUpdate()}_drawSoc(e,t,i,s){const n=this._hass;if(!n)return;const o=this._params,r=o?.card.detailState(),a=o&&r?Ua(o.node,r.config,n,this._shown):void 0,l=a?Ga(a,!this._power)[e]:void 0;if(!l)return;const c=l.label||Fe("detail.soc",n),d=this._paint("var(--secondary-text-color)"),h=this._paint("var(--divider-color)"),u=l.percent?"%":Ja(n,l.entity),m=new Intl.NumberFormat(Uo(n),{maximumFractionDigits:1}),f=e=>l.percent?`${Math.round(e)} %`:`${m.format(ol(e,1))}${u?` ${u}`:""}`,p=[];t.band.length>0&&p.push({id:`${l.entity}|min`,name:"min",z:1,type:"line",stack:"band",step:"end",showSymbol:!1,lineStyle:{opacity:0},data:t.band.map(e=>[e.start,e.min])},{id:`${l.entity}|max`,name:"max",z:1,type:"line",stack:"band",step:"end",showSymbol:!1,lineStyle:{opacity:0},areaStyle:{color:d,opacity:.25},data:t.band.map(e=>[e.start,e.max-e.min])}),p.push({id:l.entity,name:c,type:"line",step:"end",showSymbol:!1,lineStyle:{width:1.5,color:d},itemStyle:{color:d},areaStyle:{color:h,opacity:.6},data:t.line});const g=this._extraChart(e);g.height=0===e&&this._socFirst?"300px":"160px",0===e&&this._socFirst&&this._chart&&(this._chart.height="160px"),g.options={xAxis:{type:"time",min:i,max:s},yAxis:l.percent?{type:"value",min:0,max:100,interval:0===e&&this._socFirst?10:25,axisLabel:{formatter:f}}:{type:"value",scale:!0,splitNumber:2,minInterval:.1,axisLabel:{formatter:f}},legend:{show:!1},grid:{left:this._power?64:48,right:16,top:12,bottom:28,containLabel:!1},tooltip:{trigger:"axis",confine:!0,formatter:e=>{const t=Array.isArray(e)?e:[e],i=e=>t.find(t=>t.seriesId===e)?.value[1],s=i(`${l.entity}|min`),n=i(`${l.entity}|max`),o=i(l.entity),r=null!=o?f(o):null!=s&&null!=n?`${f(s)} – ${f(s+n)}`:"—";return sl([t[0]?.axisValueLabel??"",`${c}: ${r}`])}}},g.data=p,this.requestUpdate()}_extraChart(e){const t=`_extra${e}`;this._renew&&!this._renewed.has(t)&&(this._renewed.add(t),this._extraCharts[e]=void 0);const i=this._extraCharts[e]??document.createElement(Ra);return i.className="chart soc",i.hass=this._hass,this._extraCharts[e]=i,i}_chartFor(e,t){this._renew&&!this._renewed.has(e)&&(this._renewed.add(e),this[e]=void 0);const i=this[e]??document.createElement(Ra);return i.className=`chart ${t}`,i.hass=this._hass,i.height=this._socFirst&&this._extraCharts[0]?"160px":"300px",this[e]=i,i}_paint(e){const t=document.createElement("span");t.style.color=e,this.renderRoot.appendChild(t);const i=getComputedStyle(t).color;return t.remove(),i&&!i.includes("var(")?i:ze(e)??e}_drawEnergy(e){const t=this._params,i=this._hass,s=t?.card.detailState(),n=e.detail;if(!(t&&i&&s&&n))return;const o=Eo(i),r=Ua(t.node,s.config,i,this._shown),a=r.series,l=[];for(let e=n.axisFrom;e<n.axisTo;)l.push(e),e="hour"===n.step?e+Oa:"month"===n.step?fs(e+768*Oa,"month",o):fs(e+36*Oa,"day",o);const c=a.map(e=>{const t=new Map((e=>{if(e.roles){const[t,i]=e.roles,s=new Map((n.bars[t]??[]).map(e=>[e.start,{...e}]));for(const e of i?n.bars[i]??[]:[]){const t=s.get(e.start);s.set(e.start,{start:e.start,wh:(t?.wh??0)-e.wh,filledShare:Math.max(t?.filledShare??0,e.filledShare)})}return[...s.values()]}if("stacked"===r.layout||"single"===r.layout)return n.entityBars[e.entity]??[];if("total"!==r.layout||!r.parts)return n.bars[e.role]??[];const t=new Map;let i;for(const s of r.parts){const o=s.entity===e.entity?n.bars[e.role]:n.entityBars[s.entity];if(!o&&!s.quiet)return[];const r=o??[];s.quiet||(i=new Set(r.map(e=>e.start)));for(const e of r){const i=t.get(e.start);t.set(e.start,{start:e.start,wh:(i?.wh??0)+(s.minus?-e.wh:e.wh),filledShare:Math.max(i?.filledShare??0,e.filledShare)})}}return[...t.values()].filter(e=>!i||i.has(e.start))})(e).map(e=>[e.start,e]));return{id:e.entity,name:e.name,type:"bar",stack:"pair",barMaxWidth:28,itemStyle:{color:this._paint(e.color),borderRadius:2},data:l.map((i,s)=>{const o=t.get(i),a=i+((l[s+1]??n.axisTo)-i)/2;if(!o)return[a,null];const c="mirrored"===r.layout?Math.max(0,o.wh):o.wh,d=[a,e.sign*c/1e3],h=e.downColor&&c<0?{color:this._paint(e.downColor)}:{},u=gs(o.filledShare)>0?{opacity:.45}:{};return Object.keys(h).length||Object.keys(u).length?{value:d,itemStyle:{...h,...u}}:d})}}),d=this._paint("var(--disabled-text-color, #bdbdbd)");for(const t of a){const s=dl(t,r.layout,e);if(!s)continue;const o=new Map(s.bars.map(e=>[e.start,e]));c.push({id:`${t.entity}#early`,name:`${t.name} · ${Fe("detail.early_bar",i)}`,type:"bar",stack:"pair",barMaxWidth:28,itemStyle:{color:d,borderRadius:2},data:l.map((e,i)=>{const s=o.get(e),a=e+((l[i+1]??n.axisTo)-e)/2;if(!s)return[a,null];const c="mirrored"===r.layout?Math.max(0,s.wh):s.wh,d=[a,t.sign*c/1e3];return gs(s.filledShare)>0?{value:d,itemStyle:{opacity:.45}}:d})})}const h=new Intl.NumberFormat(Uo(i),{maximumFractionDigits:1}),u="mirrored"===r.layout,m=this._chartFor("_chart","energy");m.options={xAxis:{type:"time",min:n.axisFrom,max:n.axisTo},yAxis:{type:"value",name:"kWh",minInterval:.1,axisLabel:{formatter:e=>h.format(ol(u?Math.abs(e):e,1))}},legend:{show:!1},grid:{left:48,right:16,top:32,bottom:28,containLabel:!1},tooltip:{trigger:"axis",confine:!0,valueFormatter:e=>"number"==typeof e?`${!u&&e<0?"−":""}${Ho(1e3*Math.abs(e),i)}`:""}},m.data=c,this.requestUpdate()}updated(e){if(!e.has("hass"))return;const t=this.hass?.themes?.darkMode,i=this._dark;if(this._dark=t,void 0===i||i===t||!this._drawn)return void this._liveTick();const s=this._drawn;s.power?this._drawPower(s.power.range,s.power.rows):this._view&&this._drawEnergy(this._view),s.extras?.forEach((e,t)=>{e&&this._drawSoc(t,e.data,e.min,e.max)})}_liveTick(){const e=this._hass,t=this._drawn?.power;if(!e||!t||!this._power||this._loading||document.hidden)return;const i=Date.now();if(i-this._grownAt<1e4)return;const s=Object.entries(t.rows).filter(([,e])=>e.at(-1)?.live);if(0===s.length)return;this._grownAt=i;const n={...t.rows},o=s.map(([e,t])=>[e,t.at(-1)?.held?t.slice(0,-1):t]),r=Math.max(...o.map(([,e])=>e.at(-1)?.start??0)),a=Math.min(i,Math.max(...s.map(([t])=>{const i=Date.parse(e.states?.[t]?.last_updated??"");return Number.isFinite(i)?i:0})));for(const[t,s]of o){const o=rr(e,t),l=[];a>r&&l.push({start:a,mean:o,min:null,max:null,live:!0}),i>Math.max(a,r)&&l.push({start:i,mean:o,min:null,max:null,live:!0,held:!0}),n[t]=[...s,...l]}const l="today"===this._range?t.range.to:Math.max(t.range.to,i),c={from:t.range.from,to:l},d=this._drawn;d.power={range:c,rows:n},this._drawPower(c,n);const h=this._params,u=h?.card.detailState(),m=h&&u?Ga(Ua(h.node,u.config,e,this._shown),!1):[];d.extras=d.extras?.map((t,s)=>{const n=m[s]?.entity;if(!t||!n)return t;const o=function(e,t,i){const s=e.step??rl;let n=e.last,o=e.line.filter(([e])=>void 0===n||e<=n||e%s===0);const r=Math.min(i,Date.parse(t?.last_updated??""));if(t&&Number.isFinite(r)&&(void 0===n||r>n)){const e=Number.parseFloat(t.state);o=[...o.filter(([e])=>e<r),[r,Number.isFinite(e)?e:null]],n=r}const a=o.at(-1);return a&&a[0]<i&&(o=[...o,[i,a[1]]]),{...e,line:Xa(o,s),last:n}}(t.data,e.states?.[n],i),r={...t,data:o,max:l};return this._drawSoc(s,r.data,r.min,r.max),r})}shouldUpdate(e){return e.has("_params")||e.has("_open")||void 0!==this._params}_chips(e,t,i,s){const n=this._hass;if(e.length<2)return H;const o=Math.max(0,null===t?0:e.indexOf(t));return V`<div class="chips" role="radiogroup" aria-label=${Fe("detail.periods",n)}>
      ${e.map((n,r)=>V`<button
          class="chip"
          role="radio"
          aria-checked=${n===t?"true":"false"}
          tabindex=${r===o?0:-1}
          @click=${()=>s(n)}
          @keydown=${t=>((t,i)=>{const n=Ea(t.key,i,e.length);if(n<0)return;t.preventDefault();const o=t.currentTarget.parentElement;s(e[n]),setTimeout(()=>o?.querySelectorAll('[role="radio"]')[n]?.focus(),0)})(t,r)}
        >${i(n)}</button>`)}
    </div>`}_earlyNote(e,t,i,s){const n=this._hass;if(!n)return"";const o=t=>null==t?"—":Ho(Math.abs(t*e.hours),n);let r;const a=i[0];r="stacked"===t.layout&&t.parts?[o(hl(t.parts,e))]:"mirrored"===t.layout?i.map(t=>`${t.name} ${o(e.meanW(t.entity))}`):a?.roles?a.roles.filter(e=>void 0!==e).map(t=>`${Fe(`detail.${t}`,n)} ${o((t=>{const i=e.detail?.bars[t];return i?i.reduce((e,t)=>e+t.wh,0)/e.hours:null})(t))}`):[o(a?.invert?ul(a.entity,[{entity:a.entity,invert:!0,quiet:!0}],e):e.meanW(a?.entity??""))];const l=Wo(e,s,n)??"—",c=r.filter(e=>!e.endsWith("—"));return Fe(c.length>0?"energy.early":"energy.early_plain",n,{date:To(e.from,n,"hour"===e.detail?.step),sensor:l,values:c.join(", ")})}_renderContent(e){const t=this._params,i=this._hass;if(!t||!i)return H;const s=this._power?void 0:this._view,n=Ua(t.node,e.config,i,this._shown),o=n.series,r=s?.marks.roles,a=Ga(n,!this._power),l=e=>t=>oa(t.currentTarget,e),c=o.map(e=>dl(e,n.layout,s)),d=c.reduce((e,t)=>e+(t?.wh??0),0),h=(e,t)=>{if(void 0!==t.since)return{tier:2,note:Fe("energy.since",i,{date:To(t.since,i,"hour"===s?.detail?.step)})};const o=(e,t)=>{const i=function(e){let t=0,i=0;for(const s of e)t+=s.filledMs??0,i+=s.countedMs??0;return{filledMs:t,countedMs:i}}(e),s=i.countedMs+(t?.countedMs??0);return s>0?(i.filledMs+(t?.filledMs??0))/s:0},r=s?.detail?.early,a=e.roles?Math.max(0,...e.roles.map(e=>e?o(s?.detail?.bars[e]??[],r?.roles[e]):0)):o("mirrored"===n.layout?s?.detail?.bars[e.role]??[]:s?.detail?.entityBars[e.entity]??[],t),l=gs(a);return{tier:l,note:l>0?Fe("energy.filled",i,{percent:new Intl.NumberFormat(Uo(i),{style:"percent",maximumFractionDigits:0}).format(Math.max(a,.01))}):""}};let u=r?.solar;o.forEach((e,t)=>{const i=c[t];if(!i)return;const s=h(e,i);(!u||s.tier>u.tier)&&(u=s)});const m=a.map((e,t)=>{const s=this._extraCharts[t],n=e.label||Fe("detail.soc",i);return s?V`<button
            class="sum soc-name"
            aria-label=${Fe("detail.open",i,{name:n})}
            @click=${l(e.entity)}
          >${n}</button>
          ${s}`:H});return V`
      ${this._power?V`<div class="bar">
              ${this._chips(Object.keys(qa),this._range,e=>Fe(Ba[e],i),e=>this._pickRange(e))}${this._renderToggles(e.config)}
            </div>`:this._chips(e.periods,this._period,e=>Fe(`energy.${e}`,i),e=>this._pick(e))}
      <div class="sums ${this._busy?"busy":""}">
        ${"stacked"===n.layout&&n.parts?V`<span class="sum total ${u&&u.tier>0?`warn${u.tier}`:""}"
                title=${u?.note??""}
                >${n.title}${s?V` <b>${function(e,t,i){return null==e?"—":Ho(Math.max(0,e*t.hours),i)}((f=hl(n.parts,s),s&&null!=f&&c.some(Boolean)?f+d/s.hours:f),s,i)}</b>`:H}</span
              >`:H}
        ${o.map((e,o)=>{const a=c[o],d="total"===n.layout&&n.parts?hl(n.parts,s):"stacked"===n.layout?ul(e.entity,n.parts,s):e.invert?ul(e.entity,[{entity:e.entity,invert:!0,quiet:!0}],s):s?.meanW(e.entity),u=a&&s&&null!=d?d+a.wh/s.hours:d,m=e.arrows&&!this._power&&s&&null!=u?u<0?{text:e.arrows.down,color:e.arrows.downColor}:{text:e.arrows.up,color:e.arrows.upColor}:void 0,f=this._power||e.noFigure?void 0:s&&null!=u?e.arrows?Ho(Math.abs(u*s.hours),i):e.roles?Ho(u*s.hours,i):"single"===n.layout?`${u<0?"−":""}${Ho(Math.abs(u*s.hours),i)}`:Ho(Math.max(0,u*s.hours),i):"—",p=a?h(e,a):e.roles?[r?.[e.roles[0]],e.roles[1]?r?.[e.roles[1]]:void 0].reduce((e,t)=>t&&(!e||t.tier>e.tier)?t:e,void 0):"stacked"===n.layout||"single"===n.layout?s?.marks.consumers[e.entity]:"rest"===t.node?s?.marks.rest:r?.[e.role];return"total"===n.layout?V`<span
              class="sum total ${p&&p.tier>0?`warn${p.tier}`:""}"
              title=${p?.note??""}
              >${e.name}${f?V` <b>${f}</b>`:H}</span
            >`:V`<button
            class="sum ${p&&p.tier>0?`warn${p.tier}`:""}"
            title=${p?.note??""}
            aria-label=${Fe("detail.open",i,{name:f?`${e.name} ${f}`:e.name})}
            @click=${l(e.entity)}
          >${m?V`<span style="color:${m.color}">${m.text}</span> `:e.arrow?V`<span style="color:${e.arrowColor}">${e.arrow}</span> `:"stacked"===n.layout?V`<span class="swatch" style="background:${e.color}"></span>`:H}${e.name}${f?V` <b>${f}</b>`:H}</button>`})}
      </div>
      ${this._power&&o.length>0?V`<div class="note">${Fe("mirrored"!==n.layout&&"single"!==n.layout||this._houseWithConsumers(e.config)?"detail.mean":"detail.aggregation",i)}</div>`:H}
      ${s?.lateStart?V`<div class="late">
            ${c.some(Boolean)?this._earlyNote(s,n,o,e.config):Fe("energy.late",i,{date:To(s.from,i,"hour"===s.detail?.step)})}
          </div>`:H}
      <div class="charts ${this._busy?"busy":""}" @chart-zoom=${this._onZoom}>
        ${this._socFirst?m:H}
        ${0===o.length?H:this._chart&&(!this._socFirst||this._extraCharts[0]||this._socGone)?this._chart:V`<div class="loading" role="progressbar" aria-busy="true"></div>`}
        ${this._renderPicks(e.config)}
        ${this._socFirst?H:m}
      </div>
    `;var f}render(){if(!this._params)return V``;const e=this._hass,t=this._params.card.detailState(),i=t?Ua(this._params.node,t.config,e,this._shown).title:Fe(`node.${this._params.node}`,e);return V`
      <ha-adaptive-dialog
        .hass=${e}
        .open=${this._open}
        .headerTitle=${i}
        width="medium"
        flexcontent
        @closed=${this._closed}
      >
        <span slot="headerTitle" id="title">${i}</span>
        <div class="content">${t?this._renderContent(t):H}</div>
      </ha-adaptive-dialog>
    `}}ml.properties={hass:{attribute:!1},_params:{state:!0},_open:{state:!0},_period:{state:!0},_range:{state:!0},_view:{state:!0},_busy:{state:!0},_withConsumers:{state:!0},_log:{state:!0}},ml.styles=o`
    ha-adaptive-dialog {
      /* Room for a day of hourly bars (DF-3); a phone gets the sheet. */
      --ha-dialog-width-md: 760px;
    }
    .content {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .chip {
      font: inherit;
      font-size: 13px;
      min-height: 32px;
      padding: 0 12px;
      border-radius: 16px;
      border: 1px solid var(--divider-color);
      background: none;
      color: var(--secondary-text-color);
      cursor: pointer;
    }
    .bar {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .toggles {
      display: flex;
      gap: 6px;
    }
    .chip[aria-pressed="true"],
    .chip[aria-checked="true"] {
      background: var(--primary-color);
      border-color: var(--primary-color);
      color: var(--text-primary-color);
    }
    .sums {
      display: flex;
      flex-wrap: wrap;
      column-gap: 20px;
    }
    .sum {
      font: inherit;
      font-size: 15px;
      background: none;
      border: none;
      padding: 4px 0;
      color: var(--primary-text-color);
      cursor: pointer;
      /* Arrow, name and figure stay together on a narrow screen (DF-11). */
      white-space: nowrap;
    }
    .sum b {
      font-weight: 500;
    }
    .sum.total {
      cursor: default;
    }
    .picks {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .pick {
      font: inherit;
      font-size: 13px;
      min-height: 28px;
      padding: 0 10px;
      border-radius: 14px;
      border: 1px solid var(--divider-color);
      background: none;
      color: var(--secondary-text-color);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .pick[aria-pressed="true"] {
      color: var(--primary-text-color);
      border-color: var(--secondary-text-color);
    }
    .pick[aria-pressed="false"] .swatch {
      opacity: 0.35;
    }
    .swatch {
      display: inline-block;
      width: 10px;
      height: 10px;
      border-radius: 2px;
      margin-right: 6px;
    }
    .sum.warn1 b {
      color: var(--el-warn1, #6b8aa6);
    }
    .sum.warn2 b,
    .late {
      color: var(--el-warn2, #c77c02);
    }
    .late {
      font-size: 13px;
    }
    .note {
      font-size: 12px;
      color: var(--secondary-text-color);
    }
    /* As big as the header's entries: it is a link like them (Markus 27.10.2026). */
    .soc-name {
      align-self: flex-start;
    }
    .charts {
      display: flex;
      flex-direction: column;
      min-height: 300px;
      transition: opacity 0.15s 0.15s;
    }
    .charts.busy,
    .sums.busy {
      opacity: 0.5;
    }
    .sums {
      transition: opacity 0.15s 0.15s;
    }
    .chart {
      display: block;
    }
    .loading {
      width: 32px;
      height: 32px;
      margin: 120px auto;
      border-radius: 50%;
      border: 3px solid var(--divider-color);
      border-top-color: var(--primary-color);
      animation: spin 0.9s linear infinite;
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
  `,customElements.get($i)||customElements.define($i,ml);const fl=3e5;function pl(e,t){return Math.floor(e/fl)*fl-(12*t-1)*fl}function gl(e,t,i,s,n){const o=new Array(i).fill(null),r=e.every((t,i)=>0===i||e[i-1].t<=t.t)?e:[...e].sort((e,t)=>e.t-t.t);let a=-1;for(let e=0;e<i;e++){const i=Math.max(t+e*fl,s),l=Math.min(t+(e+1)*fl,n);if(l<=i)continue;for(;a+1<r.length&&r[a+1].t<=i;)a++;let c=0,d=0,h=i,u=a>=0?r[a].v:null,m=a+1;for(;;){const e=m<r.length&&r[m].t<l?r[m].t:l;if(e>h&&null!==u&&Number.isFinite(u)&&(c+=u*(e-h),d+=e-h),e>=l)break;h=e,u=r[m].v,m++}o[e]=d>0?c/d:null}return o}const _l=9e5,wl=1e4;function yl(e,t){const i=e.states?.[t]?.attributes,s=i?.unit_of_measurement;return"string"==typeof s&&""!==s?tr[s]:"power"===i?.device_class?1:void 0}function bl(e,t){return`${t}|${[...e].sort().join(",")}`}function vl(e,t){let i;const s=new Promise((e,s)=>{i=setTimeout(()=>s(new Error(`EnerLens: ${t} did not answer within 10000 ms`)),wl)});return Promise.race([e,s]).finally(()=>{void 0!==i&&clearTimeout(i)})}class xl{constructor(){this.held=new Map,this.withRows=new Set,this.asked=new Set,this.key="",this.hours=12,this.busy=!1,this.fetchedAt=0,this.retryAt=0,this.retryMs=0,this.version=0}has(e,t){return this.fetchedAt>0&&bl(e,t)===this.key}due(e,t,i){if(t&&i&&bl(t,i)!==this.key)return!0;if(e<this.retryAt)return!1;if(0===this.fetchedAt)return!0;const s=Math.floor((e-3e4)/fl)*fl+3e4;return this.fetchedAt<s}async refresh(e,t,i,s){if("function"!=typeof e.callWS)return;const n=bl(t,i);if(n!==this.key){const e=i===this.hours?new Set(t):new Set;this.held=new Map([...this.held].filter(([t])=>e.has(t))),this.withRows=new Set([...this.withRows].filter(t=>e.has(t))),this.asked=new Set([...this.asked].filter(t=>e.has(t))),this.key=n,this.hours=i,this.fetchedAt=0,this.retryAt=0,this.retryMs=0,this.version++}if(this.busy||0===t.length||s<this.retryAt)return;this.busy=!0;const o=n;try{const n=t.filter(t=>void 0!==yl(e,t)),r=n.filter(e=>!this.asked.has(e));if(r.length){const t=await this.metadata(e,r);if(o!==this.key)return;for(const e of r)this.asked.add(e),t.has(e)&&this.withRows.add(e)}const a=pl(s,i),l=0===this.fetchedAt,c=n.filter(e=>this.withRows.has(e)),d=n.filter(e=>!this.withRows.has(e)),h=this.latestRow(),u=l?a:Math.max(a,h>0?h-_l-fl:this.fetchedAt-fl),m=c.length?await this.rows(e,c,u,s):{};if(o!==this.key)return;const f=l?a:Math.max(a,this.fetchedAt-fl),p=s-_l-fl,g=e=>Math.ceil((s-e)/6e4)+1,[_,w]=await Promise.all([c.length?vl(ge(e,c,g(p),wl),"history"):Promise.resolve({}),d.length?vl(ge(e,d,g(f),wl),"history"):Promise.resolve({})]);if(o!==this.key)return;for(const t of n){const i=this.held.get(t)??{rows:new Map,readings:[]};for(const e of m[t]??[])i.rows.set(e.start,e.mean);const s=yl(e,t)??1,n=(_[t]??w[t]??[]).map(e=>({t:e.t,v:null===e.v?null:e.v*s})).sort((e,t)=>e.t-t.t),o=n.length?n[0].t:Number.POSITIVE_INFINITY;i.readings=[...i.readings.filter(e=>e.t<o),...n];for(const e of i.rows.keys())e<a&&i.rows.delete(e);const r=Math.max(0,...i.rows.keys()),l=this.withRows.has(t)&&r>0?Math.max(a,r-_l):a,c=i.readings.findIndex(e=>e.t>=l);c>1&&(i.readings=i.readings.slice(c-1)),this.held.set(t,i)}this.fetchedAt=s,this.retryMs=0,this.version++}catch(e){o===this.key&&(this.retryMs=Math.min(3e5,Math.max(6e4,2*this.retryMs)),this.retryAt=s+this.retryMs),console.warn(e)}finally{this.busy=!1}}line(e,t,i,s=!1){const n=this.held.get(t);if(!n)return;const o=pl(i,this.hours),r=12*this.hours,a=function(e,t,i){const s=new Array(i).fill(null);for(const n of e){const e=Math.round((n.start-t)/fl);e<0||e>=i||null===n.mean||!Number.isFinite(n.mean)||(s[e]=n.mean)}return s}([...n.rows].map(([e,t])=>({start:e,mean:t})),o,r);let l=a;const c=e.states?.[t],d=Date.parse(c?.last_changed??""),h=Number.isFinite(d)&&c?[...n.readings.filter(e=>e.t<d),{t:Math.min(d,i),v:rr(e,t)}]:n.readings;if(this.withRows.has(t)){const e=Math.max(o,...[...n.rows.keys()].map(e=>e+fl));e>=i-_l&&(l=function(e,t){return e.map((e,i)=>e??t[i]??null)}(a,gl(h,o,r,e,i)))}else l=gl(h,o,r,o,i);return s?l.map(e=>null===e?null:-e):l}latestRow(){let e=0;for(const t of this.held.values())for(const i of t.rows.keys())i>e&&(e=i);return e}async metadata(e,t){if(0===t.length)return new Set;const i=await vl(e.callWS({type:"recorder/get_statistics_metadata",statistic_ids:t}),"statistics metadata");return Array.isArray(i)?new Set(i.filter(e=>"object"==typeof e&&null!==e).filter(e=>(1===e.mean_type||!0===e.has_mean)&&"power"===e.unit_class).map(e=>String(e.statistic_id))):new Set}async rows(e,t,i,s){const n=await vl(e.callWS({type:"recorder/statistics_during_period",start_time:new Date(i).toISOString(),end_time:new Date(s).toISOString(),statistic_ids:t,period:"5minute",types:["mean"],units:{power:"W"}}),"statistics"),o={};if(!n||"object"!=typeof n)return o;for(const e of t){const t=n[e];Array.isArray(t)&&(o[e]=t.flatMap(e=>{const t=e,i="number"==typeof t.start?t.start:Date.parse(String(t.start)),s="number"==typeof t.mean?t.mean:null;return Number.isFinite(i)?[{start:i,mean:s}]:[]}))}return o}}const kl=new Set(["unavailable","unknown",""]);function $l(e){return/^[-+]?(\d+\.?\d*|\.\d+)$/.test(e)?Number(e):void 0}function Sl(e,t){if(void 0===e)return;const i=De(e);if(kl.has(i))return;if(t.invalid)return!1;if("="===t.operator||"!="===t.operator){const e=$l(i),s=(t.values??[]).some(t=>{const s=$l(t);return void 0!==e&&void 0!==s?e===s:t===i});return"="===t.operator?s:!s}const s=$l(i),n=t.limit;if(void 0===s||void 0===n)return!1;switch(t.operator){case">":return s>n;case"<":return s<n;case">=":return s>=n;default:return s<=n}}class Ml{constructor(){this.answers=new Map}static keyOf(e,t){return JSON.stringify([e.key,t.entity,t.operator,t.values,t.limit])}observe(e,t){for(const i of t){const t=i.hold;if("condition"!==t?.kind)continue;const s=Sl(e.states[t.entity]?.state,t);void 0!==s&&this.answers.set(Ml.keyOf(i,t),s)}}held(e,t){const i=e.hold;return!!i&&("always"===i.kind||!t&&(this.answers.get(Ml.keyOf(e,i))??!1))}}function Al(e,t){const i=e.filter(e=>e.rows.length>0),s=i.flatMap(e=>e.rows);if(0===s.length)return{M:0,R:t,cy:0};const n=(Math.min(...s)+Math.max(...s))/2,o=Math.min(...i.map(e=>e.free)),r=function(e){const t=e.side*(e.rowsEdge-e.nodeEdge);if(e.rows.length<2||!(t>0))return{M:0,R:e.minRadius};const i=t/2,s=Math.max(...e.rows.map(t=>Math.abs(t-e.nodeY)));return{M:i,R:Math.max(e.minRadius,(s*s+i*i)/(2*i))}}({side:1,nodeY:n,nodeEdge:0,rowsEdge:o,rows:s,minRadius:t}),a=r.M>0?Math.min(...s.map(e=>El(e-n,r))):0;return{...r,cy:n,lift:a}}function El(e,t){if(t.M<=0)return 0;const i=Math.min(Math.abs(e),t.R);return Math.min(t.M,t.R-Math.sqrt(t.R*t.R-i*i))}function zl(e){if(e<=0)return 0;if(e>=1)return 1;const t=(e,t,i)=>3*e*i*(1-i)*(1-i)+3*t*i*i*(1-i)+i*i*i;let i=0,s=1;for(let n=0;n<30;n++){const n=(i+s)/2;t(.4,.2,n)<e?i=n:s=n}return t(0,1,(i+s)/2)}function Cl(e,t){const i=function(e){const t=e.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);if(t){const e=3===t[1].length?t[1].split("").map(e=>e+e).join(""):t[1],i=Number.parseInt(e,16);return[i>>16&255,i>>8&255,255&i]}const i=e.match(/^rgba?\(([^)]+)\)/i);if(!i)return;const s=i[1].split(/[,\s/]+/).map(Number);return s.length<3||s.slice(0,3).some(e=>!Number.isFinite(e))?void 0:[s[0],s[1],s[2]]}(e);if(!i)return e;return`rgb(${i.map(e=>Math.round(e+(255-e)*t)).join(",")})`}function Pl(e){const t=e.dot/2,i=[{r:t,colour:e.colour,opacity:1,forward:0}],s=Math.floor(e.caps);if(s<=0||e.core<=0||e.coreLight<=0)return i;const n=1-.15**(1/s);for(let o=1;o<=s;o++){const r=o/s,a=1-r*(1-e.core);i.push({r:t*a,colour:Cl(e.mixFrom??e.colour,e.coreLight*r),opacity:n,forward:e.bias*t*(1-a)})}return i}const Nl=[3,8],Tl=[[0,.55],[.3,.42],[.62,.12],[1,0]];function Wl(e,t,i,s){if(1!==e||t<=0)return"";const n=t/60;return Nl.map(e=>`drop-shadow(0 0 ${(e*n*s).toFixed(1)}px ${i})`).join(" ")}function Il(e){const t=e/60;return Tl.map(([e,i])=>[e,Math.min(i*t,1)])}function Ll(e){const t=e.match(/rgba?\(([^)]+)\)/i);if(!t)return;const i=t[1].split(/[,\s/]+/).map(Number);if(i.length<3||i.slice(0,3).some(e=>!Number.isFinite(e)))return;if(i.length>=4&&Number.isFinite(i[3])&&i[3]<.1)return;const[s,n,o]=i;return(.2126*s+.7152*n+.0722*o)/255}function Rl(e,t){return"dark"===t||"light"!==t&&function(e){if("function"!=typeof getComputedStyle)return!0;const t=getComputedStyle(e),i=Ll(t.backgroundColor);if(void 0!==i)return i<.5;const s=Ll(t.color);return void 0===s||s>.5}(e)}function Fl(e,t){if("function"!=typeof getComputedStyle||"undefined"==typeof document)return t;const i=document.createElement("span");if(i.style.display="none",i.style.color=t,""===i.style.color)return t;e.appendChild(i);const s=getComputedStyle(i).color;return i.remove(),s&&!s.includes("var(")?s:void 0}const Ol="http://www.w3.org/2000/svg",Dl=400;function ql(e,t){return 1===t?e:e.replace(/-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi,e=>String(Number((Number(e)/t).toFixed(2))))}const Bl="http://www.w3.org/2000/svg",Vl=5e3;class jl{constructor(e,t){this.container=e,this.technique=t,this.links=new Map,this.paused=!1,this.scale=1,this.dark=!0,this.pathZoom=1,this.dotScale=1,this.paths=kr}setScale(e){!Number.isFinite(e)||e<=0||e===this.scale||(this.scale=e,this.repaint())}setDotScale(e){!Number.isFinite(e)||e<=0||e===this.dotScale||(this.dotScale=e,this.repaint())}setPaths(e){if(e!==this.paths){this.paths=e;for(const[e,t]of this.links)for(const i of t.dots)i.el.style.offsetPath=this.offsetPath(e)}}setPathZoom(e){if(e!==this.pathZoom){this.pathZoom=e;for(const[e,t]of this.links)for(const i of t.dots)i.el.style.offsetPath=this.offsetPath(e)}}setDesign(e,t){e===this.design&&t===this.dark||(this.design=e,this.dark=t,this.repaint())}update(e,t,i){const s=new Set;for(const n of e){s.add(n.connection);const e=this.links.get(n.connection)??this.createLink(n),o=t.flow.dotColor??t.colors[n.colorKey],r=e.colour!==o;e.colour=o,r&&(e.mixFrom="");const a=e.mixFrom?void 0:Fl(this.container,o);a&&(e.mixFrom=a);const l=r||void 0!==a,c=this.phaseOf(e.dots[0]);for(;e.dots.length>n.count;){const t=e.dots.pop();t?.animation?.cancel(),t?.el.remove()}for(;e.dots.length<n.count;)e.dots.push(this.createDot(e,n,e.dots.length,n.count,i,c));const d=5/Math.max(n.durationS,.01);for(const[t,s]of e.dots.entries())l&&this.paint(e,s),this.canAnimate(s,i)?(s.animation?s.animation.playbackRate=d:s.animation=this.startAnimation(e,s,t,n.count,c),this.setPhase(s.animation,t,n.count,c)):(s.animation?.cancel(),s.animation=void 0,s.el.style.offsetDistance=100*t/n.count+"%");l&&this.applyGlow(e),e.durationS=n.durationS,e.colorKey=n.colorKey,e.count=n.count}for(const[e,t]of this.links)if(!s.has(e)){for(const e of t.dots)e.animation?.cancel(),e.el.remove();t.group.remove(),this.links.delete(e)}}pause(){if(!this.paused){this.paused=!0;for(const e of this.links.values())for(const t of e.dots)t.animation?.pause()}}resume(){if(this.paused){this.paused=!1;for(const e of this.links.values())for(const t of e.dots)t.animation?.play()}}destroy(){for(const e of this.links.values()){for(const t of e.dots)t.animation?.cancel(),t.el.remove();e.group.remove()}this.links.clear(),this.defs?.remove(),this.defs=void 0}ground(){if(this.design)return this.dark?this.design.dark:this.design.light}repaint(){for(const e of this.links.values()){for(const t of e.dots)this.paint(e,t);this.applyGlow(e)}}createLink(e){const t=document.createElementNS(Bl,"g");this.container.appendChild(t);const i={group:t,dots:[],durationS:e.durationS,colorKey:e.colorKey,colour:"",mixFrom:"",count:0};return this.links.set(e.connection,i),i}canAnimate(e,t){return"waapi"===this.technique&&t&&"function"==typeof e.el.animate}offsetPath(e){return`path("${ql(this.paths[e],this.pathZoom)}")`}phaseOf(e){const t=e?.animation?.currentTime;return"number"!=typeof t?0:(t%Vl+Vl)%Vl/Vl}setPhase(e,t,i,s){e.currentTime=(s+t/i)%1*Vl}createDot(e,t,i,s,n,o=0){const r=document.createElementNS(Bl,"g");r.setAttribute("class","dot"),r.style.offsetPath=this.offsetPath(t.connection),r.style.offsetRotate="auto",r.style.offsetDistance=(o+i/s)%1*100+"%",e.group.appendChild(r);const a={el:r};return this.paint(e,a),this.canAnimate(a,n)&&(a.animation=this.startAnimation(e,a,i,s,o)),a}startAnimation(e,t,i,s,n=0){const o=t.el.animate([{offsetDistance:"0%"},{offsetDistance:"100%"}],{duration:Vl,iterations:Number.POSITIVE_INFINITY,easing:"linear"});return o.playbackRate=5/Math.max(e.durationS,.01),this.setPhase(o,i,s,n),this.paused&&o.pause(),o}paint(e,t){for(;t.el.firstChild;)t.el.removeChild(t.el.firstChild);const i=this.ground(),s=e.colour,n=(i?.dot??10)/2/this.scale*this.dotScale;if(i&&2===i.glow&&i.glowStrength>0){const e=document.createElementNS(Bl,"circle");e.setAttribute("r",(3.4*n).toFixed(2)),e.setAttribute("fill",`url(#${this.haloGradient(s,i)})`),t.el.appendChild(e)}for(const o of Pl({dot:2*n,caps:this.design?.shape.caps??0,core:(i?.core??0)/100,coreLight:(i?.coreLight??0)/100,bias:(this.design?.shape.bias??0)/100,colour:s,mixFrom:e.mixFrom||s})){const e=document.createElementNS(Bl,"circle");e.setAttribute("cx",o.forward.toFixed(2)),e.setAttribute("r",o.r.toFixed(2)),e.setAttribute("fill",o.colour),o.opacity<1&&e.setAttribute("fill-opacity",o.opacity.toFixed(3)),t.el.appendChild(e)}}applyGlow(e){const t=this.ground();e.group.style.filter=t?Wl(t.glow,t.glowStrength,e.colour,this.dotScale/this.scale):""}haloGradient(e,t){const i=`el-halo-${e.replace(/[^a-z0-9]/gi,"")}-${t.glowStrength}`;if(this.defs||(this.defs=document.createElementNS(Bl,"defs"),this.container.appendChild(this.defs)),!this.defs.querySelector(`#${CSS.escape(i)}`)){const s=document.createElementNS(Bl,"radialGradient");s.setAttribute("id",i);for(const[i,n]of Il(t.glowStrength)){const t=document.createElementNS(Bl,"stop");t.setAttribute("offset",String(i)),t.setAttribute("stop-color",e),t.setAttribute("stop-opacity",String(n)),s.appendChild(t)}this.defs.appendChild(s)}return i}}const Kl="http://www.w3.org/2000/svg",Hl=5e3;let Zl=0;class Ul{constructor(e){this.svg=e,this.lines=new Map,this.holeId="el-fan-hole-"+ ++Zl,this.reverse=!1,this.paused=!1,this.dotRadius=5,this.dark=!0,this.pathZoom=1,this.dotScale=1}setDesign(e,t){if(e!==this.design||t!==this.dark){this.design=e,this.dark=t;for(const e of this.lines.values())e.paintKey=void 0}}setDotColor(e){if(e!==this.dotColor){this.dotColor=e;for(const e of this.lines.values())e.paintKey=void 0}}setPathZoom(e){if(e!==this.pathZoom){this.pathZoom=e;for(const e of this.lines.values())e.dotPath=void 0}}ground(){return this.dark?this.design?.dark:this.design?.light}drawnPaths(){return[...this.lines.values()].map(e=>e.d??"").filter(e=>""!==e)}update(e,t,i,s,n){const o=`${i.width} ${i.height}`;o!==this.size&&(this.size=o,this.svg.setAttribute("viewBox",`0 0 ${o}`),this.svg.setAttribute("width",String(i.width)),this.svg.setAttribute("height",String(i.height)));const r=this.holeClip(n,i),a=r!==this.clip;this.clip=r;const l=new Set;for(const i of e){l.add(i.key);const e=this.route?this.route(t,i):this.pathFor(t,i),n=!this.lines.has(i.key),o=this.lines.get(i.key)??this.createLine(i.key);if(e!==o.d&&(o.d=e,o.path.setAttribute("d",e)),a||n)for(const e of[o.path,o.group])r?e.setAttribute("clip-path",r):e.removeAttribute("clip-path");const c=i.inactive?void 0:this.ground(),d=i.fade??1,h=[i.inactive,i.color,c?.line,d].join("|");for(h!==o.look&&(o.look=h,o.path.setAttribute("class","fan-line"+(i.inactive?` inactive-${i.inactive}`:"")),o.path.style.stroke=i.inactive?"":i.color,o.path.style.opacity=c?String(c.line/100*d):"",o.path.style.setProperty("--el-fade",String(d)),o.group.style.opacity=d<1?String(d):"");o.dots.length>i.count;)o.dots.pop()?.remove(),o.animations.pop()?.cancel();for(;o.dots.length<i.count;)o.dots.push(this.createDot(o,i.key));const u=this.dotColor??i.color,m=[u,this.dotRadius,this.dotScale,c?this.design?.id:"",this.dark].join("|"),f=o.paintKey!==m;o.paintKey=m,f&&(o.mixFrom=void 0);const p=void 0===o.mixFrom?Fl(this.svg,u):void 0;p&&(o.mixFrom=p);const g=f||void 0!==p,_=o.mixFrom??u;g&&this.applyGlow(o,u,c);const w=o.count!==i.count,y=ql(e,this.pathZoom),b=y!==o.dotPath;o.dotPath=y;const v=this.reverse?"auto 180deg":"auto",x=5/Math.max(i.durationS,.01);for(const[e,t]of o.dots.entries()){if(!g&&t.firstChild||this.paintDot(t,u,c,_),!b&&t.style.offsetPath||(t.style.offsetPath=`path("${y}")`),t.style.offsetRotate!==v&&(t.style.offsetRotate=v),!s||"function"!=typeof t.animate){o.animations[e]?.cancel(),o.animations[e]=void 0,t.style.offsetDistance=100*e/i.count+"%";continue}let n=o.animations[e];if(!n){const i=[{offsetDistance:"0%"},{offsetDistance:"100%"}];n=t.animate(this.reverse?i.reverse():i,{duration:Hl,iterations:Number.POSITIVE_INFINITY,easing:"linear"}),o.animations[e]=n,this.paused&&n.pause()}n.playbackRate!==x&&(n.playbackRate=x),!w&&o.animations[e]||(n.currentTime=Hl*e/i.count)}o.count=i.count}for(const[e,t]of this.lines)if(!l.has(e)){for(const e of t.animations)e?.cancel();for(const e of t.dots)e.remove();t.group.remove(),t.path.remove(),this.lines.delete(e)}}pathFor(e,t){const i=t.x-e.x,s=Math.min(160,Math.max(40,.6*i)),n=e.x+Math.min(s,i),o=s/2,r=e=>e.toFixed(1);return`M${r(e.x)},${r(e.y)} C${r(e.x+o)},${r(e.y)} ${r(n-o)},${r(t.y)} ${r(n)},${r(t.y)} L${r(t.x)},${r(t.y)}`}createLine(e){const t=document.createElementNS(Kl,"path");t.setAttribute("class","fan-line"),t.setAttribute("fill","none"),t.dataset.key=e,this.svg.appendChild(t);const i=document.createElementNS(Kl,"g");this.svg.appendChild(i);const s={path:t,group:i,dots:[],animations:[],count:0};return this.lines.set(e,s),s}holeClip(e,t){if(!(e&&e.r>0))return;this.defs||(this.defs=document.createElementNS(Kl,"defs"),this.svg.appendChild(this.defs));let i=this.defs.querySelector(`#${this.holeId} path`);if(!i){const e=document.createElementNS(Kl,"clipPath");e.setAttribute("id",this.holeId),e.setAttribute("clipPathUnits","userSpaceOnUse"),i=document.createElementNS(Kl,"path"),i.setAttribute("clip-rule","evenodd"),e.appendChild(i),this.defs.appendChild(e)}const{width:s,height:n}=t,o=`M${-s},${-n}H${2*s}V${2*n}H${-s}Z${Sr(e.x,e.y,e.r)}`;return i.getAttribute("d")!==o&&i.setAttribute("d",o),`url(#${this.holeId})`}haloGradient(e,t){const i=`fan-${e.replace(/[^a-z0-9]/gi,"")}-${t.glowStrength}`;if(this.defs||(this.defs=document.createElementNS(Kl,"defs"),this.svg.appendChild(this.defs)),!this.defs.querySelector(`#${i}`)){const s=document.createElementNS(Kl,"radialGradient");s.setAttribute("id",i);for(const[i,n]of Il(t.glowStrength)){const t=document.createElementNS(Kl,"stop");t.setAttribute("offset",String(i)),t.setAttribute("stop-color",e),t.setAttribute("stop-opacity",String(n)),s.appendChild(t)}this.defs.appendChild(s)}return i}applyGlow(e,t,i){e.group.style.filter=i?Wl(i.glow,i.glowStrength,t,this.dotScale):""}paintDot(e,t,i,s){for(;e.firstChild;)e.removeChild(e.firstChild);const n=(i?i.dot/2:this.dotRadius)*this.dotScale;if(i&&2===i.glow&&i.glowStrength>0){const s=document.createElementNS(Kl,"circle");s.setAttribute("r",(3.4*n).toFixed(2)),s.setAttribute("fill",`url(#${this.haloGradient(t,i)})`),e.appendChild(s)}for(const o of Pl({dot:2*n,caps:i?this.design?.shape.caps??0:0,core:(i?.core??0)/100,coreLight:(i?.coreLight??0)/100,bias:(this.design?.shape.bias??0)/100,colour:t,mixFrom:s})){const t=document.createElementNS(Kl,"circle");t.setAttribute("cx",o.forward.toFixed(2)),t.setAttribute("r",o.r.toFixed(2)),t.setAttribute("fill",o.colour),o.opacity<1&&t.setAttribute("fill-opacity",o.opacity.toFixed(3)),e.appendChild(t)}}createDot(e,t){const i=document.createElementNS(Kl,"g");return i.setAttribute("class","fan-dot"),i.dataset.key=t,e.group.appendChild(i),i}setDotRadius(e){this.dotRadius=e}setDotScale(e){Number.isFinite(e)&&e>0&&(this.dotScale=e)}pause(){if(!this.paused){this.paused=!0;for(const e of this.lines.values())for(const t of e.animations)t?.pause()}}resume(){if(this.paused){this.paused=!1;for(const e of this.lines.values())for(const t of e.animations)t?.play()}}destroy(){for(const e of this.lines.values()){for(const t of e.animations)t?.cancel();for(const t of e.dots)t.remove();e.group.remove(),e.path.remove()}this.lines.clear(),this.defs?.remove(),this.defs=void 0,this.clip=void 0}}function Ql(e,t,i,s=e.x+200*i){if(0===t.length)return{x:i,y:0};const n=t.reduce((e,t)=>e+t,0)/t.length,o=Math.max(1,i*(s-e.x)),r=80*Math.PI/180,a=Math.max(-r,Math.min(r,Math.atan2(n-e.y,o)));return Math.abs(a)<1e-9?{x:i,y:0}:{x:i*Math.cos(a),y:Math.sin(a)}}const Gl=e=>e.toFixed(1);function Yl(e,t,i,s=10){const n=0===t.y?0:s,o={x:e.x+t.x*n,y:e.y+t.y*n},r=i.x<o.x?-1:1,a=Math.abs(i.x-o.x),l=Math.min(160,Math.max(40,.6*a)),c=o.x+r*Math.min(l,a),d=l/2;return`${n>0?`M${Gl(e.x)},${Gl(e.y)} L${Gl(o.x)},${Gl(o.y)}`:`M${Gl(e.x)},${Gl(e.y)}`} C${Gl(o.x+Math.abs(t.x)*r*d)},${Gl(o.y+t.y*d)} ${Gl(c-r*d)},${Gl(i.y)} ${Gl(c)},${Gl(i.y)} L${Gl(i.x)},${Gl(i.y)}`}function Jl(e,t=24){const i=[],s=e.match(/[MLC]|-?\d+(?:\.\d+)?/g)??[];let n={x:0,y:0},o=0;const r=()=>Number(s[o++]);for(;o<s.length;){const e=s[o++];if("M"===e)n={x:r(),y:r()},i.push(n);else if("L"===e){const e={x:r(),y:r()};for(let s=1;s<=t;s++){const o=s/t;i.push({x:n.x+(e.x-n.x)*o,y:n.y+(e.y-n.y)*o})}n=e}else if("C"===e){const e={x:r(),y:r()},s={x:r(),y:r()},o={x:r(),y:r()};for(let r=1;r<=t;r++){const a=r/t,l=1-a;i.push({x:l*l*l*n.x+3*l*l*a*e.x+3*l*a*a*s.x+a*a*a*o.x,y:l*l*l*n.y+3*l*l*a*e.y+3*l*a*a*s.y+a*a*a*o.y})}n=o}}return i}function Xl(e,t){if(t.height>e.bottom-e.top)return 0;const i=Math.min(e.bottom-t.height,Math.max(e.top,t.node-t.height/2));return Math.round(i-t.top)}function ec(e){return Math.min(80,Math.max(6,.4*e))}function tc(e,t,i,s,n,o){const r=i*Math.cos(s),a=Math.sin(s),l=e.x+r*t,c=e.y+a*t,d=Math.abs(s)<1e-9?0:Math.min(o,Math.max(0,i*(n.x-l)-4));return{x:l+r*d,y:c+a*d}}function ic(e,t){const i=(e,t,i)=>(t.x-e.x)*(i.y-e.y)-(t.y-e.y)*(i.x-e.x);for(let s=1;s<e.length;s++){const n=e[s-1],o=e[s];for(let e=1;e<t.length;e++){const s=t[e-1],r=t[e];if(Math.max(n.x,o.x)<Math.min(s.x,r.x)||Math.max(s.x,r.x)<Math.min(n.x,o.x))continue;if(Math.max(n.y,o.y)<Math.min(s.y,r.y)||Math.max(s.y,r.y)<Math.min(n.y,o.y))continue;const a=i(s,r,n),l=i(s,r,o),c=i(n,o,s),d=i(n,o,r);if((a>1e-6&&l<-1e-6||a<-1e-6&&l>1e-6)&&(c>1e-6&&d<-1e-6||c<-1e-6&&d>1e-6))return!0}}return!1}const sc=[3,2,1.6],nc=sc.length+1;function oc(e){const{centre:t,radius:i,side:s,obstacles:n,boxes:o=[],noGo:r,others:a=[],lead:l=10}=e,c=80*Math.PI/180,d=[...e.rows].sort((e,t)=>e.y-t.y),h=e=>e.some(e=>n.some(t=>Math.hypot(e.x-t.x,e.y-t.y)<t.r)||o.some(t=>e.x>t.left-3&&e.x<t.right+3&&e.y>t.top-3&&e.y<t.bottom+3)||(r?.(e.x,e.y)??!1)),u=e=>h(Jl(e)),m=(e,n,o)=>function(e,t,i,s,n,o=10,r){const a=i*Math.cos(s),l=Math.sin(s),c={x:e.x+a*t,y:e.y+l*t},d=tc(e,t,i,s,n,o),h=Math.hypot(d.x-c.x,d.y-c.y),u=Math.max(1,i*(n.x-d.x)),m=Math.hypot(n.x-d.x,n.y-d.y),f=r??ec(m),p=Math.min(80,Math.max(6,.45*u));return`${h>0?`M${Gl(c.x)},${Gl(c.y)} L${Gl(d.x)},${Gl(d.y)}`:`M${Gl(c.x)},${Gl(c.y)}`} C${Gl(d.x+a*f)},${Gl(d.y+l*f)} ${Gl(n.x-i*p)},${Gl(n.y)} ${Gl(n.x)},${Gl(n.y)}`}(t,i,s,n,e,l,o),f=d.map(e=>{const i=Math.max(-c,Math.min(c,Math.atan2(e.y-t.y,Math.max(1,s*(e.x-t.x)))));for(let t=0;t<=40;t++){const s=i*(1-t/40);if(!u(m(e,s)))return s}return 0}),p=e=>{const t=[...f];for(let i=t.length-2;i>=0;i--)t[i]>0&&(t[i]=Math.max(e>0?0:Number.NEGATIVE_INFINITY,Math.min(t[i],t[i+1]-e)));for(let i=1;i<t.length;i++)t[i]<0&&(t[i]=Math.min(e>0?0:Number.POSITIVE_INFINITY,Math.max(t[i],t[i-1]+e)));return t},g=new Map;{const e=p(0),n=.5/i;let o=0;for(let r=1;r<=e.length;r++)if(!(r<e.length&&Math.abs(e[r]-e[r-1])<n)){if(r-o>=2){const n=n=>{const o=tc(t,i,s,e[n],d[n],l);return ec(Math.hypot(d[n].x-o.x,d[n].y-o.y))},a=Math.max(...Array.from({length:r-o},(e,t)=>n(o+t)));for(let e=o;e<r;e++)g.set(e,a)}o=r}}const _=e=>{if(e>=1&&e<=sc.length){const t=p(sc[e-1]/i);return d.map((e,i)=>m(e,t[i]))}const t=p(0);return e!==nc?d.map((e,i)=>m(e,t[i])):d.map((e,i)=>m(e,t[i],g.get(i)))},w=e=>new Map(d.map((t,i)=>[t.key,e[i]]));if(e.force){const t=e.tier??0;return{lines:w(_(t)),tier:t,free:!0}}const y=a.map(e=>{const t=Jl(e);return{pts:t,box:cc(t)}}),b=(e,t)=>{const i=e.map(e=>Jl(e)),s=i.filter(h).length;if(t&&0===t.crossings&&s>=t.hits)return{crossings:Number.POSITIVE_INFINITY,hits:s};const n=t?t.crossings:Number.POSITIVE_INFINITY;let o=0;for(let e=0;e<i.length&&o<=n;e++){e+1<i.length&&ic(i[e],i[e+1])&&o++;const t=cc(i[e]);for(const s of y)dc(t,s.box)&&ic(i[e],s.pts)&&o++}return{crossings:o,hits:s}};let v,x="";for(let e=0;e<=nc&&(e!==nc||0!==g.size);e++){const t=_(e),i=t.join("|");if(i===x)continue;x=i;const s=b(t,v);if(0===s.crossings&&0===s.hits)return{lines:w(t),tier:e,free:!0};(!v||s.crossings<v.crossings||s.crossings===v.crossings&&s.hits<v.hits)&&(v={tier:e,paths:t,...s})}return v&&{lines:w(v.paths),tier:v.tier,free:!1}}function rc(e,t,i,s,n,o=10,r=0){const a=Math.abs(s)<1e-9?{x:i,y:0}:{x:i*Math.cos(s),y:Math.sin(s)};return ac({x:e.x+a.x*t,y:e.y+a.y*t},a,n,o,r)}function ac(e,t,i,s,n){if(0===n)return Yl(e,t,i,s);const o=0===t.y?0:s,r={x:e.x+t.x*o,y:e.y+t.y*o},a=i.x<r.x?-1:1,l=Math.abs(i.x-r.x),c=Math.min(160,Math.max(40,.6*l)),d=c+(Math.max(c,l)-c)*n,h=r.x+a*Math.min(d,l),u=d*(.5+.4*n),m=d*(.5-.4*n);return`${o>0?`M${Gl(e.x)},${Gl(e.y)} L${Gl(r.x)},${Gl(r.y)}`:`M${Gl(e.x)},${Gl(e.y)}`} C${Gl(r.x+Math.abs(t.x)*a*u)},${Gl(r.y+t.y*u)} ${Gl(h-a*m)},${Gl(i.y)} ${Gl(h)},${Gl(i.y)} L${Gl(i.x)},${Gl(i.y)}`}function lc(e){const{centre:t,radius:i,side:s,obstacles:n,boxes:o=[],noGo:r,others:a=[],lead:l=10}=e,c=[...e.rows].sort((e,t)=>e.y-t.y),{s0:d}=function(e){const{centre:t,radius:i,side:s,rows:n}=e;if(0===n.length)return{e:0,s0:0};const o=1===s?Math.min(...n.map(e=>e.x)):Math.max(...n.map(e=>e.x)),r=Math.max(1,s*(o-t.x)-i),a=Math.max(...n.map(e=>Math.abs(e.y-t.y))),l=a/r;return{e:l,s0:Math.max(0,Math.min(1,(l-2)/4))}}(e),h=0===c.length?void 0:1===s?Math.min(...c.map(e=>e.x)):Math.max(...c.map(e=>e.x)),u=Ql(t,c.map(e=>e.y),s,h),m={x:t.x+u.x*i,y:t.y+u.y*i},f=Math.atan2(u.y,s*u.x),p=e=>n.some(t=>Math.hypot(e.x-t.x,e.y-t.y)<t.r)||o.some(t=>e.x>t.left-3&&e.x<t.right+3&&e.y>t.top-3&&e.y<t.bottom+3)||(r?.(e.x,e.y)??!1),g=80*Math.PI/180;let _;const w=e=>e.share??d+e.k*(1-d),y=e=>{const n=w(e),o=e.a0??f;if(0===n)return void 0===e.a0?c.map(t=>ac(m,u,t,l,e.late)):c.map(n=>rc(t,i,s,o,n,l,e.late));const r=o*(1-n),a=(()=>{if(_)return _;const e=c.map(e=>{const n=Math.max(-g,Math.min(g,Math.atan2(e.y-t.y,Math.max(1,s*(e.x-t.x)))));for(let o=0;o<=40;o++){const r=n*(1-o/40);if(!Jl(rc(t,i,s,r,e,l,0),12).some(p))return r}return 0});for(let t=e.length-2;t>=0;t--)e[t]>0&&(e[t]=Math.min(e[t],e[t+1]));for(let t=1;t<e.length;t++)e[t]<0&&(e[t]=Math.max(e[t],e[t-1]));return _=e,e})();return c.map((o,c)=>rc(t,i,s,r+n*(a[c]-r),o,l,e.late))},b=(e,t,i,s)=>({lines:new Map(c.map((e,i)=>[e.key,t[i]])),lay:e,share:w(e),a0:e.a0??f,crossings:i,hits:s});if(e.lay)return b(e.lay,y(e.lay),0,0);const v=a.map(e=>{const t=Jl(e,12);return{pts:t,box:cc(t)}});let x;for(let e=0;e<=10&&!(d>=1&&e>0);e++)for(let t=0;t<=10;t++){const i={k:e/10,late:t/10},s=y(i),n=s.map(e=>Jl(e,12)),o=n.filter(e=>e.some(p)).length;if(x&&0===x.crossings&&o>=x.hits)continue;const r=x?x.crossings:Number.POSITIVE_INFINITY;let a=0;e:for(let e=0;e<n.length&&!(e+1<n.length&&ic(n[e],n[e+1])&&++a>r);e++){const t=cc(n[e]);for(const i of v)if(dc(t,i.box)&&ic(n[e],i.pts)&&++a>r)break e}if(0===a&&0===o)return b(i,s,0,0);(!x||a<x.crossings||a===x.crossings&&o<x.hits)&&(x={lay:i,paths:s,crossings:a,hits:o})}return x?b(x.lay,x.paths,x.crossings,x.hits):b({k:0,late:0},y({k:0,late:0}),0,0)}function cc(e){let t=Number.POSITIVE_INFINITY,i=Number.POSITIVE_INFINITY,s=Number.NEGATIVE_INFINITY,n=Number.NEGATIVE_INFINITY;for(const o of e)o.x<t&&(t=o.x),o.x>s&&(s=o.x),o.y<i&&(i=o.y),o.y>n&&(n=o.y);return{l:t,t:i,r:s,b:n}}function dc(e,t){return e.l<=t.r&&t.l<=e.r&&e.t<=t.b&&t.t<=e.b}function hc(e,t){return e.isRest?e.name||Fe("list.rest",t):e.name}function uc(e,t="house"){return V`<ha-icon
    class="origin-icon"
    aria-hidden="true"
    .icon=${e.icons[t]??ra[t]}
    style="color:${e.colors[t]}"
  ></ha-icon>`}function mc(e){return e<=4?40:e<=7?34:28}function fc(e){if(void 0!==e.value)return e.min===e.max?e.value>=e.max?1:0:Math.max(0,Math.min(1,(e.value-e.min)/(e.max-e.min)))}function pc(e,t){if(void 0===e.value)return"";const i=t.states?.[e.entity],s=e.unit??i?.attributes?.unit_of_measurement;if(e.percent||"%"===s)return function(e,t){const i=new Intl.NumberFormat(Uo(t),{maximumFractionDigits:0}).format(Math.round(e)),s=Do(t?.locale?.language??t?.language);return`${i}${Oo.has(s)?" ":""}%`}(e.value,t);return er({entity_id:e.entity,state:String(e.value),attributes:{...i?.attributes??{},...s?{unit_of_measurement:s}:{}},last_changed:"",last_updated:""},t,"ha")}function gc(e,t,i,s){const n=function(e,t,i){if(e.label)return e.label;if("ring"===t)return Fe("list.charge_label",i);const s=i.states?.[e.entity]?.attributes?.friendly_name;return"string"==typeof s&&s?s:e.entity}(e,t,i);let o;return o=void 0===e.value?Fe("list.charge_unknown",i,{label:n}):e.stale&&void 0!==e.since?Fe("list.charge_stale",i,{label:n,value:pc(e,i),time:Go(e.since,i)}):Fe("list.charge",i,{label:n,value:pc(e,i)}),s?Fe("list.indicator_now",i,{text:o}):o}function _c(e,t){if(e.prefix)return e.prefix;const i=t.states?.[e.entity]?.attributes?.friendly_name;return"string"==typeof i&&i?i:e.entity}function wc(e,t,i){return e.filter(e=>e.entity).map(e=>{const s=`${_c(e,t)} ${er(t.states?.[e.entity],t,e.decimals)}`;return i?Fe("list.indicator_now",t,{text:s}):s})}function yc(e){return e.list.consumerFrame||e.consumers.some(e=>!0===e.frame)||!0===e.rest?.frame}function bc(e,t,i,s,n,o=[],r=!1,a){const l=t.list.enabled;if(!l&&(0===o.length||r))return H;const c=vc(e,t,o),d=l&&yc(t),h=!r&&t.list.solar&&t.list.solarFrame,u=l&&[...t.consumers.map(e=>e.indicators),t.rest?.indicators].some(e=>(e?.values?.length??0)>0);return V`
    <div
      class="list ${n?"stacked":""} ${u?"has-values":""} ${d||h?"framed":""}"
      style="--el-row-h:${mc(c)}px"
    >
      ${t.list.title?V`<p class="list-title">${t.list.title}</p>`:H}
      ${o.length>0&&!r?xc(o,t,i,s,n,a):H}
      ${l?function(e,t,i,s,n,o,r){return V`
      <div class=${o?"rows framed-block":"rows"}>
        ${n?uc(t):H}
        ${Zr(e.entries,e=>e.key,e=>kc(e,t,i,s,n,!1,r))}
      </div>
  `}(e,t,i,s,n,d,a):H}
    </div>
  `}function vc(e,t,i){return(t.list.enabled?e.entries.length:0)+i.length}function xc(e,t,i,s,n,o){return V`<div class=${t.list.solarFrame?"pv-rows framed-block":"pv-rows"}>
    ${n?uc(t,"solar"):H}
    ${Zr(e,e=>e.key,e=>kc(e,t,i,s,n,!0,o))}
  </div>`}function kc(e,t,i,s,n,o,r){const a=void 0!==t.energy,l=function(e,t){const i=e.indicators;return!i||t.energy&&!i.inEnergy?{}:i.slots}(e,t),{ring:c,bar_top:d,bar_bottom:h,fill:u}=l,m=function(e,t){if(!e.idle||t.energy||!e.indicators)return;const i=e.indicators.idleValue;if("power"===i)return;const s=e.indicators.slots[i];return void 0===s?.value?void 0:s}(e,t),f=e.indicators?.idleValue,p=e.powerUnknown?"—":Ko(e.w,i,t.power),g=m?pc(m,i):p,_=t.energy?e.isRest?t.energy.rest:t.energy.consumers[e.entity??""]??(o&&"single"===t.sources.solar.kind?t.energy.roles.solar:void 0):void 0,w=_&&_.tier>0?`warn${_.tier}`:"",y=e.isRest?"single"===t.sources.house.kind||e.indicators&&(!a||e.indicators.inEnergy)&&(Object.keys(e.indicators.slots).length>0||(e.indicators.values??[]).some(e=>Xo(i,e.entity)))?"rest":void 0:e.entity?o?`source:${e.key}`:`consumer:${e.key}`:void 0,b=t=>s(e.entity??"",t,y),v=Boolean(e.entity||y),x=o?t.list.solarFrame:t.list.consumerFrame||!0===e.frame,k=!o&&!x&&!0===e.highlight?.band&&yc(t),$=Object.entries(l).map(([e,t])=>gc(t,e,i,a)),S=e.indicators?.values??[],M=a&&S.length>0&&!1===e.indicators?.inEnergy,A=[`${hc(e,i)} ${p}`,...$,...M?[]:wc(S,i,a)].join(", "),E=[c&&gc(c,"ring",i,a),u&&gc(u,"fill",i,a)].filter(Boolean).join("\n"),z=u?fc(u)??0:0,C=c||u?V`<span
          class="swatch ${e.icon?"icon":"dot"} ${u?"filled":""} ${u?.stale?"stale":""}"
          style="color:${e.color};--el-fill:${(100*z).toFixed(1)}%"
          title=${E}
          @click=${b}
          >${c?function(e,t){const i=11.2,s=2*Math.PI*i,n=s*(fc(e)??0);return V`<svg
    class="charge-ring ${e.stale?"stale":""}"
    viewBox="0 0 24 24"
    aria-hidden="true"
    style="color:${e.color??t}"
  >
    <circle class="track" cx="12" cy="12" r=${i}></circle>
    ${n>0?j`<circle
          class="fill"
          cx="12"
          cy="12"
          r=${i}
          stroke-dasharray=${`${n.toFixed(2)} ${s.toFixed(2)}`}
          transform="rotate(-90 12 12)"
        ></circle>`:H}
  </svg>`}(c,e.color):H}${e.icon?V`<ha-icon .icon=${e.icon}></ha-icon>`:H}</span
        >`:e.icon?V`<ha-icon class="swatch icon" .icon=${e.icon} style="color:${e.color}"></ha-icon>`:V`<span class="swatch dot" style="color:${e.color}"></span>`,P=(t,s)=>t?V`<span
          class="bar ${"bar_top"===s?"top":"bottom"} ${t.stale?"stale":""}"
          style="--bar-color:${t.color??e.color};--bar-fill:${(100*(fc(t)??0)).toFixed(1)}%"
          title=${gc(t,s,i,a)}
          @click=${b}
        ></span>`:H,N=void 0!==r&&(o?r.solar:r.consumers),T=N?function(e,t,i,s){const n="inline"===e?46:100,o="inline"===e?14:9,r=e=>e.toFixed(1),a=(t?.shape.segments??[]).map(e=>{const t=e.map(([e,t])=>`${r(e*n)},${r(o-1-t*(o-2))}`).join(" "),i=e[0][0]*n,s=e.at(-1)[0]*n;return j`${e.length>1?j`<polygon class="hline-area" points=${`${r(i)},${o} ${t} ${r(s)},${o}`}></polygon>`:H}<polyline class="hline-line" points=${t}></polyline>`});return V`<span
    class="hline ${e} ${s?"":"inert"}"
    aria-hidden="true"
    title=${t?t.tip:H}
    style="color:${i}"
    @click=${s??H}
    ><svg viewBox="0 0 ${n} ${o}" preserveAspectRatio="none" aria-hidden="true">${a}</svg></span
  >`}(r.place,a?void 0:r.shape(e,o),e.color,v?b:void 0):H,W=N&&"below"===r.place;return V`
            <div
              class="row ${o?"pv":""} ${e.isRest?"rest":""} ${W?"hline-below":""} ${W&&e.indicators?.slots.bar_bottom?"hline-bar":""} ${c||u?"charge":""} ${m?.stale?"stale":""} ${e.highlight?.bold?"bold":""} ${e.highlight?.band?"band":""} ${S.length>0?"with-values":""} ${M?"values-hidden":""} ${S.length>0&&e.indicators?.slots.bar_bottom?"bar-bottom":""}"
              style=${[e.highlight?.band?`--el-row-color:${e.color}`:"",S.length>0?`--el-span:${Math.ceil(S.length/2)+1}`:"",x?`--el-frame:${e.color}`:""].filter(Boolean).join(";")}
              data-key=${e.key}
            >
              ${n?V`<span class="lane" aria-hidden="true"></span>`:H}${x||k?V`<span class="frame ${k?"plain":""}" aria-hidden="true"></span>`:H}
              ${C}
              <span class="name">${hc(e,i)}</span>
              <span
                class="row-value ${m?"soc":""} ${w}"
                title=${_?.note??""}
                style=${m&&f&&"fill"!==f&&m.color?`color:${m.color}`:""}
                >${N&&!W?T:H}${g}</span
              >
              ${e.entity||y?V`<button
                    class="row-hit"
                    title=${_?.note??""}
                    aria-label=${A}
                    @click=${b}
                  ></button>`:H}
              ${W?T:H}${P(d,"bar_top")}${P(h,"bar_bottom")}${function(e,t,i,s,n){const o=(e,t)=>{if(!e.entity)return H;const o=er(i.states?.[e.entity],i,e.decimals),r=`${_c(e,i)}: ${o}`;return V`<span
      class="xv ${t} ${n?"tappable":""}"
      title=${s?Fe("list.indicator_now",i,{text:r}):r}
      @click=${n??H}
      >${e.prefix?V`<span class="xv-prefix">${e.prefix}</span> `:H}<span
        class="xv-value"
        >${o}</span
      ></span
    >`},r=[];for(let i=0;i<e.length;i+=2)r.push(V`<div
      class="vline"
      style="--el-vl:${i/2+2}"
      aria-hidden=${t?"true":"false"}
    >${o(e[i],"left")}${e[i+1]?o(e[i+1],"right"):H}</div>`);return r}(S,M,i,a,v?b:void 0)}
            </div>
          `}class $c{constructor(){this.positions=new Map,this.targets=new Map}static top(e,t){return e.getBoundingClientRect().top-t.getBoundingClientRect().top}capture(e){if(this.positions.clear(),this.blockTop=void 0,!e)return;const t=e.querySelector(".rows");t&&(this.blockTop=$c.top(t,e));for(const t of e.querySelectorAll(".row")){const i=t.dataset.key;i&&this.positions.set(i,$c.top(t,e))}}play(e,t){if(!e)return;const i=t&&"function"==typeof Element.prototype.animate,s=new Set,n=e.querySelector(".rows"),o=n&&void 0!==this.blockTop?this.blockTop-$c.top(n,e):0,r=e.querySelector(".row")?.getBoundingClientRect().height||28,a=this.positions.size>0?o:Math.max(-r,Math.min(r,o));for(const t of e.querySelectorAll(".row")){const n=t.dataset.key;if(!n)continue;s.add(n);const o=this.positions.get(n),r=$c.top(t,e),l=$c.runningGlide(t);if(l&&this.targets.get(n)===r)continue;if(this.targets.set(n,r),void 0===o){if(i){t.animate([{opacity:0,transform:`translateY(${a}px)`},{opacity:1,transform:`translateY(${.45*a}px)`,offset:.33},{opacity:1,transform:"none"}],{duration:Mc,easing:"cubic-bezier(0.4, 0, 0.2, 1)"}).id=Sc}continue}const c=o-r;if(!c||!i)continue;l?.cancel();t.animate([{transform:`translateY(${c}px)`},{transform:"none"}],{duration:Mc,easing:"cubic-bezier(0.4, 0, 0.2, 1)"}).id=Sc}for(const e of[...this.targets.keys()])s.has(e)||this.targets.delete(e);this.positions.clear()}gliding(e){if(!e)return!1;for(const t of e.querySelectorAll(".row"))if($c.runningGlide(t))return!0;return!1}static runningGlide(e){if("function"==typeof e.getAnimations)return e.getAnimations().find(e=>e.id===Sc&&("running"===e.playState||"pending"===e.playState))}}const Sc="enerlens-glide",Mc=600;function Ac(e){return!Number.isFinite(e)||e<=0?1:Math.sqrt(Math.min(e,1))}function Ec(e,t){const i=Ac(e),s=e=>Math.round(1e3*e)/1e3;return{dot:s(t.dotSize/100*i),line:s(t.lineWidth/100*i)}}class zc{constructor(){this.last=new Map,this.asked=new Set}get values(){return this.last}observe(e,t){for(const i of t){const t=rr(e,i.entity);null!==t&&this.last.set(i.entity,i.invert?-t:t)}}missing(e,t){return t.map(e=>e.entity).filter(t=>!this.asked.has(t)&&!this.last.has(t)&&null===rr(e,t))}async prefill(e,t,i,s=5e3){if(0===i.length)return;for(const e of i)this.asked.add(e);const n=Date.now(),o=e.callWS({type:"history/history_during_period",start_time:new Date(n-864e6).toISOString(),end_time:new Date(n).toISOString(),entity_ids:[...i],minimal_response:!0,no_attributes:!0});let r;o.catch(()=>{});const a=new Promise((e,t)=>{r=setTimeout(()=>t(new Error("EnerLens: PV history timed out")),s)});let l;try{l=await Promise.race([o,a])}finally{void 0!==r&&clearTimeout(r)}if(null!==l&&"object"==typeof l)for(const s of i){const i=l[s];if(!Array.isArray(i))continue;const n=e.states[s];let o;for(const t of i){if("string"!=typeof t.s)continue;const i=rr({...e,states:{[s]:{...n,entity_id:s,state:t.s}}},s),r="number"==typeof t.lc?t.lc:t.lu;null!==i&&"number"==typeof r&&((!o||r>o.t)&&(o={w:i,t:r}))}const r=!0===t.find(e=>e.entity===s)?.invert;o&&!this.last.has(s)&&this.last.set(s,r?-o.w:o.w)}}}const Cc=o`
  :host {
    /* One size for all four nodes (REQ K-14): 2 × NODE_R viewBox units at the
       measured scale, plus 11 px so the ring inside the house keeps its stroke
       at small sizes; never below 70 px, where the figure stops being legible. */
    --el-node-size: max(70px, calc(112px * var(--el-scale, 1) + 11px));
    --el-value-size: clamp(12px, calc(13px * var(--el-scale, 1)), 15px);
    /* 12 px matches power-flow-card-plus, whose labels this sits next to on
       many dashboards. Fixed rather than scaled: the original does not scale
       either, and text below a circle has no reason to shrink with it. */
    --el-label-size: 12px;
    --el-list-size: 12px;
    --el-line: var(--divider-color, rgba(127, 127, 127, 0.3));
    /* The free rest of the PV ring under "% kWp" (PV-5): fainter than a line. */
    --el-pv-free: rgba(127, 127, 127, 0.22);
    /* Grid outage (REQ NS-4, NS-5). A theme that defines --error-color wins;
       only the fallback differs per scheme, because the default dark red
       disappears on a dark ground. */
    --el-error: var(--error-color, #db4437);
    /* Energy figures with gaps filled in (REQ EM-11): a muted grey-blue for a
       few, amber for many. Red stays the outage's. Not HA's --warning-color:
       as text on white it has too little contrast (ENT-18). */
    --el-warn1: #5a7896;
    --el-warn2: #b26a00;
    /*
     * The charge level fills the battery node with its colour at this opacity.
     * Alpha always blends towards the ground, and that does not behave the
     * same on both: on white the green comes out a pale tint that reads as
     * green at once, on near-black a murky olive that reads as "slightly less
     * black". Measured on the green of a full battery, 22 % over white gives a
     * colourfulness of 30, over the dark card only 28 - while the text on top
     * of it has contrast to spare. So the dark ground gets more of the colour.
     * Measured on the fill of a battery at 94 %, rgb(89,167,69): 22 % over the
     * dark card gives a colourfulness of 19 against 22 over white, and at 60 %
     * it is 57 - with the text on top at contrast 4.5, exactly the floor the
     * guidelines set. This is the end of the road: anything brighter buys
     * colour by making the figures on the fill harder to read, and would have
     * to come from lightening the fill colour itself instead.
     */
    --el-soc-alpha: 0.22;
    display: block;
  }

  @media (prefers-color-scheme: dark) {
    :host {
      --el-error: var(--error-color, #f2645a);
      --el-warn1: #93abc4;
      --el-warn2: #ffb300;
      --el-soc-alpha: 0.6;
    }
  }

  /**
   * A ground of the card's own (REQ P-12).
   *
   * Set on :host, so it reaches this card and nothing else - the dashboard
   * around it keeps the theme it has. What is overridden are the few Home
   * Assistant variables the card actually paints with; the flow colours are
   * left alone, because they name a source and have to stay recognisable on
   * either ground.
   *
   * The values are Home Assistant's own defaults for the two schemes, not a
   * palette of ours: a card that forces dark should look like a dark HA card.
   * A custom theme's idea of dark cannot be read from CSS, so this gives the
   * default one - which is the honest limit of forcing it.
   */
  :host([data-appearance="dark"]),
  :host([data-appearance="light"]) {
    background: var(--card-background-color);
    border-radius: var(--ha-card-border-radius, 12px);
    /* The card never set a colour of its own - it inherited the page's, which
       is the theme's. Forced onto the other ground that would be dark text on
       a dark card for everything that does not name a variable. */
    color: var(--primary-text-color);
  }

  :host([data-appearance="dark"]) {
    color-scheme: dark;
    --ha-card-background: #1d1e21;
    --card-background-color: #1d1e21;
    --secondary-background-color: #282a2e;
    --primary-text-color: #e3e3e3;
    --secondary-text-color: #9b9b9b;
    --ha-card-header-color: #e3e3e3;
    --divider-color: rgba(225, 225, 225, 0.12);
    --ha-card-border-color: rgba(225, 225, 225, 0.12);
    --el-error: var(--error-color, #f2645a);
    --el-warn1: #93abc4;
    --el-warn2: #ffb300;
    --el-soc-alpha: 0.6;
  }

  :host([data-appearance="light"]) {
    color-scheme: light;
    --ha-card-background: #ffffff;
    --card-background-color: #ffffff;
    --secondary-background-color: #f2f4f7;
    --primary-text-color: #212121;
    --secondary-text-color: #727272;
    --ha-card-header-color: #212121;
    --divider-color: rgba(0, 0, 0, 0.12);
    --ha-card-border-color: rgba(0, 0, 0, 0.12);
    --el-error: var(--error-color, #db4437);
    --el-warn1: #5a7896;
    --el-warn2: #b26a00;
    --el-soc-alpha: 0.22;
  }

  /* Only rendered while the grid is gone, so it costs no height otherwise. */
  .outage-banner {
    display: flex;
    align-items: center;
    gap: 8px;
    /* The header has no bottom padding and the body only 4 px of top padding,
       so without a top margin the strip touches the mode chips. */
    margin: 10px 16px 6px;
    padding: 6px 10px;
    border-radius: 9px;
    background: var(--el-error);
    /* HA's on-primary colour: white in both schemes, and it stays readable on
       the lightened dark-mode red, which white on its own would not. */
    color: var(--text-primary-color, #fff);
    font-size: 13px;
    font-weight: 600;
  }

  /* Same strip as the outage one, in neutral colours: a note, not an alarm. */
  .example-banner {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 10px 16px 6px;
    padding: 6px 10px;
    border-radius: 9px;
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.15));
    color: var(--primary-text-color);
    font-size: 13px;
  }

  .example-banner ha-icon,
  .outage-banner ha-icon {
    --mdc-icon-size: 18px;
    display: flex;
  }

  ha-card {
    /* Labels sit outside the drawing, so nothing may be clipped. */
    overflow: visible;
  }

  /* Header, drawing, fans and lists as one block (REQ AN-7). Without a width
     it spans the card; with one (an inline max-width) it stands in the
     middle, or to one side. The card's ground stays the full width. */
  .content {
    margin-inline: auto;
  }

  .content.align-left {
    margin-inline: 0 auto;
  }

  .content.align-right {
    margin-inline: auto 0;
  }

  /* Overlay for the fan: spans the whole card body so it can reach from the
     house node into the list. Never takes clicks - the rows underneath do. */
  svg.fan {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: visible;
  }

  .fan-line {
    /* 2 px at full node size, like the connections (K-12, sizing.ts); the
       fan's own factor holds a scaled ancestor too, see _layer(). */
    stroke-width: calc(2px * var(--el-fan-k, var(--el-line-k, 1)));
    /* --el-fade: a row still fading in brings its line along. */
    opacity: calc(0.45 * var(--el-fade, 1));
    fill: none;
  }

  /* A row with nothing flowing keeps its line in the neutral shade of the
     inactive connections; "dim" fades it further (L-13, P-9). */
  .fan-line.inactive-show,
  .fan-line.inactive-dim {
    stroke: var(--el-line);
  }

  .fan-line.inactive-dim {
    opacity: calc(0.2 * var(--el-fade, 1));
  }

  /* Title left, mode chips right. Below about 400 px the chips drop onto their
     own line rather than squeezing the title (REQ V-2). */
  .header {
    /* Above the body that follows: the tap areas of the last row of quick
       buttons reach a few pixels below the header (QB-14). */
    position: relative;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px 12px;
    padding: 12px 16px 0;
  }

  .title {
    font-size: 20px;
    font-weight: 400;
    letter-spacing: -0.012em;
    color: var(--ha-card-header-color, var(--primary-text-color));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Mode chips and the list filter share one row at the right of the header.
     Too many for one row - expanded quick buttons (QB-11) - they wrap, a whole
     quick button at a time, and stay on the right. */
  .controls {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: 8px;
    flex: 0 1 auto;
    min-width: 0;
    margin-left: auto;
  }

  /* --- Expanded quick buttons (REQ QB-9, QB-10, QB-14) ------------------- */

  /* A quick button never breaks apart - unless it alone is wider than the
     card (QB-14, B). */
  .quick-group {
    display: inline-flex;
    flex-wrap: wrap;
    flex: none;
    max-width: 100%;
    align-items: stretch;
  }

  .quick-option {
    position: relative;
    font: inherit;
    font-size: 12px;
    line-height: 1;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    background: none;
    border: none;
    color: var(--secondary-text-color);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    --mdc-icon-size: 18px;
  }

  /* The tap area of a segment is 36 px whatever is drawn (I-3, QB-14): the
     bar's own border is no target, so the segment reaches past it. */
  .controls:not(.qs-single) .quick-option::after {
    content: "";
    position: absolute;
    inset: -1px 0;
  }

  /* Inside, so a segment's rounding cannot cut it off (QB-14). */
  .quick-option:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -3px;
  }

  /* Segment buttons: one bar per quick button, the chosen value filled.
     36 px tall, the segments touch (QB-9, QB-14). */
  .controls:not(.qs-single) .quick-group {
    border: 1px solid var(--primary-color);
    border-radius: 18px;
  }
  .controls:not(.qs-single) .quick-option {
    min-height: 34px;
    padding: 0 11px;
  }
  .controls:not(.qs-single) .quick-option + .quick-option {
    border-left: 1px solid var(--primary-color);
  }
  .controls:not(.qs-single) .quick-option:first-child {
    border-radius: 17px 0 0 17px;
  }
  .controls:not(.qs-single) .quick-option:last-child {
    border-radius: 0 17px 17px 0;
  }
  .controls:not(.qs-single) .quick-option.selected {
    background: var(--primary-color);
    color: var(--text-primary-color, #fff);
  }

  /* Compact: 28 px, the same type; the tap area stays 36 px (I-3, QB-14):
     every target reaches 4 px beyond what is drawn, rows 10 px apart. */
  .controls.qs-segment-compact {
    row-gap: 10px;
  }
  .controls.qs-segment-compact .quick-option {
    min-height: 26px;
    padding: 0 8px;
  }
  .controls.qs-segment-compact .quick-option:first-child {
    border-radius: 13px 0 0 13px;
  }
  .controls.qs-segment-compact .quick-option:last-child {
    border-radius: 0 13px 13px 0;
  }
  .controls.qs-segment-compact .mode-chip {
    min-height: 28px;
    padding: 0 10px;
  }
  .controls.qs-segment-compact .filter-toggle {
    width: 28px;
    height: 28px;
  }
  .controls.qs-segment-compact .quick-option::after,
  .controls.qs-segment-compact .mode-chip::after,
  .controls.qs-segment-compact .filter-toggle::after {
    content: "";
    position: absolute;
    /* From the padding box: 26 px inside the border, 36 px with this. */
    inset: -5px 0;
  }
  .controls.qs-segment-compact .mode-chip,
  .controls.qs-segment-compact .filter-toggle {
    position: relative;
  }

  /* Single buttons: each value round on its own, a thin frame around the
     quick button (QB-9). */
  .controls.qs-single .quick-group {
    gap: 4px;
    padding: 3px;
    border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.3));
    border-radius: 22px;
  }
  .controls.qs-single .quick-option {
    min-height: 36px;
    min-width: 36px;
    padding: 0 12px;
    border-radius: 18px;
    border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.3));
  }
  .controls.qs-single .quick-option.selected {
    border-color: var(--primary-color);
    color: var(--primary-color);
  }

  /* A period shown: the energy quick button in the theme's accent colour,
     folded the chip, unfolded the chosen period - "Watt" and the frame stay
     blue (QB-15, Markus 01.11.2026: "wir nehmen 1b"). A late start keeps its
     amber. */
  .controls.energy-accent .energy-chip:not(.pv-scale-chip):not(.late),
  .controls.energy-accent
    .quick-group[data-quick="energy_periods"]
    .quick-option.selected:not(.late) {
    background: var(--accent-color, #ff9800);
    /* A single button - the folded chip, a value in the single style - keeps
       the blue edge of its neighbours rather than turning orange all over
       (QB-15, Markus 01.11.2026: "die Einzelbutton sollen einen bekommen").
       In a segment see below. */
    border-color: var(--primary-color);
    /* Dark, not the theme's white: white on orange reads at 2.2:1, dark at
       about 9:1 (review; Markus 01.11.2026: "dunkel ist besser"). */
    color: rgba(0, 0, 0, 0.87);
  }
  /* A late start among them: amber framed, not filled - filled it looked
     just like the accent (review, EM-9). */
  /* In a segment the group draws the frame: the chosen value's separator to
     its left neighbour stays orange, as it was (QB-15, Markus' pick on dev2). */
  .controls.energy-accent:not(.qs-single)
    .quick-group[data-quick="energy_periods"]
    .quick-option.selected:not(.late) {
    border-color: var(--accent-color, #ff9800);
  }

  .controls.energy-accent:not(.qs-single)
    .quick-group[data-quick="energy_periods"]
    .quick-option.late.selected {
    background: none;
    color: var(--el-warn2);
    box-shadow: inset 0 0 0 2px var(--el-warn2);
  }

  /* Counted from a late start: amber, the date only in the tooltip (EM-9, QB-14). */
  .quick-option.late {
    color: var(--el-warn2);
  }
  .controls:not(.qs-single) .quick-option.late.selected {
    background: var(--el-warn2);
    color: var(--text-primary-color, #fff);
  }
  .controls.qs-single .quick-option.late {
    color: var(--el-warn2);
  }
  .controls.qs-single .quick-option.late.selected {
    border-color: var(--el-warn2);
  }

  /* The smoothing in an energy period: all grey, the remembered value
     filled light grey, nothing to tap (QB-5, QB-14, A). */
  .controls .quick-group.off,
  .controls .quick-group.off .quick-option + .quick-option {
    border-color: var(--divider-color, rgba(127, 127, 127, 0.3));
  }
  .quick-group.off .quick-option {
    color: var(--disabled-text-color, var(--secondary-text-color));
    cursor: default;
  }
  .quick-group.off .quick-option.selected {
    background: var(--divider-color, rgba(127, 127, 127, 0.3));
    border-color: var(--divider-color, rgba(127, 127, 127, 0.3));
    color: var(--secondary-text-color);
  }

  /* A round chip: same height and border as the mode chip beside it. */
  .filter-toggle {
    font: inherit;
    width: 36px;
    height: 36px;
    padding: 0;
    border-radius: 50%;
    border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.3));
    background: none;
    color: var(--secondary-text-color);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    --mdc-icon-size: 18px;
  }

  .filter-toggle.on {
    border-color: var(--primary-color);
    color: var(--primary-color);
  }

  .filter-toggle:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }

  /* The cache button while it clears, for the whole page (QB-16). */
  .cache-reset:disabled {
    opacity: 0.5;
    cursor: default;
  }

  /* One chip for the view mode (REQ V-2, issue #20). All labels share one
     grid cell, so the chip keeps the width of the longest one. */
  .mode-chip {
    font: inherit;
    font-size: 12px;
    line-height: 1;
    /* 36 px so the chip stays reachable on a phone (REQ I-3). */
    min-height: 36px;
    padding: 0 12px;
    border-radius: 999px;
    /* Blue in every mode, "Jetzt" included (Markus, 19.10.2026): the chip
       always shows a chosen view, the label says which. */
    border: 1px solid var(--primary-color);
    background: none;
    color: var(--primary-color);
    cursor: pointer;
    font-variant-numeric: tabular-nums;
    display: inline-grid;
    align-items: center;
    justify-items: center;
  }

  .mode-label {
    grid-area: 1 / 1;
    visibility: hidden;
    white-space: nowrap;
  }

  .mode-label.active {
    visibility: visible;
  }

  /* Energy mode (REQ EM-5, EM-6, EM-11). An inside field keeps its room
     unseen, so switching to a period never moves anything. */
  .node.extras-hidden .extra-inside {
    visibility: hidden;
  }

  /* Two figures and an arrow each take the width one figure had: a month's
     "↓ 228,8 kWh" touched the rim of a phone-sized node at full size. */
  .node .value.figure {
    display: flex;
    align-items: center;
    gap: 0.2em;
    font-size: calc(var(--el-value-size) * 0.85);
    white-space: nowrap;
  }

  .node .value.figure .arrow {
    width: 1.2em;
    height: 0.8em;
    flex: none;
    align-self: center;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .node .value.figure .arrow.diagonal {
    width: 1em;
    height: 1em;
    margin-block: -0.1em;
  }

  .node .value.figure .arrow.vertical {
    width: 0.8em;
    height: 1.2em;
    /* Taller than the line: let it hang over rather than push the line apart. */
    margin-block: -0.2em;
  }

  .node .value.warn1,
  .row-value.warn1,
  .row.rest .row-value.warn1 {
    color: var(--el-warn1);
  }

  .node .value.warn2,
  .row-value.warn2,
  .row.rest .row-value.warn2 {
    color: var(--el-warn2);
  }

  /* Counted from a late start (REQ EM-9): amber, like a figure with gaps. */
  .energy-chip.late,
  .mode-note.late {
    border-color: var(--el-warn2);
    color: var(--el-warn2);
  }

  /* Averages have no meaning for a period's energy (EM-2). */
  /* Room for the quick button while the statistics are checked (QB-8). */
  .energy-chip.waiting {
    visibility: hidden;
  }
  .mode-chip[aria-disabled="true"] {
    border-color: var(--divider-color, rgba(127, 127, 127, 0.3));
    color: var(--disabled-text-color, var(--secondary-text-color));
    opacity: 0.6;
    cursor: default;
  }

  .mode-chip:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }

  /* Shown when the selector is hidden but a mean is active (REQ V-3). */
  .mode-note {
    font-size: 12px;
    color: var(--secondary-text-color);
    font-variant-numeric: tabular-nums;
  }


  .body {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 20px;
    padding: 4px 16px 16px;
  }

  /* Beside the cross the battery label is the lowest thing on the card, and it
     hangs 15 px below the cross box - the 16 px of padding left one pixel of
     air, so the text sat on the card's edge. Stacked, the list is last and
     needs no extra room. */
  .body:not(.stacked) {
    padding-bottom: 26px;
  }

  /* Flex bases decide when the list wraps below the cross. Home Assistant caps
     a section column at roughly 500 px, leaving ~460 px of content - so the two
     bases plus the gap have to stay under that, or the list never sits beside
     the cross in a sections view (REQ L-1). */
  .body.stacked .cross {
    max-width: 400px;
  }

  /* Without a list the cross is the card. Left at its "beside the list" size
     it sat small and pushed against the left edge, which reads as a mistake -
     so it gets the same room and the same middle it has with the list below
     it (REQ L-1). */
  .body.no-list {
    justify-content: center;
  }
  .body.no-list .cross {
    max-width: 400px;
  }

  .cross {
    /* The cross comes first: it takes free width until its cap, only then does
       the list widen. Beside the list the cap is 320 px but never more than
       52 % of the card, so the list keeps enough of the other half for the fan
       lines to run a straight stretch (L-13). It never goes below 225 px - if
       that does not fit next to the list, the list wraps below, and the cross
       alone in its row may grow to the full 400 px again. */
    flex: 99 0 225px;
    min-width: 225px;
    max-width: min(320px, 52%);
    /* Room for the labels, which reach beyond the drawing, and for the large
       nodes, which overhang the viewBox by a few units. Above PV and below the
       battery it follows the configured label lines (REQ Z-8, cross.ts). */
    padding: var(--el-pad-top, 26px) 8px var(--el-pad-bottom, 28px);
  }

  /* Positioning context for the nodes: exactly the area the SVG covers. */
  .plot {
    position: relative;
  }

  svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }

  /* Segments animate their length and position, so a consumer's slice grows or
     shrinks into place rather than snapping (REQ R-4). */
  /* The ring stands in for the border and is centred on it: its box reaches
     the 2 px border plus half the 11 px stroke beyond the padding edge, so the
     stroke's middle lies on the contour (K-14). Below the icon and figure
     (z-index), above the node's background. */
  .node .ring {
    position: absolute;
    left: -7.5px;
    top: -7.5px;
    /* Explicit size, not derived from the insets: an SVG is a replaced element,
       and WebKit gives an absolutely positioned one its intrinsic 300 x 150
       instead of stretching it between left and right - the ring then sat off
       to the lower right and too large on iOS while Chromium looked fine. */
    width: calc(100% + 15px);
    height: calc(100% + 15px);
    z-index: 0;
    pointer-events: none;
    overflow: visible;
  }

  .ring-seg {
    fill: none;
    /* stroke-width is set per render in viewBox units (ringGeometry). */
    stroke-linecap: butt;
    /* Not animated in CSS: RingAnimator moves the segments, all from one progress,
       so their gaps cannot drift apart (R-4). */
  }

  /* ring.animation: fade - a place takes on its new consumer's colour over the
     ring's glide (RING_GLIDE_MS), ease-out like the spring that moves it. Only
     the colour: geometry stays with RingAnimator. The class is only there while
     the card moves (P-7), so it may outrank the reduced-motion rule below -
     flow.animation: on means the ring moves under reduced motion too. */
  .ring.fade .ring-seg {
    transition: stroke 1.5s ease-out !important;
  }

  .link {
    fill: none;
    stroke: var(--el-line);
    /* 3 px at full node size, grown with the card and the configured
       line_width - --el-line-k comes from sizing.ts (K-12). */
    stroke-width: calc(3px * var(--el-line-k, 1) / var(--el-scale, 1));
    stroke-linecap: round;
  }

  /* Dimmed so the dots stand out - but not so far that the hue disappears.
     At 0.55 the colour washed out to grey on a dark background, where the line
     blends into the card instead of the page. */
  /* Connections without flow, per flow.inactive_lines (REQ P-9). "hide" never
     reaches the stylesheet - those paths are not rendered at all. */
  .link.inactive-dim {
    opacity: 0.25;
  }

  .link.active {
    /* A design may dim the line so its spur has something to stand out
       against; without one this is the 0.8 of P-5. */
    opacity: var(--el-link-opacity, 0.8);
  }

  /* No CSS radius here: dots.ts sets the r attribute from the measured scale.
     The CSS geometry property with calc() is unreliable in WebKit and would
     leave the dots tiny or invisible on iOS (REQ K-12). */

  /* One node: icon, value, label - a fixed-size box centred on its coordinate. */
  .node {
    position: absolute;
    transform: translate(-50%, -50%);
    width: var(--el-node-size);
    height: var(--el-node-size);
    border-radius: 50%;
    background: var(--ha-card-background, var(--card-background-color, #fff));
    border: 2px solid var(--el-line);
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
    /* Not for the eye: when card-mod or a theme changes the fill after the
       card has drawn, the end of this transition tells the card to measure
       whether the lines now show through (REQ K-16). On an outline that is
       never drawn, following the fill - a transition on the fill itself would
       let the measurement read the old colour while it runs. */
    outline: 0 none;
    outline-color: var(--ha-card-background, var(--card-background-color, #fff));
    transition: outline-color 1ms;
  }

  /* Fill level rises from the bottom with the state of charge (REQ K-5).
     The clip is what makes it read as a filled circle: without it the
     rectangle juts out past the rim and looks like a plinth. The node itself
     cannot clip, because the label sits outside it. */
  .node .fill-clip {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    overflow: hidden;
    pointer-events: none;
  }

  .node .fill {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    opacity: var(--el-soc-alpha, 0.22);
    transition: height 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  }

  /* Two tap targets on the battery: charge above, power below. Rectangles that
     reach past the circle, because the visible shape is too small for 44 px on
     a phone (REQ I-2, I-3, ENT-5). */
  .hit {
    position: absolute;
    /* Above icon and figure, which sit at z-index 1 to clear the ring. Without
       this a tap in the middle of a node landed on the figure, not the button
       - the node "mostly" did not open its history. */
    z-index: 2;
    left: 50%;
    transform: translateX(-50%);
    width: max(44px, 100%);
    min-height: 44px;
    background: none;
    border: 0;
    padding: 0;
    margin: 0;
    cursor: pointer;
    border-radius: 8px;
  }

  .hit.upper {
    bottom: 50%;
    top: -22px;
  }

  .hit.lower {
    top: 50%;
    bottom: -22px;
  }

  .hit:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }

  .node > ha-icon,
  .node > .value {
    position: relative;
    z-index: 1;
  }

  .node ha-icon {
    --mdc-icon-size: calc(var(--el-node-size) * 0.3);
    display: flex;
    color: var(--el-line);
  }

  .node .value {
    font-size: var(--el-value-size);
    font-weight: 500;
    line-height: 1.1;
    /* Numbers stay in the theme text colour - the state colours would not reach
       the required contrast as text (REQ C-5, ENT-18). */
    color: var(--primary-text-color);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .node .value.unavailable {
    color: var(--secondary-text-color);
  }

  /* Grid outage: dashed contour, and figure plus label in the error colour.
     The exception to C-5 (figures stay in the text colour) is deliberate -
     here the colour is the message, not decoration (REQ NS-4). */
  .node.outage {
    border-style: dashed;
  }

  .node.outage .value,
  .node.outage .label {
    color: var(--el-error);
  }

  /* A big X over the symbol. Explicit width/height on the SVG, because WebKit
     gives an absolutely positioned one an intrinsic 300 × 150 otherwise - the
     same trap the consumer ring fell into. 116 % lets the arms overhang the
     glyph slightly while staying clear of the figure below. */
  .node .icon-cross {
    position: relative;
    display: flex;
    z-index: 1;
  }

  .node .icon-cross svg {
    position: absolute;
    left: -8%;
    top: -8%;
    width: 116%;
    height: 116%;
    overflow: visible;
    fill: none;
    stroke: var(--el-error);
    stroke-width: 2.6;
    stroke-linecap: round;
  }

  /* Label sits outside the circle: above for solar, below for the others. */
  /* Two lines instead of one long one, and never wider than about one and a
     half circles - otherwise the text reaches into the neighbouring node. */
  .label {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    font-size: var(--el-label-size);
    line-height: 1.25;
    /* Primary text, like the figures - grey labels looked like a second font
       next to the state word. */
    color: var(--primary-text-color);
    text-align: center;
    /* Wide enough for the longest state word ("Einspeisung"). Words are never
       broken apart - a hyphen-less split reads as gibberish. Long consumer
       names are cut with an ellipsis instead. */
    max-width: min(150px, calc(var(--el-node-size) * 2));
    overflow-wrap: normal;
  }

  .label-state {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .label-name {
    white-space: nowrap;
  }

  /* 10 px clears the house ring, which reaches 5.5 px beyond the contour; the
     same distance everywhere keeps the labels of one row aligned. */
  /* Outside: the upper row's labels above, all others below (AN-5). */
  .node.label-above .label {
    bottom: calc(100% + 10px);
  }

  .node:not(.label-above) .label {
    top: calc(100% + 10px);
  }

  /* Triangles: the middle node's label lies on the lines below it - on a ground of the
     card's own colour, so it stays readable, transparent card or not (AN-5). */
  .node.label-ground .label {
    background: var(--ha-card-background, var(--card-background-color, #fff));
    border-radius: 4px;
    padding: 0 4px;
    z-index: 2;
  }

  /* The triangle is tall - 1.4 times its width: never wider than 320 px, below
     the list too, or it takes a phone's whole screen (24.10.2026). */
  .body.layout-triangle .cross,
  .body.layout-triangle.stacked .cross,
  .body.layout-triangle.no-list .cross,
  .body.layout-triangle-battery .cross,
  .body.layout-triangle-battery.stacked .cross,
  .body.layout-triangle-battery.no-list .cross {
    max-width: min(320px, 100%);
  }

  .label .derived {
    opacity: 0.7;
  }

  /* Extra values (REQ Z-2, Z-3). Colour, size and weight come inline per field;
     figures line up like the node values. */
  .extra {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .node > .extra-inside {
    position: relative;
    z-index: 1;
    line-height: 1.1;
  }

  /* The prefix gives way first, the value only when it is too long on its own -
     a timestamp or a text sensor can be any length (REQ Z-3). A target of its
     own, at least 24 px either way (REQ Z-7, I-3). */
  .extra-label {
    display: flex;
    align-items: center;
    justify-content: center;
    max-width: 100%;
    min-width: 24px;
    min-height: 24px;
    padding: 0;
    margin: 0;
    border: 0;
    background: none;
    font-family: inherit;
    line-height: 1.25;
    cursor: pointer;
    border-radius: 6px;
  }

  .extra-label:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 1px;
  }

  /* Under grid and house a label must not run into the battery circle, past the
     card's edge or into the fan lines beside the house (REQ Z-3, Z-8). The room
     on either side of the node's centre: s px per viewBox unit, the nodes 58
     units from the plot's edge and 142 from the battery's centre. A label
     wider than the narrower side leans towards the wider one instead of being
     cut - centred while it fits, never past either limit. */
  .node.grid .label {
    --el-room-l: calc(58px * var(--el-scale, 1) + 16px);
    --el-room-r: calc(142px * var(--el-scale, 1) - var(--el-node-size) / 2 - 8px);
  }

  .node.house .label {
    --el-room-l: calc(142px * var(--el-scale, 1) - var(--el-node-size) / 2 - 8px);
    --el-room-r: calc(58px * var(--el-scale, 1) + 8px);
  }

  /* Without a battery there is no circle below the middle: the two labels may
     reach to the middle between grid and house, with 8 px between them. */
  .cross.no-battery .node.grid .label {
    --el-room-r: calc(142px * var(--el-scale, 1) - 4px);
  }

  .cross.no-battery .node.house .label {
    --el-room-l: calc(142px * var(--el-scale, 1) - 4px);
  }

  .node.grid .label,
  .node.house .label {
    max-width: min(150px, calc(var(--el-node-size) * 2), calc(var(--el-room-l) + var(--el-room-r)));
    transform: translateX(
      min(max(-50%, calc(-1 * var(--el-room-l))), calc(var(--el-room-r) - 100%))
    );
  }

  .extra-prefix {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-inline-end: 0.3em;
  }

  /* The prefix shrinks to nothing, its gap does not: leave the value room for it. */
  .extra-prefix + .extra-value {
    max-width: calc(100% - 0.3em);
  }

  .extra-value {
    flex: 0 0 auto;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Beside the house node on a wide card, underneath it on a narrow one.
     The flex basis is the switch: below roughly 500 px of content the list
     wraps to its own line (REQ L-1). */
  .list {
    flex: 1 1 150px;
    min-width: 145px;
    align-self: center;
    /*
     * The mark grows with the room a row has (REQ L-9, L-15). A short list
     * spaces its rows 40 px apart and an 18 px icon looked lost in that; a
     * long one is down to 28 px and has none to spare. Tied to the pitch it
     * follows by itself, and the bounds keep both ends honest: never smaller
     * than the 18 px it always was - a long list must not get worse - and
     * never so large that it outgrows the row it sits in. At 40 px pitch this
     * gives 24 px, at 34 px about 20 px, at 28 px the old 18 px.
     */
    --el-swatch: clamp(18px, calc(var(--el-row-h, 34px) * 0.6), 26px);
  }

  /* Level with the house when the room above and below the cross differs (REQ L-1, Z-8). */
  .body:not(.stacked) .list {
    margin-top: var(--el-list-mt, 0px);
    margin-bottom: var(--el-list-mb, 0px);
  }


  /* Beside the cross the rows are only as wide as the longest name and the
     widest figure need, and sit at the list's right edge - everything between
     the house and the rows is line, which is what makes the movement readable
     (L-13). The list itself takes what the cross leaves over (grow 1 against
     99), so on a narrow card the cross keeps its size and the names get the
     ellipsis. Wrapped below the cross the list keeps its flex basis, so a wider
     card can bring it back up. No cap on its share: up to 01.11.2026 it was
     held to 55 % of the body, which on cards above about 820 px (cross 320 px
     plus its padding and the gap: the cap bit at 0.45 x body > 356 px) left an empty
     strip at the right, the rows out of line with the quick buttons (L-13,
     issue #33). Who wants it tighter limits the content (AN-7). */
  .list:not(.stacked) {
    flex: 1 1 145px;
  }

  /* Beside the drawing the blocks share one column, as wide as the widest
     row of both and pushed to the right: PV rows and consumers then have
     their marks, names and values one below the other (PV-7). A grid, not a
     block per row width - and only the width: the blocks keep their heights
     and their gap, the vertical placement (L-17) is untouched. */
  .list:not(.stacked) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, max-content);
  }

  .list:not(.stacked) > * {
    grid-column: 2;
  }

  /* The title keeps the whole width, as before, and does not widen the rows'
     column: an item spanning a flexible track does not size the others. */
  .list:not(.stacked) > .list-title {
    grid-column: 1 / -1;
  }

  .list:not(.stacked) .rows,
  .list:not(.stacked) .pv-rows {
    min-width: 0;
  }

  .list-title {
    margin: 0 0 2px;
    font-size: 11px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--secondary-text-color);
  }

  /* No rules between rows: the swatches group the list well enough and
     separators only add height. Rows are 34 px, but the tap target below
     stretches past them to keep 44 px of reachable height (REQ I-3, L-9). */
  .row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 6px;
    /* Set per list from the row count, see rowHeight() in render/list.ts. */
    min-height: var(--el-row-h, 34px);
    font-size: var(--el-list-size);
    font-variant-numeric: tabular-nums;
  }

  /* One slot of the same width whether it holds the dot or an icon, so lanes
     and names line up across rows that differ (seen on the reference
     dashboard). */
  .row .swatch {
    flex: none;
    width: var(--el-swatch);
    height: var(--el-swatch);
    display: flex;
    align-items: center;
    justify-content: center;
    --mdc-icon-size: var(--el-swatch);
  }

  /* The plain colour mark of a row without an icon. A share of the slot, so it
     keeps its proportion to the icons it stands among. */
  .row .swatch.dot::after {
    content: "";
    width: calc(var(--el-swatch) * 0.56);
    height: calc(var(--el-swatch) * 0.56);
    border-radius: 50%;
    background: currentColor;
  }

  /* Extra values on the mark (REQ L-15, L-20): a thin ring around it, and/or
     the mark filling from below. Above the row's target so its tooltip shows;
     a tap on it opens the same window as the row. */
  .row.charge .swatch {
    position: relative;
    z-index: 1;
    cursor: pointer;
  }

  /* The fill of a plain mark: an outline, filled from below. */
  .swatch.dot.filled::after {
    box-sizing: border-box;
    border: 1.5px solid currentColor;
    background: linear-gradient(to top, currentColor var(--el-fill), transparent var(--el-fill));
  }

  /* The fill of an icon: a tank behind it (L-20, variant D chosen by Markus
     29.10.2026). The icon stays in full colour; a rounded field behind it
     fills from below - a faint copy of a thin icon was hard to read. */
  .swatch.icon.filled::before,
  .swatch.icon.filled::after {
    content: "";
    position: absolute;
    inset: -2px;
    border-radius: 4px;
    z-index: -1;
  }

  .swatch.icon.filled::before {
    background: var(--secondary-text-color);
    opacity: 0.12;
  }

  .swatch.icon.filled::after {
    background: currentColor;
    opacity: 0.3;
    clip-path: inset(calc(100% - var(--el-fill)) 0 0 0);
  }

  /* A stale value greys the fill, not the consumer's own mark. */
  .swatch.icon.filled.stale::after {
    background: var(--secondary-text-color);
  }

  .swatch.dot.filled.stale {
    color: var(--secondary-text-color) !important;
  }

  /* The icon keeps the size of every other row's icon; the ring is added
     around it, beyond the slot, so it keeps clear of the icon (Markus,
     04.10.2026). The row's height is not touched. */
  .charge-ring {
    position: absolute;
    inset: -4px;
    width: calc(100% + 8px);
    height: calc(100% + 8px);
    overflow: visible;
    pointer-events: none;
  }

  .charge-ring circle {
    fill: none;
    stroke: currentColor;
    stroke-width: 1;
  }

  .charge-ring .track {
    opacity: 0.22;
  }

  .charge-ring .fill {
    stroke-linecap: round;
  }

  .charge-ring.stale {
    color: var(--secondary-text-color) !important;
  }

  .row.stale .row-value.soc {
    color: var(--secondary-text-color) !important;
  }

  .row.stale .row-value.soc {
    font-weight: 400;
  }

  /* The bars of a row (REQ L-20): 2 px near its top and bottom edge, from the
     name to the value, the row's height untouched. The element itself is a
     12 px strip around the line, so a mouse finds its tooltip; a tap falls
     through to the row's window. Track faint, fill in the bar's colour. */
  .bar {
    position: absolute;
    z-index: 1;
    left: calc(var(--el-swatch) + 6px);
    right: 0;
    /* Wide enough to find with the mouse (Markus 29.10.2026); the middle of
       the row with name and value stays free. */
    height: 12px;
    cursor: pointer;
  }

  /* On the edge itself a line reads as part of the neighbouring row
     (headless look, 29.10.2026). */
  .bar.top {
    top: 0;
  }

  .bar.bottom {
    bottom: 0;
  }

  .bar::before,
  .bar::after {
    content: "";
    position: absolute;
    left: 0;
    height: 2px;
    border-radius: 1px;
    background: var(--bar-color);
  }

  .bar::before {
    right: 0;
    opacity: 0.22;
  }

  .bar::after {
    width: var(--bar-fill);
  }

  /* 12 px strips inside the row, the line 3 px from its edge. */
  .bar.top::before,
  .bar.top::after {
    top: 3px;
  }

  .bar.bottom::before,
  .bar.bottom::after {
    bottom: 3px;
  }

  .bar.stale::before,
  .bar.stale::after {
    background: var(--secondary-text-color);
  }

  /* The runway the fan lines cross in the stacked layout. It draws nothing:
     the lines and their dots live on the overlay, so they can converge on one
     point instead of running as a parallel bar per row (REQ L-13). Its only
     job is to hold the column open - wide enough for the bundle to spread. */
  .lane {
    flex: none;
    /* Fallback for browsers without subgrid; with subgrid the column takes
       whatever the mark, name and value leave over. */
    width: clamp(56px, 20%, 120px);
    height: 3px;
  }

  .row .name {
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--primary-text-color);
  }

  /* Extra values as text (LZ-2): a row with values becomes a grid - mark,
     name, value - and gets one line per two values below name and value.
     The first line keeps the pitch of L-9; mark and fan line sit in the
     middle of the whole row. Rows without values keep the flex row above. */
  .row.with-values {
    display: grid;
    grid-template-columns: var(--el-swatch) minmax(0, 1fr) max-content;
    grid-template-rows: 15px;
    grid-auto-rows: auto;
    column-gap: 6px;
    /* The rows of the block sit tight; the padding gives the row its room,
       not a minimum height on top of it (review 08.11.2026). */
    row-gap: 0;
    min-height: 0;
    align-items: center;
    /* Name and values as one block, with the room above and below that a
       row without values has around its line (L-9). */
    --el-row-pad: calc((var(--el-row-h, 34px) - 15px) / 2);
    padding-block: var(--el-row-pad);
  }

  .row.with-values > .name,
  .row.with-values > .row-value {
    line-height: 15px;
  }

  .row.with-values > .swatch {
    grid-column: 1;
    grid-row: 1 / span var(--el-span);
    align-self: center;
  }

  .row.with-values > .name {
    grid-column: 2;
    grid-row: 1;
  }

  .row.with-values > .row-value {
    grid-column: 3;
    grid-row: 1;
    justify-self: end;
  }

  /* A line of values: the left one under the name, the right one flush right
     under the value. The left gives way first, the prefix before the figure
     (LZ-3). Above the row's target, so their tooltips show; a tap falls to
     the row's window. */
  .vline {
    grid-column: 2 / -1;
    grid-row: var(--el-vl);
    display: flex;
    justify-content: space-between;
    gap: 12px;
    min-width: 0;
    font-size: calc(var(--el-list-size) * 0.9);
    line-height: 1.3;
    /* A line of placeholders keeps its height (LZ-15). */
    min-height: 1.3em;
  }

  .row.with-values > .vline:nth-of-type(1) {
    margin-top: 2px;
  }

  .xv {
    position: relative;
    z-index: 1;
    display: flex;
    gap: 0.3em;
    min-width: 0;
    white-space: nowrap;
  }

  .xv.tappable {
    cursor: pointer;
  }

  .xv.left {
    flex: 0 1 auto;
  }

  /* The right value keeps its width while the left one gives way; at most
     two thirds of the line, so the left one never vanishes (LZ-3). */
  .xv.right {
    flex: 0 0 auto;
    max-width: 65%;
    margin-left: auto;
  }

  /* Beside a placeholder the whole line is its own (LZ-15). */
  .xv.right:only-child {
    max-width: 100%;
  }

  .xv-prefix,
  .xv-value {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .xv-prefix {
    flex: 0 1000 auto;
    color: var(--secondary-text-color);
  }

  .xv-value {
    flex: 0 1 auto;
    color: var(--primary-text-color);
  }

  /* A period that hides them keeps their room (LZ-5). */
  .row.values-hidden .vline {
    visibility: hidden;
  }

  /* A bar at the bottom gets 6 px of its own below the values; its tooltip
     strip stays in that room and never covers a value (LZ-4). */
  .row.with-values.bar-bottom {
    padding-bottom: calc(var(--el-row-pad) + 6px);
  }

  /* Centred in the whole row, where the fan line ends: half the bar's room
     down (LZ-2, review 08.11.2026). */
  .row.with-values.bar-bottom > .swatch {
    margin-bottom: -6px;
  }

  .row.with-values .bar.bottom::before,
  .row.with-values .bar.bottom::after {
    bottom: 3px;
  }

  /* The frame (LZ-8): each row of a framed block - consumers and the rest,
     or the PV rows - in a rounded frame of its colour, filled with the card's background - see-through on a
     see-through card (K-16). The row's own pitch (L-9, LZ-2) holds inside it;
     8 px between the rows. Drawn as an element of its own behind the row, so
     the fan line can end on it. */
  /* Framed, a row is tight on all four sides (Markus 09.11.2026): 6 px from
     the line to mark, name and value. A row without values is as high as its
     mark plus that room, never higher than the pitch of L-9; a row with
     values has 6 px above and below its block. */
  .list.framed .framed-block .row {
    isolation: isolate;
    padding-inline: var(--el-frame-pad);
    --el-frame-h: min(var(--el-row-h, 34px), calc(var(--el-swatch) + 2 * var(--el-frame-pad)));
    min-height: var(--el-frame-h);
    --el-frame-r: min(16px, calc(var(--el-frame-h) / 2));
  }

  .list.framed .framed-block .row.with-values {
    --el-row-pad: var(--el-frame-pad);
    min-height: 0;
    --el-frame-r: 16px;
  }

  /* A block without frame in a framed list keeps the framed block's indent,
     so marks, names and values stand one below the other (PV-7, LZ-8). */
  .list.framed:not(.stacked) .rows:not(.framed-block) .row,
  .list.framed:not(.stacked) .pv-rows:not(.framed-block) .row {
    padding-inline: var(--el-frame-pad);
  }

  /* Two framed blocks: 8 px between their frames as between two rows - the
     PV rows' 10 px margin and 1 px more (LZ-8; _placeLists keeps the same). */
  .list.framed .pv-rows.framed-block + .rows.framed-block {
    margin-top: 1px;
  }

  /* The room between the frame's line and mark or value: 6 px (Markus
     09.11.2026: 12 px left a lot of room, tighter on all sides). */
  .list.framed {
    --el-frame-pad: 6px;
  }

  /* 8 px between the frames, which lie 1.5 px outside their rows. */
  .list.framed .framed-block .row + .row {
    margin-top: 11px;
  }

  /* The line lies just outside the row, so the row's pitch (L-9, LZ-2) and
     its 12 px indent hold inside the frame (LZ-8). A drawn ring, not a
     border: a border of 1.5 px is cut to 1 px on a screen of 1 px per pixel. */
  .frame {
    position: absolute;
    inset: -1.5px;
    z-index: -1;
    border-radius: calc(var(--el-frame-r) + 1.5px);
    box-shadow: inset 0 0 0 1.5px var(--el-frame);
    background: var(--ha-card-background, var(--card-background-color, transparent));
    pointer-events: none;
  }

  /* The band tints the frame instead of reaching past it (L-19). */
  .list.framed .framed-block .row.band::before {
    display: none;
  }

  /* A banded row without frame in a framed list: the frame's shape, tinted,
     without its line (LZ-16). See-through, as the plain band is: its fan
     line runs on to the mark and must show under it (review 09.11.2026). */
  .list.framed .framed-block .row.band .frame.plain {
    box-shadow: none;
    background: color-mix(in srgb, var(--el-row-color) 14%, transparent);
  }

  .list.framed .framed-block .row.band .frame {
    background: color-mix(
      in srgb,
      var(--el-row-color) 14%,
      var(--ha-card-background, var(--card-background-color, transparent))
    );
  }

  /* The bars of an indented block, framed or not, stay between name and
     value (L-20, LZ-16). */
  .list.framed .framed-block .bar,
  .list.framed:not(.stacked) .rows:not(.framed-block) .bar,
  .list.framed:not(.stacked) .pv-rows:not(.framed-block) .bar {
    left: calc(var(--el-frame-pad) + var(--el-swatch) + 6px);
    right: var(--el-frame-pad);
  }

  /* A band in an indented block without frame reaches 6 px beyond mark and
     value, as in a list without frames (L-19) - the indent already gives the
     room. */
  .list.framed:not(.stacked) .rows:not(.framed-block) .row.band::before,
  .list.framed:not(.stacked) .pv-rows:not(.framed-block) .row.band::before {
    inset: 1px 0;
  }

  /* Neighbouring targets touch, never overlap (I-3). */
  .list.framed .framed-block .row-hit {
    inset: -5.5px 0;
  }

  /* The bars keep clear of the frame's line (review 08.11.2026). */
  .list.framed .framed-block .bar.top::before,
  .list.framed .framed-block .bar.top::after {
    top: 5px;
  }

  .list.framed .framed-block .bar.bottom::before,
  .list.framed .framed-block .bar.bottom::after {
    bottom: 5px;
  }

  .row.with-values.bar-bottom {
    --el-bar-pad: 6px;
  }

  /* The history line (LZ-18): the row's colour, a light area below, its own
     scale. Above the row's tap target like the bars, so it has a tooltip;
     a tap opens the row's window all the same. */
  .hline {
    position: relative;
    z-index: 1;
    display: inline-block;
    vertical-align: middle;
    cursor: pointer;
  }

  .hline.inert {
    pointer-events: none;
  }

  .hline svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .hline-line {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.3px;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }

  .hline-area {
    fill: currentColor;
    opacity: 0.16;
    stroke: none;
  }

  /* Next to the power, in the value's cell: the columns stay as they are. */
  .hline.inline {
    width: 46px;
    height: 14px;
    margin-right: 6px;
  }

  /* Below the row: a strip of its own inside the row and its frame, 12 px
     more for the row (strip and air), above a bottom bar. */
  .row.hline-below {
    --el-hline-pad: 12px;
    padding-bottom: 12px;
  }

  .row.hline-below.hline-bar:not(.with-values) {
    --el-hline-pad: 18px;
    padding-bottom: 18px;
  }

  .row.with-values.hline-below {
    padding-bottom: calc(var(--el-row-pad) + 12px);
  }

  .row.with-values.bar-bottom.hline-below {
    padding-bottom: calc(var(--el-row-pad) + 18px);
  }

  .hline.below {
    position: absolute;
    display: block;
    left: 0;
    right: 0;
    bottom: 3px;
    height: 9px;
  }

  .row.hline-bar .hline.below {
    bottom: 9px;
  }

  .list.framed:not(.stacked) .rows .hline.below,
  .list.framed:not(.stacked) .pv-rows .hline.below {
    left: var(--el-frame-pad);
    right: var(--el-frame-pad);
  }

  /* Stacked below the cross the list has the whole card width. The rows become
     a grid with shared columns: runway | mark | name | value. The mark sits
     directly in front of the name so the two read as one label, and the runway
     takes everything that is left - on a phone three times what a fixed width
     would give it. Browsers without subgrid keep the flex rows. */
  @supports (grid-template-columns: subgrid) {
    /* The columns belong to the list, so the PV rows and the consumers share
       them (PV-7): the longest name of both decides. */
    .list.stacked {
      display: grid;
      /* The longest name decides: its column is as wide as it needs, the value
         column as wide as the widest figure, and the lane takes the rest. */
      grid-template-columns:
        minmax(56px, 1fr)
        var(--el-swatch)
        minmax(0, max-content)
        max-content;
      column-gap: 6px;
    }

    .list.stacked > * {
      grid-column: 1 / -1;
    }

    .list.stacked .rows,
    .list.stacked .pv-rows {
      display: grid;
      grid-template-columns: subgrid;
    }

    .list.stacked .row {
      display: grid;
      grid-column: 1 / -1;
      grid-template-columns: subgrid;
      align-items: center;
    }

    /* The row starts with the runway the fan lines cross; the band (L-19)
       covers mark, name and value only - an absolutely placed child of a
       grid takes its grid area as its box. */
    .list.stacked .row.band::before {
      grid-column: 2 / -1;
      grid-row: 1;
    }

    /* Below the cross the bars run over name and value only (L-20). */
    .list.stacked .bar {
      grid-column: 3 / -1;
      grid-row: 1;
      left: 0;
    }

    .list.stacked .lane {
      width: auto;
    }

    /* From the mark to the end of the value, as the frame (LZ-18). */
    .list.stacked .hline.below {
      grid-column: 2 / -1;
    }

    /* Stacked with values (LZ-2): the row keeps the shared columns - lane,
       mark, name, value - and adds its value lines as rows of its own grid;
       the left value under the name, the right one in the value column. */
    .list.stacked .row.with-values {
      grid-template-columns: subgrid;
      grid-template-rows: 15px;
      grid-auto-rows: auto;
    }

    .list.stacked .row.with-values > .lane {
      grid-column: 1;
      grid-row: 1 / span var(--el-span);
    }

    .list.stacked .row.with-values > .swatch {
      grid-column: 2;
      grid-row: 1 / span var(--el-span);
    }

    .list.stacked .row.with-values > .name {
      grid-column: 3;
    }

    .list.stacked .row.with-values > .row-value {
      grid-column: 4;
    }

    /* A line of values spans name and value column: the left one under the
       name, the right one flush right with the power - it never widens the
       shared value column, and a long one is shortened (LZ-2, LZ-3). */
    .list.stacked .row.with-values > .vline {
      grid-column: 3 / -1;
      /* Takes the width the columns give it and adds none of its own. */
      contain: inline-size;
    }

    /* With values the free width goes two thirds to names and values, one
       third to the runway (at least its 56 px): a value line has room
       without pushing the list out of the card, and is shortened once there
       is none (LZ-3). Lists without values keep their columns exactly. */
    .list.stacked.has-values {
      grid-template-columns:
        minmax(56px, 1fr)
        var(--el-swatch)
        minmax(0, 2fr)
        max-content;
    }

    .list.stacked.has-values .row-value {
      white-space: nowrap;
    }

    /* Framed below the cross (LZ-8): the frame spans mark, name and value,
       12 px beyond them on either side - into the runway on the left, into
       room the list keeps free on the right - and the row's room above and
       below the block. Rows are 8 px apart. */
    .list.stacked.framed {
      padding-right: calc(var(--el-frame-pad) + 1.5px);
    }

    .list.stacked.framed .framed-block {
      row-gap: 11px;
    }

    .list.stacked.framed .framed-block .row {
      padding-inline: 0;
    }

    .list.stacked.framed .framed-block .row + .row {
      margin-top: 0;
    }

    /* The bars keep their columns, name to value (L-20). */
    .list.stacked.framed .framed-block .bar {
      left: 0;
      right: 0;
    }

    .list.stacked.framed .frame {
      grid-column: 2 / -1;
      grid-row: 1 / span var(--el-span, 1);
      inset: calc(var(--el-row-pad, 0px) * -1 - 1.5px) calc((var(--el-frame-pad) + 1.5px) * -1)
        calc((var(--el-row-pad, 0px) + var(--el-bar-pad, 0px) + var(--el-hline-pad, 0px)) * -1 - 1.5px)
        calc((var(--el-frame-pad) + 1.5px) * -1);
    }

    /* The target covers the pill's right end too, beyond the value column. */
    .list.stacked.framed .framed-block .row-hit {
      right: calc((var(--el-frame-pad) + 1.5px) * -1);
    }

    /* The value column is flush right, always (L-22, Markus 22.11.2026: "Zahl
       und W ... immer rechtsbündig"): power and right values alike, PV rows
       and consumers alike. A history line beside the power stands just in
       front of its figure; without this, a row without one began its figure
       where the others' lines begin. */
    .list.stacked .row-value {
      justify-self: end;
    }

    .list.stacked .row.with-values.band::before,
    .list.stacked .row.with-values .bar {
      grid-row: 1 / span var(--el-span);
    }

    /* The grid area ends at the block of name and values; band and bars
       reach into the row's room above and below it, as they do beside the
       cross (LZ-4). */
    .list.stacked .row.with-values.bar-bottom .bar.bottom {
      bottom: calc((var(--el-row-pad) + 6px) * -1);
    }

    .list.stacked .row.with-values .bar.top {
      top: calc(var(--el-row-pad) * -1);
    }

    .list.stacked .row.with-values.band::before {
      top: calc(1px - var(--el-row-pad));
      bottom: calc(1px - var(--el-row-pad));
    }

    .list.stacked .row.with-values.band.bar-bottom::before {
      bottom: calc(1px - var(--el-row-pad) - 6px);
    }


  }

  /* Stacked, the lines gather left of the block; the icon marks that point as
     the house they come from. Absolute, so it stays out of the row grid, and
     only in this layout - beside the cross the house node itself is the
     starting point. */
  .list.stacked .rows,
  .list.stacked .pv-rows {
    position: relative;
  }

  /* Square, solar left (AN-3): the PV rows on their own left of the drawing,
     mirrored - value, name, mark, the mark towards the drawing. Both lists grow
     alike, so the drawing stands in the middle and both fans are equally wide
     ("breiter aber symmetrischer Aufbau"). Too narrow for that, both lists go
     below (the card measures it, _checkStacked). */
  .body.split .cross {
    max-width: min(320px, 44%);
  }

  .list.pv-side {
    grid-template-columns: minmax(0, max-content) minmax(0, 1fr);
  }

  .list.pv-side > * {
    grid-column: 1;
  }

  .list.pv-side .pv-rows {
    margin-bottom: 0;
  }

  .list.pv-side .row {
    flex-direction: row-reverse;
  }

  .list.pv-side .row .name {
    text-align: right;
  }

  /* The PV rows above the consumers, 10 px apart (PV-7, L-17). */
  .pv-rows {
    margin-bottom: 10px;
  }

  .list.stacked {
    /* The house at the gathering point is the same house as in the cross, so
       it carries the same icon size (K-14). It was a fixed 22 px, which held
       on a phone and shrank against the node as the card grew - on a wide card
       the two were visibly different houses. The 6 px is the gap the lines
       need between the icon and where they start. */
    --el-origin-size: calc(var(--el-node-size) * 0.3);
    padding-left: calc(var(--el-origin-size) + 6px);
    /* The node labels hang below the cross box - a two-line one ("Batterie /
       lädt") reached into the first row. Measured overhang was 14 px, so the
       8 px row gap of .body is not enough on its own. */
    margin-top: 12px;
  }

  .origin-icon {
    position: absolute;
    left: calc((var(--el-origin-size, 22px) + 6px) * -1);
    top: 50%;
    transform: translateY(-50%);
    --mdc-icon-size: var(--el-origin-size, 22px);
    display: flex;
    pointer-events: none;
  }

  /* Beside the cross there is no runway - the fan comes from the house node. */
  .list:not(.stacked) .lane {
    display: none;
  }

  /* "List always below" (REQ L-14): the wrap is forced instead of left to the
     width. The switch deliberately does not set the stacked flag - that flag
     is measured (_checkStacked in enerlens-card.ts), and a second source for
     it would drift apart from the flex bases above, exactly what the
     measurement exists to avoid. Giving the list a whole line is enough: the
     measurement then sees the wrapped layout, and everything that hangs off
     it - the .stacked class, the row grid, the fan lines - follows by itself.
     Needs the basis in both states, so the list does not climb back up once
     .stacked drops the rule above. */
  .body.force-below .list {
    flex-basis: 100%;
    max-width: none;
  }

  .row .row-value {
    font-weight: 500;
    color: var(--primary-text-color);
  }

  /* The rest entry is a computed figure, not a measurement - kept quieter. */
  .row.rest .name,
  .row.rest .row-value {
    color: var(--secondary-text-color);
  }

  /* Highlight (REQ L-19). The band reaches a little beyond the row on both
     sides, drawn behind it, so names and values keep their place and the
     fan line still ends on the mark. Bold weighs name and value. */
  .row.band::before {
    content: "";
    position: absolute;
    inset: 1px -6px;
    border-radius: 6px;
    background: var(--el-row-color);
    opacity: 0.14;
    pointer-events: none;
    z-index: -1;
  }

  .row.band {
    isolation: isolate;
  }

  /* Bold wins over the plain weight of a stale charge: grey says "not fresh",
     the weight says "highlighted", and the two do not exclude each other. */
  .row.bold .name,
  .row.bold .row-value,
  .row.bold.stale .row-value.soc {
    font-weight: 700;
  }

  /* Covers the row and reaches 5 px beyond it top and bottom, so a 34 px row
     still offers a 44 px target. Neighbouring targets touch rather than
     overlap, so a tap never hits the wrong row. */
  .row-hit {
    position: absolute;
    inset: -5px 0;
    background: none;
    border: 0;
    padding: 0;
    cursor: pointer;
  }

  .row-hit:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
    border-radius: 4px;
  }

  @media (prefers-reduced-motion: reduce) {
    * {
      transition: none !important;
      animation: none !important;
    }
    /* 1 ms is no motion; without it a fill made see-through late would show
       the lines in the circles until the next beat (REQ K-16). */
    .node {
      transition: outline-color 1ms !important;
    }
  }
`,Pc="view-mode",Nc="show-all",Tc="energy-period",Wc="pv-scale",Ic="detail-range",Lc=3e5,Rc=new Map,Fc=2e3,Oc=Mc+400;function Dc(e,t){try{localStorage.setItem(e,t)}catch{}}function qc(e){try{return localStorage.getItem(e)}catch{return null}}function Bc(e){const t=Number.parseFloat(getComputedStyle(e).opacity);return Number.isNaN(t)?1:t}function Vc(e,t){if(!e||!t)return e===t;const i=(e,t)=>e.length===t.length&&e.every((e,i)=>e===t[i]);return e.entity===t.entity&&i(e.outage,t.outage)&&i(e.ok,t.ok)}const jc=Object.fromEntries(Object.keys(Ai).map(e=>[Ai[e],{entity_id:Ai[e],state:String(Ei[e]),attributes:{unit_of_measurement:"W",device_class:"power"},last_changed:"",last_updated:""}])),Kc=new Set,Hc=e=>"object"==typeof e&&null!==e,Zc=e=>!0===e.preview;function Uc(e){const t=[];let i=e;for(;i;)t.unshift(i),i=i.parentNode??(i instanceof ShadowRoot?i.host:null);return t}function Qc(e){return Uc(e).some(e=>e instanceof Element&&"hui-dialog-edit-card"===e.localName)}function Gc(e,t){const i=Uc(e),s=Uc(t);let n=0;for(;n<i.length&&n<s.length&&i[n]===s[n];)n++;return n>=i.length||n>=s.length?i.length-s.length:i[n]instanceof ShadowRoot?-1:s[n]instanceof ShadowRoot?1:i[n].compareDocumentPosition(s[n])&Node.DOCUMENT_POSITION_FOLLOWING?-1:1}class Yc extends ce{constructor(){super(...arguments),this._entityIds=[],this._chargeIds=[],this._extraIds=[],this._charge=new ye,this._solarMemory=new zc,this._chargeOf=e=>this._charge.state(this._hass,e),this._holds=new Ml,this._heldOf=e=>this._holds.held(e,null!==this._period),this._rows=new $c,this._lastEntries=new Map,this._lastSolar=new Map,this._mode="current",this._designsPickedUp=!1,this._ring=new Yr,this._solarRing=new Yr,this._fanFollowUntil=0,this._radialOk={},this._radialTier={},this._radialMemo={},this._radialFree={},this._fieldState={},this._fieldFound={},this._fanMoving=!1,this._arcs=new Map,this._arcWritten=new WeakMap,this._arcAny=!1,this._lines=new xl,this._lineShapes=new Map,this._lineStamp="",this._lineMemo=new Map,this._restVersion=-1,this._autoPlace="below",this._autoKey="",this._technique="static",this._visible=!0,this._stacked=!1,this._stackedWidth=0,this._settled=!1,this._showAll=!1,this._pvScale="share",this._scale=1,this._plotScale=1,this._holeR=yr,this._seeThrough=!1,this._outagePrefilled=!1,this._energyPeriod=null,this._energyChosen=!1,this._cacheSeen=0,this._cacheBusy=!1,this._cacheFailures=0,this._cacheRetryAt=0,this._energyViews=new Map,this._energyKey="",this._energyKeyAt=0,this._energyAsked=new Map,this._statsKey="",this._statsRemembered=!1,this._statsRetryAt=0,this._inEditor=!1,this._energyStale=!1,this._energyRestUntil=0,this._rememberPending=!1,this._onVisibility=()=>{this._syncPlayState(),"hidden"===document.visibilityState?this._pause(Date.now()):(this._resume(),this._ensureLines())},this._onMotionChange=()=>this.requestUpdate(),this._onTransitionEnd=e=>{const{propertyName:t,target:i}=e;if("outline-color"!==t||!(i instanceof HTMLElement))return;const s=i.classList.contains("node")?i.closest(".plot"):null;s&&this._measureHoles(s)},this._pathZoom=1,this._onWindowResize=()=>{this._measurePathZoom(),void 0===this._zoomFrame&&(this._zoomFrame=requestAnimationFrame(()=>{this._zoomFrame=void 0,this.isConnected&&this._updateFan()}))},this._example=!1,this._onMoreInfo=e=>{this._example&&e.stopPropagation()},this._onDetail=e=>{if(e.stopPropagation(),this._example)return;const t=e.detail,i=e.composedPath()[0];Zc(this)?t.entity&&oa(i??this,t.entity):this.dispatchEvent(new CustomEvent("show-dialog",{bubbles:!0,composed:!0,detail:{dialogTag:$i,dialogImport:()=>Promise.resolve(),dialogParams:{card:this,node:t.node,origin:i,entity:t.entity,focus:t.focus}}}))}}get _period(){if(!this._energyPeriod||this._example)return null;const e=!1!==this._config?.view.power;return this.preview&&!this._energyChosen&&(e||Vs(this._energyPeriod))?null:this._energyPeriod}_energyOffer(e){const t=e.view,i=t.energyDefault&&!0!==this._statsOk?[]:t.energyPeriods;return[...t.power?[null]:[],...i]}_statsWaiting(e){return e.view.energyDefault&&void 0===this._statsOk&&!this._example}_startEnergy(e,t){const i=this._energyOffer(e),s="power"===e.view.defaultEnergy?null:e.view.defaultEnergy;let n=i.includes(s)?s:i[0]??null;if(t&&e.view.remember&&i.length>1){const e=qc(this._memKey(Tc)),t=i.find(t=>(t??"kw")===e);void 0!==t&&(n=t)}this._energyPeriod=n}_lookKey(){return this._config?.memoryId}_leavePreviewLook(){const e=this._config,t=this._lookKey();if(!e||!t||!Zc(this)||!this._inEditor||this._rememberPending)return;const i=new Map([...this._energyAsked].filter(([,e])=>!e.open));Rc.set(t,{at:Date.now(),defaultMode:e.view.defaultMode,defaultScope:e.list.defaultScope,defaultPvScale:e.view.defaultPvScale,defaultEnergy:e.view.defaultEnergy,mode:this._mode,showAll:this._showAll,pvScale:this._pvScale,energyPeriod:this._energyPeriod,energyChosen:this._energyChosen,energyPending:this._energyPending,energyStale:this._energyStale,energyKey:this._energyKey,energyKeyAt:this._energyKeyAt,energyViews:new Map(this._energyViews),energyAsked:i,statsKey:this._statsKey,statsOk:this._statsOk,statsRemembered:this._statsRemembered,statsRetryAt:this._statsRetryAt,lines:this._lines,buffer:this._buffer,avgLongMinutes:e.view.avgLongMinutes})}_takePreviewLook(){const e=this._config;if(this._inEditor=Qc(this),!e||!Zc(this)||!this._inEditor)return!1;const t=this._lookKey(),i=t?Rc.get(t):void 0;if(!t||!i)return!1;if(Rc.delete(t),Date.now()-i.at>1e3)return!1;const s=e.view;i.defaultMode===s.defaultMode&&s.modes.includes(i.mode)&&(this._mode=i.mode);const n=i.showAll?"full":"filtered";i.defaultScope===e.list.defaultScope&&e.list.scope.includes(n)&&(this._showAll=i.showAll),i.defaultPvScale===s.defaultPvScale&&s.pvScales.includes(i.pvScale)&&(this._pvScale=i.pvScale),this._lines=i.lines,i.buffer&&i.avgLongMinutes===s.avgLongMinutes&&(this._buffer=i.buffer),this._statsRemembered=!0,i.statsKey===vo(e).join(",")&&void 0!==i.statsOk&&(this._statsKey=i.statsKey,this._statsOk=i.statsOk,this._statsRetryAt=i.statsRetryAt);const o=this._energyOffer(e),r=i.defaultEnergy===s.defaultEnergy&&o.includes(i.energyPeriod)?i.energyPeriod:void 0;if(r&&(this._energyPeriod=r,this._energyChosen=i.energyChosen),i.energyKey!==this._energyKey||i.energyStale){if(r){const e=i.energyViews.get(r);e&&this._energyViews.set(r,e),this._energyStale=!0,this._energyRestUntil=Date.now()+Fc,this._energyRestTimer=setTimeout(()=>{this._energyRestTimer=void 0,this.isConnected&&this._period&&this._ensureEnergy(this._period,!0)},Fc)}}else this._energyKeyAt=i.energyKeyAt,this._energyViews=new Map(i.energyViews),this._energyAsked=new Map(i.energyAsked),void 0!==r&&i.energyPending&&o.includes(i.energyPending)&&(this._energyPending=i.energyPending,this._ensureEnergy(i.energyPending,!0));return this._hass&&(this._tickModel=this._modelForMode(this._hass,e)),!0}_applyRemembered(){const e=this._config;if(e?.view.remember){if(e.view.modes.length>1){const t=e.view.modes.find(e=>e===qc(this._memKey(Pc)));t&&(this._mode=t)}if(e.list.scope.length>1){const t=qc(this._memKey(Nc));"1"===t&&(this._showAll=e.list.scope.includes("full")),"0"===t&&(this._showAll=!e.list.scope.includes("filtered"))}if(e.view.pvScales.length>1){const t=e.view.pvScales.find(e=>e===qc(this._memKey(Wc)));t&&(this._pvScale=t)}this._startEnergy(e,!0),this._hass&&(this._tickModel=this._modelForMode(this._hass,e))}}_memKey(e){const t=this._config?.memoryId;if(!t)return`enerlens-${e}`;const i=location.pathname.replace(/^\/+|\/+$/g,"");let s=0;return Zc(this)||(s=this._rankInDashboard(t)??this._rankOnPage(t)),`enerlens:${i}:${t}${s>0?`#${s+1}`:""}:${e}`}_rankInDashboard(e){let t,i;for(const e of Uc(this).reverse()){const s=e;void 0===t&&"hui-card"===s.localName&&s.config&&(t=s.config),!i&&Hc(s.lovelace?.config)&&(i=s.lovelace.config)}if(void 0!==t&&i&&Array.isArray(i.views))for(const s of i.views){const i=bi(s),n=i.indexOf(t);if(-1!==n)return i.slice(0,n).filter(t=>vi(t.memory_id)===e).length}}_rankOnPage(e){const t=[...Kc].filter(t=>t.isConnected&&!Zc(t)&&t._config?.memoryId===e).sort(Gc);return Math.max(0,t.indexOf(this))}_checkStatistics(){const e=this._config,t=this._realHass;if(!e?.view.energyDefault||!t||this._example)return;const i=vo(e).join(","),s=this._statsRetryAt>0&&Date.now()>=this._statsRetryAt;(i!==this._statsKey||s)&&(this._statsKey=i,this._statsRetryAt=0,s||(this._statsOk=void 0),function(e,t){const i=vo(t),s=i.join(","),n=xo.get(s);if(n)return n;const o=(async()=>{if(0===i.length||"function"!=typeof e.callWS)return!1;const t=await e.callWS({type:"recorder/get_statistics_metadata",statistic_ids:i});if(!Array.isArray(t))return!1;const s=new Set(t.filter(e=>"object"==typeof e&&null!==e).filter(e=>(1===e.mean_type||!0===e.has_mean)&&"power"===e.unit_class).map(e=>e.statistic_id));return i.every(e=>s.has(e))})().catch(e=>{xo.delete(s),console.warn(e)});return xo.set(s,o),o}(t,e).then(e=>{this._statsKey===i&&(void 0===e&&(this._statsRetryAt=Date.now()+3e4),this._statsOk=e??!1,!1===e&&console.warn(Fe("energy.no_statistics",t)),e&&this._config&&(this._startEnergy(this._config,!this._statsRemembered),this._statsRemembered=!0),this.requestUpdate())}))}_shownConfig(){const e=this._config,t=this._period;return t?function(e,t){const i=t?.hours??1,s=1/i;return{...e,power:{...e.power,energyHours:i},minConsumerW:e.minConsumerW*s,consumers:e.consumers.map(e=>void 0===e.minW?e:{...e,minW:e.minW*s}),energy:t?.marks??{roles:{},consumers:{},rest:{tier:0,note:""}}}}(e,this._energyViews.get(t)):e}_flowsOf(e){const t=this._period;return t?this._energyViews.get(t)?.flowsW??{}:function(e,t="zero_grid"){return Vi(e.solar.available?e.solar.w:0,e.grid.available?e.grid.positive:0,e.grid.available?e.grid.negative:0,e.battery?.available?e.battery.positive:0,e.battery?.available?e.battery.negative:0,e.house.available?e.house.w:0,{task:t})}(e,this._config?.flow.batteryTask)}_cycleEnergy(){if(!this._config)return;const e=this._energyOffer(this._config),t=void 0!==this._energyPending?this._energyPending:this._period;this._selectEnergy(e[(e.indexOf(t)+1)%e.length])}_selectEnergy(e){const t=this._hass;if(!this._config)return;if(null===e||void 0!==t&&this._fresh(e,t,Date.now()))return this._energyPending=void 0,void this._showEnergy(e);this._energyPending=e,this.requestUpdate(),this._ensureEnergy(e,!0)}_showEnergy(e){this._energyPeriod=e,this._energyChosen=!0;const t=this.preview;this._config?.view.remember&&!t&&Dc(this._memKey(Tc),e??"kw"),this._hass&&this._config&&(this._tickModel=this._modelForMode(this._hass,this._config)),this.requestUpdate()}detailState(){return this._config?{config:this._config,shown:[...this._lastEntries?.keys()??[]].filter(e=>e!==He),period:void 0!==this._energyPending?this._energyPending:this._period,periods:this._energyOffer(this._config).filter(e=>null!==e)}:null}detailRange(){return!this._config?.view.remember||Zc(this)?null:qc(this._memKey(Ic))}_maintainCache(){const e=this._hass,t=this._config;if(!e||!t||this._example||Zc(this))return;if(!t.view.energyPeriods.some(Vs))return;const i=Date.now(),s=Po(e,t,!1),n=so(s,i);if(void 0!==this._cacheKey&&this._cacheKey!==n&&no(this._cacheKey),this._cacheKey=n,"undefined"!=typeof document&&document.hidden)return;if(0===this._cacheSeen&&(this._cacheSeen=i),i-this._cacheSeen<qs.startMs||i<this._cacheRetryAt)return;if(this._cacheBusy)return;this._cacheBusy=!0;const o=()=>this._config!==t||!this.isConnected||"undefined"!=typeof document&&document.hidden;(async()=>{let e=0;for(;await gn(()=>Un(s,Date.now(),void 0,!1,void 0,!1,1));){if(o()||++e>=16)return;await new Promise(e=>setTimeout(e,qs.pauseMs))}o()||await gn(()=>async function(e,t){if(so(e,t),t-eo<qs.tickMs)return;for(const[e,i]of Jn)t-i.seen>3*qs.tickMs&&Jn.delete(e);const i=[...Jn.values()].map(e=>e.setup);for(let e=0;e<i.length;e++){const s=(to+e)%i.length,n=await oo(i[s],i,t);if(!n)continue;eo=t,to=s+1;const{own:o,shared:r,days:a,pick:l,job:c,since:d}=n;Yn.get(o.balance)?.delete(l.name);const{changed:h}=await Wn(r,[c],d,t),u=l.name,m=[...c.balance?[o.balance]:[],...c.own.map(e=>e.key)];if(m.every(e=>Zs.get(e)?.get(u)?.checked===t)?Xn.delete(`${o.balance}|${u}`):Xn.set(`${o.balance}|${u}`,t),h.size>0){const e=a.findIndex(e=>e.name===u),t=Yn.get(o.balance)??new Set;for(const i of[a[e-1],a[e+1]])i&&t.add(i.name);Yn.set(o.balance,t)}return u}}(s,Date.now()))})().then(()=>{this._cacheFailures=0}).catch(e=>{console.warn(e),this._cacheFailures++,this._cacheRetryAt=Date.now()+Math.min(qs.retryMs*2**(this._cacheFailures-1),qs.retryMaxMs)}).finally(()=>{this._cacheBusy=!1})}_cacheResetButton(e){if(this._hass&&!this._example&&!Zc(this)&&e.debug.cacheReset&&e.view.energyPeriods.some(Vs))return{busy:mn(),onClick:()=>this._clearCache()}}_clearCache(){if(mn())return;const e=fn();for(const e of Kc)e.requestUpdate();e.catch(e=>console.warn(e)).finally(()=>{const e=Date.now();for(const t of Kc)t._afterCacheCleared(e)})}_afterCacheCleared(e){this._cacheSeen=e-qs.startMs,this._cacheRetryAt=0,this._cacheFailures=0,this._period&&Vs(this._period)&&this._ensureEnergy(this._period,!0),this._maintainCache(),this.requestUpdate()}keepDetailRange(e){this._config?.view.remember&&!Zc(this)&&Dc(this._memKey(Ic),e)}async detailEnergy(e){const t=this._hass,i=this._config;if(!t||!i)throw new Error("EnerLens: no configuration");const s=Date.now(),n=this._energyViews.get(e);if(n?.detail&&!n.detail.earlyPending&&!this._energyStale&&this._fresh(e,t,s)&&(n.final||s-n.fetchedAt<Lc))return n;const o=this._energyKey,r=await zo(t,i,e,s,void 0,{preview:Zc(this),early:!0,stale:()=>this._staleFetch(o)});return o===this._energyKey&&(this._energyViews.set(e,r),this._period===e&&this._hass&&this._config&&(this._tickModel=this._modelForMode(this._hass,this._config),this.requestUpdate())),r}_staleFetch(e){return e!==this._energyKey||Zc(this)&&!this.isConnected}_fresh(e,t,i){const s=this._energyViews.get(e);return void 0!==s&&s.start===Mo(e,ms(e,i,Eo(t),Ao(t)))}_ensureEnergy(e,t=!1){const i=e??this._period,s=this._hass,n=this._config;if(!i||!s||!n)return;const o=Date.now(),r=Mo(i,ms(i,o,Eo(s),Ao(s)));if(!t&&o<this._energyRestUntil)return;const a=this._energyAsked.get(i);if(a?.open)return;const l=this._energyViews.get(i);if(l?.final&&l.start===r&&!this._energyStale)return;if(!t&&a&&a.start===r&&o-a.at<Lc)return;if(Vs(i)&&Zc(this)&&o-this._energyKeyAt<Fc)return void(void 0===this._restTimer&&(this._restTimer=setTimeout(()=>{this._restTimer=void 0;const i=void 0===this._energyPending?e:this._energyPending;this.isConnected&&i&&this._ensureEnergy(i,t)},Fc)));const c={at:o,start:r,open:!0};this._energyAsked.set(i,c);const d=this._energyKey;zo(s,n,i,o,void 0,{preview:Zc(this),stale:()=>this._staleFetch(d)}).then(e=>{if(c.open=!1,d===this._energyKey){if(this._energyViews.set(i,e),this._energyStale=!1,this._energyPending===i)return this._energyPending=void 0,void this._showEnergy(i);this._hass&&this._config&&this._period===i&&(this._tickModel=this._modelForMode(this._hass,this._config)),this.requestUpdate()}}).catch(e=>{console.warn(e),c.open=!1,d===this._energyKey&&(this._energyAsked.get(i)===c&&(c.at=o-Lc+3e4),this._energyPending===i&&(this._energyPending=void 0,this.requestUpdate()))})}_energyChip(e,t){if(this._example)return;const i=this._statsWaiting(t),s=i?[...t.view.power?[null]:[],...t.view.energyPeriods]:this._energyOffer(t),n=void 0!==this._energyPending?this._energyPending:this._period;if(s.length<2&&null===n&&!i)return;const o=n?this._energyViews.get(n):void 0,r=s[(s.indexOf(n)+1)%s.length],a=t.power.unit,l=Ro(n,o,e,a),c=null!==n&&!0===o?.lateStart;return{labels:s.map(t=>Ro(t,void 0,e,a)),active:l,ariaLabel:Fe("energy.chip",e,{mode:l,next:Ro(r,void 0,e,a)}),inPeriod:null!==n,late:c,waiting:i,title:c&&o?Io(o,n,t,e):"",onCycle:()=>this._cycleEnergy(),options:s.map(i=>{const s=i?this._energyViews.get(i):void 0,n=null!==i&&!0===s?.lateStart;return{label:Ro(i,void 0,e,a),late:n,title:n&&s?Io(s,i,t,e):""}}),selected:s.indexOf(n),onSelect:e=>this._selectEnergy(s[e])}}get _nodePx(){return Math.max(70,112*this._scale+11)}_geometry(){const e=this._config;return Pr(e.layout,e.flow.lines,null!==(this._model?.battery??null))}_cyclePvScale(){const e=this._config?.view.pvScales??[];e.length<2||this._setPvScale(e[(e.indexOf(this._pvScale)+1)%e.length])}_setPvScale(e){this._pvScale=e,this._config?.view.remember&&!Zc(this)&&Dc(this._memKey(Wc),this._pvScale)}_pvScaleChip(e,t){const i=t.view.pvScales;if(i.length<2)return;const s=t=>Fe(`pv_scale.${t}`,e),n=i[(i.indexOf(this._pvScale)+1)%i.length],o="peak"===this._pvScale&&this._period?"pv_scale.peak_period_title":`pv_scale.${this._pvScale}_title`;return{labels:i.map(s),active:s(this._pvScale),ariaLabel:Fe("pv_scale.chip",e,{mode:s(this._pvScale),next:s(n)}),title:Fe(o,e),onCycle:()=>this._cyclePvScale(),titles:i.map(t=>Fe("peak"===t&&this._period?"pv_scale.peak_period_title":`pv_scale.${t}_title`,e)),selected:i.indexOf(this._pvScale),onSelect:e=>this._setPvScale(i[e])}}_toggleShowAll(){this._showAll=!this._showAll,this._config?.view.remember&&!Zc(this)&&Dc(this._memKey(Nc),this._showAll?"1":"0"),this._hass&&this._config&&(this._tickModel=this._modelForMode(this._hass,this._config))}_pause(e){this._pausedAt??=e}_resume(){const e=this._pausedAt;if(void 0===e||!this.isConnected||"hidden"===document.visibilityState)return;if(!1===this._realHass?.connected)return;this._pausedAt=void 0;const t=Date.now();this._lastTick=t,!this._config||t-e<=1e3*this._config.updateIntervalS||(this._buffer?.markGap(e,t),this._historyFor=void 0,this._hass&&(this._tickModel=this._modelForMode(this._hass,this._config)),this.requestUpdate())}set hass(e){this._realHass=e,!1===e.connected?this._pause(Date.now()):this._resume();const t=this._example,i=this._withExample(e),s=this._hass;this._hass=i,this._config&&(this._checkStatistics(),s&&t===this._example&&!this._shownChanged(s,i)||(this._config.gridStatus&&(this._outage=function(e,t,i){const s=e.states[t.entity]?.state;return qe(i,s,t,Be(e,t.entity))}(i,this._config.gridStatus,this._outage)),this._observeCharge(i),this._example||this._solarMemory.observe(i,this._config.solarSources),this._model=mr(i,this._config,this._chargeOf,this._solarMemory.values,this._heldOf),this._tickModel??=this._model,this._example||this._recordSamples(i),this.requestUpdate("hass",s)))}_withExample(e){const t=[...this._entityIds,...this._extraIds,...this._chargeIds],i=Object.values(Ai);return this._example=this._entityIds.length>0&&t.every(e=>i.includes(e))&&!t.some(t=>e?.states?.[t]||e?.entities?.[t]),this._example?{...e,states:{...e.states,...jc}}:e}get hass(){return this._hass}_shownChanged(e,t){const i=[...this._entityIds,...this._chargeIds,...this._extraIds];return!!i.some(i=>e.states[i]!==t.states[i])||(e.language!==t.language||e.locale!==t.locale||e.formatEntityState!==t.formatEntityState||e.themes!==t.themes||e.connected!==t.connected||e.entities!==t.entities&&i.some(i=>e.entities?.[i]?.display_precision!==t.entities?.[i]?.display_precision))}_observeCharge(e){this._config&&0!==this._chargeIds.length&&(this._charge.observe(e,this._config.consumers),this._holds.observe(e,this._config.consumers))}_lineIds(){const e=this._config;if(!e)return[];const{consumers:t,solar:i}=e.list.history,s=new Set;if(t&&e.list.enabled){for(const t of e.consumers)s.add(t.entity);const t=e.sources.house;"single"===t.kind&&s.add(t.entity);for(const t of e.solarSources)t.excluded&&s.add(t.entity)}if(i&&e.list.solar)for(const t of Na(e))s.add(t.entity);return[...s]}_ensureLines(){const e=this._config,t=this._realHass??this._hass;if(!e||!t||this._example||this._period)return;if(!this._visible||document.hidden)return;const i=this._lineIds().filter(e=>void 0!==yl(t,e));if(0===i.length)return;const s=Date.now(),n=e.list.history.hours;if(Zc(this)?this._lines.has(i,n):!this._lines.due(s,i,n))return;const o=this._lines.version;this._lines.refresh(t,i,n,s).then(()=>{this._lines.version!==o&&this.requestUpdate()})}_historyRender(e,t){const i=t.list.history;if(!i.consumers&&!i.solar)return;const s=this._hass,n=Date.now(),o=`${this._lines.version}|${Math.floor(n/3e4)}`;o===this._lineStamp&&t===this._lineConfig||(this._lineStamp=o,this._lineConfig=t,this._lineShapes.clear(),this._lineMemo.clear()),this._restVersion===this._lines.version&&void 0!==this._restShown||(this._restVersion=this._lines.version,this._restShown=e.entries.filter(e=>!e.isRest&&e.entity).map(e=>e.entity));const r=this._restShown,a=(e,t=!1)=>{const i=`${e}|${t}`;return this._lineMemo.has(i)||this._lineMemo.set(i,s?this._lines.line(s,e,n,t):void 0),this._lineMemo.get(i)},l=this._example;return{place:"auto"===i.place?this._autoPlace:i.place,consumers:i.consumers&&t.list.enabled,solar:i.solar,shape:(e,n)=>{if(l||!s)return;const o=`${n?"s":"c"}|${e.key}`;if(this._lineShapes.has(o))return this._lineShapes.get(o);let c;if(n){const i=Na(t).find(t=>t.key===e.key),s=i&&a(i.entity,i.invert);c=s&&function(e){return e.map(e=>e??0)}(s)}else if(e.isRest){const e=t.sources.house,i="single"===e.kind?a(e.entity,e.invert):void 0;c=i&&function(e,t,i){return e.map((e,s)=>null===e?null:e+i.reduce((e,t)=>e+(t[s]??0),0)-t.reduce((e,t)=>e+(t[s]??0),0))}(i,r.map(e=>a(e)??[]),t.solarSources.filter(e=>e.excluded).map(e=>a(e.entity,e.invert)??[]))}else e.entity&&(c=a(e.entity));const d=c?function(e,t){const i=e.length,s=e.map(e=>null!==e&&Number.isFinite(e)?Math.max(0,e):null),n=s.reduce((e,t)=>null!==t&&t>e?t:e,0),o=n<t||n<=0,r=[];let a;return s.forEach((e,t)=>{null!==e?(a||(a=[],r.push(a)),a.push([i>1?t/(i-1):1,o?0:e/n])):a=void 0}),{segments:r,max:n,flat:o}}(c,e.threshold):void 0,h=d&&d.segments.length>0?{shape:d,tip:(u=d.max,Fe("list.history_tip",s,{hours:String(i.hours),max:s?Ko(u,s,t.power):String(Math.round(u))}))}:void 0;var u;return this._lineShapes.set(o,h),h}}}_placeHistory(){const e=this._config;if(!e||"auto"!==e.list.history.place)return;const{consumers:t,solar:i}=e.list.history;if(!t&&!i)return;const s=`${this.offsetWidth}|${this._stacked}|${e.layout}`;if(s===this._autoKey&&this._autoConfig===e)return;const n=this.renderRoot;if(!n.querySelector(".rows .row, .pv-rows .row"))return;this._autoKey=s,this._autoConfig=e;const o=this._autoPlace,r=[...n.querySelectorAll(".row .name")].some(e=>e.scrollWidth>e.clientWidth+1);let a;if(this._stacked){const e=n.querySelector(".body"),t=e?.getBoundingClientRect(),i=e&&t&&e.offsetWidth>0&&t.width>0?t.width/e.offsetWidth:1,s=(n.querySelector(".row .lane")?.getBoundingClientRect().width??0)/i;a="inline"===o?!r:!r&&s-52>=76}else{const{room:e,free:t}=this._fanRoom();a="inline"===o?!r&&e>=40:!r&&t>=72&&e-52>=60}const l=a?"inline":"below";l!==o&&(this._autoPlace=l,this.requestUpdate())}_fanRoom(){const e=this.renderRoot,t=e.querySelector(".body"),i=t?.getBoundingClientRect(),s=t&&i&&t.offsetWidth>0&&i.width>0?i.width/t.offsetWidth:1;let n=Number.POSITIVE_INFINITY,o=Number.POSITIVE_INFINITY;for(const[t,i]of[[".rows",".node.house"],[".pv-rows",".node.solar"]]){const r=e.querySelector(t),a=r?.getBoundingClientRect(),l=e.querySelector(i)?.getBoundingClientRect(),c=r?.parentElement?.getBoundingClientRect();if(!(r&&a&&l&&c&&a.width))continue;const d=r.parentElement?.classList.contains("pv-side");n=Math.min(n,(d?l.left-a.right:a.left-l.right)/s),o=Math.min(o,(c.width-a.width)/s)}return n===Number.POSITIVE_INFINITY?{room:0,free:0}:{room:n,free:o}}_ensureLookups(){const e=this._hass;if(!e||!this._config)return;if(this._example||this.preview)return;this._config.gridStatus&&!this._outagePrefilled&&(this._outagePrefilled=!0,this._prefillOutage());const t=this._solarMemory.missing(e,this._config.solarSources);if(t.length>0&&this._solarMemory.prefill(e,this._config.solarSources,t).catch(()=>{}).finally(()=>{this._hass&&this._config&&(this._model=mr(this._hass,this._config,this._chargeOf,this._solarMemory.values,this._heldOf),this._tickModel=this._modelForMode(this._hass,this._config)),this.requestUpdate()}),0===this._chargeIds.length)return;const i=this._charge.missing(e,this._config.consumers);0!==i.length&&this._charge.prefill(e,i).catch(()=>{}).finally(()=>{this._hass&&this._config&&(this._model=mr(this._hass,this._config,this._chargeOf,this._solarMemory.values,this._heldOf),this._tickModel=this._modelForMode(this._hass,this._config)),this.requestUpdate()})}setConfig(e){const t=this._config;this._config=wi(e,this._hass),this._rawConfig=e,this._arcs.clear(),this._radialOk.consumer=void 0,this._radialOk.solar=void 0,this._radialMemo={},this._fieldState={},this._entityIds=function(e){const t=[],i=e=>{e&&!t.includes(e)&&t.push(e)};for(const t of[e.sources.solar,e.sources.grid,e.sources.battery,e.sources.house])"single"===t.kind?i(t.entity):"split"===t.kind&&(i(t.positive),i(t.negative));for(const t of e.solarSources)i(t.entity);i(e.sources.batterySoc),i(e.gridStatus?.entity);for(const t of e.consumers)i(t.entity);return t}(this._config),this._chargeIds=function(e){const t=[];for(const i of e.consumers){const e="condition"===i.hold?.kind?i.hold.entity:void 0,s=Object.values(i.indicators?.slots??{}).map(e=>e.entity);for(const i of[...s,e])i&&!t.includes(i)&&t.push(i)}for(const i of Object.values(e.rest?.indicators?.slots??{}))t.includes(i.entity)||t.push(i.entity);return t}(this._config),this._extraIds=function(e){const t=[];for(const i of ni){if("battery"===i&&"absent"===e.sources.battery.kind)continue;const{inside:s,label:n}=e.nodes[i];for(const e of[s?.entity,n?.entity])e&&!t.includes(e)&&t.push(e)}const i=[...e.consumers.map(e=>e.indicators),e.rest?.indicators];for(const e of i)for(const{entity:i}of e?.values??[])i&&!t.includes(i)&&t.push(i);return t}(this._config),this._realHass&&(this._hass=this._withExample(this._realHass));const i=this._config.view;t&&t.view.avgLongMinutes===i.avgLongMinutes||(this._buffer=new me(6e4*i.avgLongMinutes)),t||(this._rememberPending=!0),t&&t.view.defaultMode===i.defaultMode&&i.modes.includes(this._mode)||(this._mode=i.defaultMode),t&&t.view.defaultPvScale===i.defaultPvScale&&i.pvScales.includes(this._pvScale)||(this._pvScale=i.defaultPvScale);const s=this._config.list,n=this._showAll?"full":"filtered";t&&t.list.defaultScope===s.defaultScope&&s.scope.includes(n)||(this._showAll="full"===s.defaultScope);const o=function(e){const{roles:t,inverted:i}=wo(e);return JSON.stringify([t,[...i],e.solarSources.map(e=>e.entity),e.consumers.map(e=>e.entity),e.flow.minW,e.flow.batteryTask,e.solarSources.map(e=>e.excluded)])}(this._config);o!==this._energyKey&&(this._energyKey=o,this._energyKeyAt=Date.now(),this._energyViews.clear(),this._energyAsked.clear(),this._energyPending=void 0),vo(this._config).join(",")===this._statsKey&&i.energyDefault||(this._statsKey="",this._statsOk=void 0,this._statsRetryAt=0);const r=this._energyOffer(this._config);t&&t.view.defaultEnergy===i.defaultEnergy&&r.includes(this._energyPeriod)||this._startEnergy(this._config,!1),void 0===this._energyPending||r.includes(this._energyPending)||(this._energyPending=void 0),this._checkStatistics(),this.requestUpdate(),t&&Vc(t.gridStatus,this._config.gridStatus)||(this._outage=void 0,this._outagePrefilled=!1),this._hass&&(this._observeCharge(this._hass),this._model=mr(this._hass,this._config,this._chargeOf,this._solarMemory.values,this._heldOf),this._tickModel=this._model),t&&t.updateIntervalS===this._config.updateIntervalS||this._restartTick()}connectedCallback(){super.connectedCallback(),this._inEditor=Qc(this),this._linesTimer??=setInterval(()=>this._ensureLines(),3e4),this._cacheTimer??=setInterval(()=>this._maintainCache(),15e3),0===this._cacheSeen&&(this._cacheSeen=Date.now()),this._startTimer??=setTimeout(()=>{this._startTimer=void 0,this._maintainCache()},qs.startMs+100),this._maintainCache(),Kc.add(this),this._resizeObserver=new ResizeObserver(()=>{this.offsetWidth!==this._arcWidth&&this._arcs.clear(),this._arcWidth=this.offsetWidth,this._measure(),this._updateFan(),this._measurePathZoom()}),this._resizeObserver.observe(this),window.addEventListener("resize",this._onWindowResize),this._technique=function(){const e="undefined"!=typeof CSS&&CSS.supports?.("offset-path",'path("M 0 0 L 1 1")'),t="undefined"!=typeof Element&&"animate"in Element.prototype;return e&&t?"waapi":"static"}(),this._intersectionObserver=new IntersectionObserver(e=>{this._visible=e.some(e=>e.isIntersecting),this._syncPlayState(),this._visible&&this._config&&this._updateFan(),this._visible&&this._ensureLines()}),this._intersectionObserver.observe(this),this._pickUpLiveDesigns(),document.addEventListener("visibilitychange",this._onVisibility),this.renderRoot.addEventListener("transitionend",this._onTransitionEnd),this._resume(),this._motionQuery=window.matchMedia?.("(prefers-reduced-motion: reduce)"),this._motionQuery?.addEventListener?.("change",this._onMotionChange),this._restartTick()}_restartTick(){this._tickTimer&&clearInterval(this._tickTimer);const e=this._config?.updateIntervalS??5;this._lastTick=Date.now(),this._tickTimer=setInterval(()=>{const t=Date.now(),i=this._lastTick??t;this._lastTick=t,t-i>2*e*1e3&&(this._pause(i),this._resume()),this._hass&&this._config&&(this._tickModel=this._modelForMode(this._hass,this._config),this._updateSince(),this.requestUpdate())},1e3*e)}get _dotsMove(){return this._animationsWanted&&"waapi"===this._technique}get _animationsWanted(){const e=this._config?.flow.animation??"auto";return"off"!==e&&("on"===e||!this._motionQuery?.matches)}_recordSamples(e){if(!this._config||!this._buffer)return;const t=Date.now();for(const i of this._entityIds){const s=e.states[i];s&&this._buffer.push(i,Date.parse(s.last_changed)||t,rr(e,i))}this._buffer.prune(t)}_modelForMode(e,t){const i=this._period;if(i){const s=this._energyViews.get(i);return pr(e,t,e=>s?.meanW(e)??null,this._chargeOf,void 0,this._heldOf)}if("current"===this._mode||!this._buffer||this._example)return mr(e,t,this._chargeOf,this._solarMemory.values,this._heldOf);const s=6e4*("avg_short"===this._mode?t.view.avgShortMinutes:t.view.avgLongMinutes),n=Date.now(),o=this._buffer;return pr(e,t,e=>o.mean(e,s,n),this._chargeOf,void 0,this._heldOf)}_ensureHistory(e=!1){const t=this._buffer;t&&"current"!==this._mode&&this._hass&&this._config&&(e||this._historyFor!==t)&&(this._example||this.preview||(this._historyFor=t,this._prefill(t)))}async _prefill(e){const t=this._hass,i=this._config;if(!t||!i)return;const s=Date.now();try{const n=await ge(t,this._entityIds,i.view.avgLongMinutes);if(e!==this._buffer)return;for(const[i,s]of Object.entries(n)){const n=t.states[i]?.attributes.unit_of_measurement;for(const t of s)e.push(i,t.t,this._toWatts(t.v,n))}e.healGaps(s,Object.entries(n).filter(([,e])=>e.length>0).map(([e])=>e)),this._hass&&this._config&&(this._tickModel=this._modelForMode(this._hass,this._config)),this._updateSince()}catch{this._updateSince()}finally{this.requestUpdate()}}async _prefillOutage(){const e=this._config?.gridStatus;if(this._hass&&e)try{const t=await async function(e,t,i=10,s=5e3){const n=Date.now(),o=e.callWS({type:"history/history_during_period",start_time:new Date(n-864e5*i).toISOString(),end_time:new Date(n).toISOString(),entity_ids:[t],minimal_response:!0,no_attributes:!0});let r;const a=new Promise((e,t)=>{r=setTimeout(()=>t(new Error(`EnerLens: grid status history timed out after ${s} ms`)),s)});let l;try{l=await Promise.race([o,a])}finally{void 0!==r&&clearTimeout(r)}if(null===l||"object"!=typeof l)return;const c=l[t];if(!Array.isArray(c))return;const d=e=>{const t=e.lu;return"number"==typeof t?t:0};for(const e of[...c].sort((e,t)=>d(t)-d(e))){const t=e.s;if("string"==typeof t&&!Oe.has(De(t)))return t}}(this._hass,e.entity);void 0===this._outage&&Vc(this._config?.gridStatus,e)&&(this._outage=qe(void 0,t,e,Be(this._hass,e.entity)))}catch{}finally{this.requestUpdate()}}_toWatts(e,t){if(null===e)return null;return e*("kW"===t?1e3:"MW"===t?1e6:"mW"===t?.001:1)}_updateSince(){if(!this._buffer||"current"===this._mode)return void(this._since=void 0);const e=this._buffer.status(Date.now());this._since=e.complete||!e.since?void 0:new Date(e.since).toLocaleTimeString(this._hass?.locale.language??"de",{hour:"2-digit",minute:"2-digit"})}_setMode(e){e!==this._mode&&(this._mode=e,this._config?.view.remember&&!Zc(this)&&Dc(this._memKey(Pc),e),this._ensureHistory(!0),this._updateSince(),this._hass&&this._config&&(this._tickModel=this._modelForMode(this._hass,this._config)),this.requestUpdate())}_plotWidth(e){if(!e)return 0;const t=Number.parseFloat(getComputedStyle(e).width);return Number.isFinite(t)&&t>0?t:e.getBoundingClientRect().width}_measure(){const e=this.renderRoot?.querySelector(".plot"),t=this._plotWidth(e);if(t>0){const i=t/gr;this._plotScale=i,this.style.setProperty("--el-scale",String(i)),this._dots?.setScale(i),Math.abs(i-this._scale)>.005&&(this._scale=i),this._measureHoles(e)}return this._checkStacked()}_measureHoles(e){const t=e.querySelector(".node");if(!t)return;const i=getComputedStyle(t),s=function(e){const t=e.trim().toLowerCase();if("transparent"===t)return!0;const i=t.match(/\/\s*([\d.]+)(%?)\s*\)$/),s=t.match(/^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)(%?)\s*\)$/),n=i??s;if(!n)return!1;const o=Number(n[1])/(n[2]?100:1);return Number.isFinite(o)&&o<1}(i.backgroundColor);if(s!==this._seeThrough&&(this._seeThrough=s),!s)return;const n=Number.parseFloat(getComputedStyle(e).width),o=(Number.parseFloat(i.width)/2-Number.parseFloat(i.borderTopWidth||"0"))*gr/n;o>0&&Number.isFinite(o)&&!(Math.abs(o-this._holeR)<.005)&&(this._holeR=o,e.querySelector("path.holes")?.setAttribute("d",Wr(this._geometry(),o)))}_measurePathZoom(){if("waapi"!==this._technique||"undefined"==typeof navigator||!/^Apple/.test(navigator.vendor??""))return;const e=this.renderRoot?.querySelector(".plot svg"),t=e?function(e){const t=(e=0,t=0)=>{const i=document.createElementNS(Ol,"circle");return i.setAttribute("cx",String(e)),i.setAttribute("cy",String(t)),i.setAttribute("r","1"),i},i=document.createElementNS(Ol,"g");i.style.offsetPath='path("M400,400 L400,401")',i.style.offsetRotate="0deg",i.style.offsetDistance="0%",i.appendChild(t());const s=t(Dl,Dl),n=t(),o=t(200,200),r=document.createElementNS(Ol,"g");r.style.visibility="hidden",r.style.pointerEvents="none",r.append(i,s,n,o),e.appendChild(r);try{const e=e=>{const t=e.getBoundingClientRect();return{x:t.left+t.width/2,y:t.top+t.height/2,w:t.width}},t=e(n),r=e(s),a=e(i);if(!(r.w>0))return;const l=r.x-t.x,c=r.y-t.y,d=a.x-t.x,h=a.y-t.y,u=l*l+c*c;if(!(u>0))return;const m=e(o);if(Math.hypot(m.x-(t.x+r.x)/2,m.y-(t.y+r.y)/2)>.002*Math.sqrt(u))return;const f=(d*l+h*c)/u;if(!(f>.1&&f<10)||Math.abs(d*c-h*l)/u>.01*f)return;return Math.abs(f-1)<.002?1:f}finally{r.remove()}}(e):void 0;void 0===t||Math.abs(t-this._pathZoom)<.002||(this._pathZoom=t,this._dots?.setPathZoom(t),this._fan?.setPathZoom(t),this._solarFan?.setPathZoom(t),this._drawFan())}_checkStacked(){const e=this.renderRoot?.querySelector(".cross"),t=this.renderRoot?.querySelector(".list:not(.pv-side)"),i=this.renderRoot?.querySelector(".body");if(!e||!i)return!1;let s;if(this._splitsLists()){if(0===i.clientWidth)return!1;if(this._stacked)s=i.clientWidth<=this._stackedWidth;else{const i=this.renderRoot.querySelector(".pv-side");s=null!==i&&e.offsetLeft<=i.offsetLeft||null!==t&&t.offsetLeft<=e.offsetLeft}}else{if(!t)return!1;s=t.offsetTop>=e.offsetTop+e.offsetHeight/2}return s!==this._stacked&&(s&&(this._stackedWidth=i.clientWidth),this._stacked=s,this.requestUpdate(),!0)}_splitsLists(){return"square_left"===this._config?.layout&&this._lastSolar.size>0}_updateFan(){const e=this._rows.gliding(this.renderRoot.querySelector(".body"));if(this._fanMoving=void 0!==this._fanFollow||e||this._arcGliding()||this._fieldGliding(),this._drawFan(),!this._visible||"function"!=typeof requestAnimationFrame)return;if(!e&&!this._arcGliding()&&!this._fieldGliding())return;if(this._fanFollowUntil=performance.now()+Oc,void 0!==this._fanFollow)return;const t=()=>{this._fanFollow=void 0;const e=this._visible&&(performance.now()<this._fanFollowUntil&&this._rows.gliding(this.renderRoot.querySelector(".body"))||this._arcGliding()||this._fieldGliding());this._fanMoving=e,this._drawFan(),(e||this._fieldGliding())&&(this._fanFollow=requestAnimationFrame(t))};this._fanFollow=requestAnimationFrame(t)}_drawFan(){this._config&&(this._placeLists(),this._placeHistory(),this._placeArc(),this._drawConsumerFan(),this._drawSolarFan(),this._fanMoving=!1)}_arcGliding(){const e=performance.now();for(const t of this._arcs.values())if(e-t.start<Mc)return!0;return!1}_placeArc(){const e=this.renderRoot,t=!0===this._config?.list.arc&&"undefined"!=typeof CSS&&"function"==typeof CSS.supports&&CSS.supports("translate","1px 0px"),i=!!e.querySelector(".body")?.classList.contains("stacked");if(this._arcStacked!==i&&(this._radialOk.consumer=void 0,this._radialOk.solar=void 0,this._radialMemo={},this._fieldState={}),!t){if(this._arcStacked=i,this._arcs.clear(),!this._arcAny)return;for(const t of e.querySelectorAll(".rows .row, .pv-rows .row"))t.style.translate&&(t.style.translate="");return this._arcWritten=new WeakMap,void(this._arcAny=!1)}const s=e.querySelector(".body");if(!s)return;const n=s.getBoundingClientRect(),o=s.offsetWidth>0&&n.width>0?n.width/s.offsetWidth:1,r=e=>(e-n.left)/o,a=e=>(e-n.top)/o,l=s.classList.contains("stacked");this._arcStacked!==l&&(this._arcs.clear(),this._radialOk.consumer=void 0,this._radialOk.solar=void 0,this._radialMemo={},this._fieldState={}),this._arcStacked=l;const c=!this._animationsWanted||!this._visible,d=performance.now(),h=[...e.querySelectorAll(".node")],u=[];for(const[t,i,s]of[["consumer",".rows",".node.house"],["solar",".pv-rows",".node.solar"]]){const n=e.querySelector(i),c=e.querySelector(s),d=[...n?.querySelectorAll(".row")??[]];if(!n||!c||0===d.length)continue;const m=!l&&n.parentElement?.classList.contains("pv-side")?-1:1,f=d.map(e=>e.getBoundingClientRect()),p=f.map(e=>a(e.top+e.height/2)),g=f.map(e=>e.height>0),_=d.map((e,t)=>{const i=getComputedStyle(e).transform;if(!i||"none"===i)return p[t];try{return p[t]-new DOMMatrixReadOnly(i).m42}catch{return p[t]}}),w=_.filter((e,t)=>g[t]);if(0===w.length)continue;const y=n.getBoundingClientRect(),b=-1===m?"side":"main";if(l){const e=Math.min(...d.map((e,t)=>{if(!g[t])return Number.POSITIVE_INFINITY;const i=[e.querySelector(".swatch"),e.querySelector(".charge-ring")].filter(e=>null!==e).map(e=>e.getBoundingClientRect().left);return(i.length?Math.min(...i):f[t].left)-f[t].left}));u.push({group:b,side:1,rows:d,ys:p,live:g,atRest:w,free:e/o});continue}const v=c.getBoundingClientRect(),x=Math.max(0,...d.map((e,t)=>{const i=[e.querySelector(".frame:not(.plain)"),e.querySelector(".charge-ring")].filter(e=>null!==e).map(e=>e.getBoundingClientRect()),s=f[t];return 1===m?Math.max(0,...i.map(e=>s.left-e.left)):Math.max(0,...i.map(e=>e.right-s.right))})),k=1===m?r(y.left)-x/o:r(y.right)+x/o,$=e=>f[e].height/2/o,S=_.map((e,t)=>[e,t]).filter(([,e])=>g[e]),M=Math.min(...S.map(([e,t])=>e-$(t))),A=Math.max(...S.map(([e,t])=>e+$(t))),E=[r(1===m?v.right:v.left)],z=(e,t)=>a(e.bottom)+t>=M&&a(e.top)-t<=A;if("solar"===t)for(const e of h){if(e===c)continue;const t=e.getBoundingClientRect();z(t,14)&&E.push(1===m?r(t.right)+14:r(t.left)-14)}for(const t of e.querySelectorAll(".node .label")){const e=t.getBoundingClientRect();e.width&&z(e,4)&&E.push(1===m?r(e.right)+8:r(e.left)-8)}const C=1===m?Math.max(...E):Math.min(...E);u.push({group:b,side:m,rows:d,ys:p,live:g,atRest:w,free:m*(k-C)})}const m=160*Ac(this._plotScale);for(const e of["main","side"]){const t=u.filter(t=>t.group===e);if(0===t.length){this._arcs.delete(e);continue}const i=Al(t.map(e=>({rows:e.atRest,free:e.free})),m),s=this._glideArc(e,i,c,d);for(const e of t)this._shiftRows(e.rows,e.ys,e.live,s,e.side)}}_glideArc(e,t,i,s){const n=this._arcs.get(e);if(!n||i)return this._arcs.set(e,{from:t,to:t,start:s-Mc}),t;const o=(s-n.start)/Mc,r=function(e,t,i){if(i<=0)return e;if(i>=1)return t;const s=zl(i),n={M:e.M+(t.M-e.M)*s,R:e.R+(t.R-e.R)*s};for(const i of["cy","lift"]){const o=e[i],r=t[i];void 0!==o&&void 0!==r?n[i]=o+(r-o)*s:void 0!==r&&(n[i]=r)}return n}(n.from,n.to,o);if(t.M<=0&&n.to.M<=0)return this._arcs.set(e,{from:t,to:t,start:s-Mc}),t;const a=(e,t)=>Math.abs((e??0)-(t??0))>.5;if(a(t.M,n.to.M)||a(t.R,n.to.R)||a(t.cy,n.to.cy)||a(t.lift,n.to.lift))this._arcs.set(e,{from:r,to:t,start:s});else if(o>=1)return this._arcs.set(e,{from:t,to:t,start:n.start}),t;return r}_shiftRows(e,t,i,s,n){e.forEach((e,o)=>{const r=i[o]?function(e,t){return t.M<=0?0:Math.max(0,El(e-(t.cy??0),t)-(t.lift??0))}(t[o],s):0,a=r>.05?`${(-n*r).toFixed(1)}px 0px`:"";(this._arcWritten.get(e)!==a||""!==a&&""===e.style.translate)&&(e.style.translate=a,this._arcWritten.set(e,a),a&&(this._arcAny=!0))})}_placeLists(){const e=this.renderRoot?.querySelector(".pv-rows"),t=this.renderRoot?.querySelector(".rows"),i=[e,t].filter(e=>null!==e),s=this.renderRoot?.querySelector(".body"),n=this.renderRoot?.querySelector(".cross"),o=this.renderRoot?.querySelector(".node.solar"),r=this.renderRoot?.querySelector(".node.house");if(this._stacked||!e||!s||!n||!o||!r){for(const e of i)e.style.transform="";return}const a=e.parentElement?.classList.contains("pv-side")??!1,l=s.getBoundingClientRect().top,c=e=>{const t=/translateY\((-?[\d.]+)px\)/.exec(e.style.transform);return t?Number(t[1]):0},d=e=>{const t=e.getBoundingClientRect();return t.top+t.height/2-l},h=(e,t)=>{if(!e)return{top:0,height:0,node:d(t)};const i=e.getBoundingClientRect();return{top:i.top-l-c(e),height:i.height,node:d(t)}},u=n.getBoundingClientRect(),m={top:u.top-l,bottom:u.bottom-l},f=(e,t)=>{if(!e)return;const i=t?`translateY(${t}px)`:"";e.style.transform!==i&&(e.style.transform=i)};if(a)return f(e,Xl(m,h(e,o))),void(t&&f(t,Xl(m,h(t,r))));const p=function(e){const{drawing:t,pv:i,consumers:s,gap:n}=e;if(i.height+n+s.height>t.bottom-t.top)return{pv:0,consumers:0};let o=i.node-i.height/2,r=s.node-s.height/2;const a=o+i.height+n-r;return a>0&&(o-=a/2,r+=a/2),o<t.top&&(r=Math.max(r,t.top+i.height+n),o=t.top),r+s.height>t.bottom&&(r=t.bottom-s.height,o=Math.min(o,r-n-i.height)),{pv:Math.round(o-i.top),consumers:Math.round(r-s.top)}}({drawing:m,pv:h(e,o),consumers:h(t,r),gap:e.classList.contains("framed-block")&&t?.classList.contains("framed-block")?11:10});f(e,p.pv),f(t,p.consumers)}_fanRows(e,t,i,s=1){return e.map(e=>{const n=e.dataset.key,o=n?t.get(n):void 0;if(!o)return null;const r=ji(o.w,this._shownConfig()),a=!Ui(o,this._shownConfig()),l=this._config?.flow.inactiveLines??"show";if(a&&"hide"===l)return null;const c=e.querySelector(".frame:not(.plain)"),d=this._stacked||null!==e.closest(".list.framed"),h=(c??(d?e.querySelector(".swatch")??e:e)).getBoundingClientRect(),u=e.getBoundingClientRect(),m=e.querySelector(".charge-ring"),f=m?Math.min(h.left,m.getBoundingClientRect().left):h.left;return{key:n,x:(1===s?f:h.right)-i.left,y:u.top+u.height/2-i.top,color:o.color,count:this._dotsMove?r?.count??0:0,durationS:r?.durationS??1,inactive:a&&"hide"!==l?l:void 0,fade:Bc(e)}}).filter(e=>null!==e)}_layer(e,t){const i=e??new Ul(t);e||i.setPathZoom(this._pathZoom);const s=this._config;i.setDesign(Xi(s.flow.design),Rl(this,s.appearance)),i.setDotColor(s.flow.dotColor);const n=this._screenRatio(),o=Ec(this._plotScale,s.flow);i.setDotRadius(5),i.setDotScale(o.dot*n);const r=(o.line*n).toFixed(4);return this.style.getPropertyValue("--el-fan-k")!==r&&this.style.setProperty("--el-fan-k",r),i}_screenRatio(){const e=this.renderRoot?.querySelector(".body"),t=e?.getBoundingClientRect().width??0;return e&&e.offsetWidth>0&&t>0?t/e.offsetWidth:1}_exit(e,t,i,s){const n=e.getBoundingClientRect(),o={x:n.left+n.width/2-i.left,y:n.top+n.height/2-i.top},r=t.length>0?1===s?Math.min(...t.map(e=>e.x)):Math.max(...t.map(e=>e.x)):void 0,a=Ql(o,t.map(e=>e.y),s,r),l=n.width/2,c={x:o.x+a.x*l,y:o.y+a.y*l},d=Number.parseFloat(getComputedStyle(e).borderTopWidth)||0,h=n.width/(e.offsetWidth||n.width);return{centre:o,dir:a,start:c,hole:this._seeThrough?{x:o.x,y:o.y,r:l-d*h}:void 0,lead:10*Ec(this._plotScale,this._config.flow).line*this._screenRatio(),radius:l}}_keepClear(e,t){const i=[...this.renderRoot.querySelectorAll(".node")].filter(t=>t!==e).map(e=>{const i=e.getBoundingClientRect();return{x:i.left+i.width/2-t.left,y:i.top+i.height/2-t.top,r:i.width/2+14}});return{obstacles:i,boxes:this._labelBoxes(t)}}_labelBoxes(e){return[...this.renderRoot.querySelectorAll(".node .label")].map(e=>e.getBoundingClientRect()).filter(e=>e.width>0&&e.height>0).map(t=>({left:t.left-e.left,top:t.top-e.top,right:t.right-e.left,bottom:t.bottom-e.top}))}_stackedRadial(e,t,i,s){const n=t.querySelector(":scope > .origin-icon"),o=n?.getBoundingClientRect();return o&&o.width?this._radialLines(e,{centre:{x:o.left+o.width/2-s.left,y:o.top+o.height/2-s.top},radius:o.width/2+3,side:1,rows:i,obstacles:[],lead:4}):this._radialLines(e,void 0)}_radialLines(e,t){if(!0!==this._config?.flow.radial||!t)return void(this._radialOk[e]=!1);const i=this._radialOk[e];if(this._fanMoving&&void 0!==i)return i?oc({...t,force:!0,tier:this._radialTier[e]})?.lines:void 0;const s=this._fanKey(t),n=this._radialMemo[e];if(n&&n.key===s&&this._radialOk[e]===(void 0!==n.lines))return n.lines;const o=oc(t);return this._radialOk[e]=void 0!==o,this._radialTier[e]=o?.tier,this._radialFree[e]=o?.free,this._radialMemo[e]={key:s,lines:o?.lines,tier:o?.tier,free:o?.free},o?.lines}_fanKey(e){const t=e=>Math.round(2*e)/2;return JSON.stringify([t(e.centre.x),t(e.centre.y),t(e.radius),e.side,t(e.lead??10),e.rows.map(e=>[e.key,t(e.x),t(e.y)]),e.obstacles.map(e=>[t(e.x),t(e.y),t(e.r)]),(e.boxes??[]).map(e=>[t(e.left),t(e.top),t(e.right),t(e.bottom)]),(e.others??[]).join("|")])}_fieldLines(e,t){const i=performance.now(),s=this._fieldState[e];if(this._fanMoving&&s)return lc({...t,lay:Xc(s,i)}).lines;const n=this._fanKey(t);if(s&&s.key===n)return i-s.start>=Mc?s.lines:lc({...t,lay:Xc(s,i)}).lines;const o=lc(t),r={share:o.share,a0:o.a0,late:o.lay.late},a=void 0!==s&&function(e,t){return Math.abs(e.share-t.share)<1e-6&&Math.abs(e.a0-t.a0)<1e-6&&Math.abs(e.late-t.late)<1e-6}(s.to,r),l=!s||!this._animationsWanted||!this._visible,c=!s||l?r:a?s.from:Xc(s,i),d=!s||l?i-Mc:a?s.start:i,h={key:n,from:(u=c,{share:u.share??0,a0:u.a0??0,late:u.late}),to:r,start:d,lines:o.lines};var u;return this._fieldState[e]=h,this._fieldFound[e]={share:o.share,...o.lay,crossings:o.crossings,hits:o.hits},i-d>=Mc?o.lines:lc({...t,lay:Xc(h,i)}).lines}_fieldGliding(){const e=performance.now();return[this._fieldState.consumer,this._fieldState.solar].some(t=>void 0!==t&&e-t.start<Mc)}_drawConsumerFan(){const e=this.renderRoot?.querySelector("svg.fan:not(.pv-fan)");if(!e||!this._config)return;this._fan=this._layer(this._fan,e);const t=this.renderRoot.querySelector(".body"),i=this.renderRoot.querySelector(".node.house"),s=this.renderRoot.querySelector(".rows"),n=[...this.renderRoot.querySelectorAll(".rows .row")];if(!t||!i||!s||0===n.length)return void this._fan.destroy();const o=t.getBoundingClientRect(),r=this._fanRows(n,this._lastEntries,o),a={width:o.width,height:o.height};if(this._stacked){const e=s.getBoundingClientRect(),t=this._stackedRadial("consumer",s,r,o);return this._fan.route=t?(e,i)=>t.get(i.key??"")??Yl(e,{x:1,y:0},i):void 0,void this._fan.update(r,{x:e.left-o.left,y:e.top+e.height/2-o.top},a,this._animationsWanted)}const l=this._exit(i,r,o,1),c={centre:l.centre,radius:l.radius,side:1,rows:r,...this._keepClear(i,o),lead:l.lead},d=this._radialLines("consumer",c)??this._fieldLines("consumer",c);this._fan.route=(e,t)=>d.get(t.key??"")??Yl(e,l.dir,t,l.lead),this._fan.update(r,l.start,a,this._animationsWanted,l.hole)}_drawSolarFan(){const e=this.renderRoot?.querySelector("svg.pv-fan");if(!e||!this._config)return;this._solarFan=this._layer(this._solarFan,e),this._solarFan.reverse=!0;const t=this.renderRoot.querySelector(".body"),i=this.renderRoot.querySelector(".node.solar"),s=this.renderRoot.querySelector(".node.house"),n=this.renderRoot.querySelector(".pv-rows"),o=[...this.renderRoot.querySelectorAll(".pv-rows .row")];if(!(t&&i&&s&&n&&0!==o.length))return void this._solarFan.destroy();const r=t.getBoundingClientRect(),a=n.parentElement?.classList.contains("pv-side")??!1,l=this._fanRows(o,this._lastSolar,r,a?-1:1),c={width:r.width,height:r.height};if(this._stacked){const e=n.getBoundingClientRect(),t=this._stackedRadial("solar",n,l,r);return this._solarFan.route=t?(e,i)=>t.get(i.key??"")??Yl(e,{x:1,y:0},i):void 0,void this._solarFan.update(l,{x:e.left-r.left,y:e.top+e.height/2-r.top},c,this._animationsWanted)}const d=n.parentElement?.classList.contains("pv-side")?-1:1,h=this._exit(i,l,r,d),u=[...this.renderRoot.querySelectorAll(".node:not(.solar)")].map(e=>{const t=e.getBoundingClientRect();return{x:t.left+t.width/2-r.left,y:t.top+t.height/2-r.top,r:t.width/2+14}}),m=s.getBoundingClientRect(),f=m.top+m.height/2-r.top,p=m.right-r.left+16,g=1===d?(e,t)=>e<p&&t>f-6:void 0,_={centre:h.centre,radius:h.radius,side:d,rows:l,obstacles:u,boxes:this._labelBoxes(r),noGo:g,lead:h.lead},w=!0!==this._config.flow.radial?this._fieldState.consumer?.lines:void 0,y=w?[...w.values()]:this._fan?.drawnPaths()??[],b=this._radialLines("solar",{..._,others:y})??this._fieldLines("solar",{..._,others:y});this._solarFan.route=(e,t)=>b.get(t.key??"")??Yl(e,h.dir,t,h.lead),this._solarFan.update(l,h.start,c,this._animationsWanted,h.hole)}_pickUpLiveDesigns(){this._designsPickedUp||(this._designsPickedUp=!0,Promise.resolve().then(()=>this.requestUpdate()))}_warnUnknownDesign(e){const t=this._config?.flow.design;!e&&t&&"none"!==t&&this._warnedDesign!==t&&(this._warnedDesign=t,console.warn(`${Si}: flow design "${t}" is not in this build - drawing plain dots.`))}_syncPlayState(){const e="undefined"!=typeof document&&document.hidden;this._visible&&!e?(this._dots?.resume(),this._fan?.resume(),this._solarFan?.resume()):(this._dots?.pause(),this._fan?.pause(),this._solarFan?.pause(),this._ring.stop(),this._solarRing.stop())}willUpdate(){this._rememberPending&&this.isConnected&&(this._rememberPending=!1,this._takePreviewLook()||this._applyRemembered()),this._rows.capture(this.renderRoot?.querySelector(".body")??null)}updated(){this._ensureHistory(),this._ensureLookups(),this._ensureLines(),this._ensureEnergy(),this._rows.play(this.renderRoot.querySelector(".body"),this._animationsWanted&&this._settled);const e=this._animationsWanted&&"jump"!==this._config?.ring.animation&&this._visible&&!("undefined"!=typeof document&&document.hidden),t=e=>this.renderRoot.querySelector(`.node.${e}`);this._ring.update(t("house")??this.renderRoot,e,this._nodePx);const i=t("solar");if(i&&this._solarRing.update(i,e,this._nodePx),!this._hass||!this._config)return;const s=this.renderRoot.querySelector("g.dots");if(!s)return;const n=this.renderRoot.querySelector(".plot"),o=this._plotWidth(n),r=Xi(this._config.flow.design);this._warnUnknownDesign(void 0!==r);const a=Rl(this,this._config.appearance);"auto"===this._config.appearance?this.removeAttribute("data-appearance"):this.setAttribute("data-appearance",this._config.appearance),o>0&&(this._plotScale=o/gr);const l=Ec(this._plotScale,this._config.flow);this.style.setProperty("--el-line-k",l.line.toFixed(4)),this._dots?this._config.content?.maxWidth!==this._zoomedFor&&(this._zoomedFor=this._config.content?.maxWidth,this._measurePathZoom()):(this._dots=new jl(s,this._technique),o>0&&this._dots.setScale(o/gr),this._dots.setPathZoom(this._pathZoom),this._measurePathZoom(),this._zoomedFor=this._config.content?.maxWidth),this._dots.setDesign(r,a),this._dots.setDotScale(l.dot);const c=this._tickModel??this._model??mr(this._hass,this._config,this._chargeOf,this._solarMemory.values,this._heldOf),d=this._dotsMove?Ki(this._flowsOf(c),this._shownConfig()):[];this._dots.setPaths(this._geometry().paths),this._dots.update(d,this._config,this._animationsWanted);const h=a?r?.dark:r?.light;h?this.style.setProperty("--el-link-opacity",String(h.line/100)):this.style.removeProperty("--el-link-opacity");const u=this._measure();this._updateFan(),this._syncPlayState(),u||(this._settled=!0)}disconnectedCallback(){super.disconnectedCallback(),this._leavePreviewLook(),void 0!==this._energyRestTimer&&clearTimeout(this._energyRestTimer),this._energyRestTimer=void 0,void 0!==this._linesTimer&&clearInterval(this._linesTimer),this._linesTimer=void 0,void 0!==this._cacheTimer&&clearInterval(this._cacheTimer),this._cacheTimer=void 0,void 0!==this._startTimer&&clearTimeout(this._startTimer),this._startTimer=void 0,void 0!==this._cacheKey&&no(this._cacheKey),this._cacheKey=void 0,void 0!==this._restTimer&&clearTimeout(this._restTimer),this._restTimer=void 0,setTimeout(()=>{this.isConnected||window.dispatchEvent(new CustomEvent(La,{detail:this}))},500),Kc.delete(this),this._resizeObserver?.disconnect(),this._resizeObserver=void 0,this._intersectionObserver?.disconnect(),this._intersectionObserver=void 0,document.removeEventListener("visibilitychange",this._onVisibility),this.renderRoot.removeEventListener("transitionend",this._onTransitionEnd),this._pause(Date.now()),window.removeEventListener("resize",this._onWindowResize),void 0!==this._zoomFrame&&cancelAnimationFrame(this._zoomFrame),this._zoomFrame=void 0,this._motionQuery?.removeEventListener?.("change",this._onMotionChange),this._motionQuery=void 0,this._dots?.destroy(),this._dots=void 0,this._fanFollow&&cancelAnimationFrame(this._fanFollow),this._fanFollow=void 0,this._fan?.destroy(),this._fan=void 0,this._solarFan?.destroy(),this._solarFan=void 0,this._ring.stop(),this._solarRing.stop(),this._tickTimer&&clearInterval(this._tickTimer),this._tickTimer=void 0}getCardSize(){return 7}getGridOptions(){return{columns:12,min_columns:12,rows:"auto"}}static async getConfigElement(){return await Promise.resolve().then(function(){return Lh}),document.createElement(ki)}static getStubConfig(){return{memory_id:yi(),entities:{...Ai},icons:{rest:"mdi:cloud-question"}}}render(){if(!this._hass||!this._config)return H;const e=this._modelForMode(this._hass,this._config),t=this._tickModel??e,i=this._shownConfig(),s=function(e,t,i){const s=new Map,n=new Map;for(const e of t.consumers)e.reading.available&&s.set(e.key,e.reading.w),e.indicators&&n.set(e.key,e.indicators);const o=e.entries.map(e=>e.isRest?{...e,indicators:t.rest?.indicators??e.indicators}:{...e,w:s.get(e.key)??(e.powerUnknown?0:e.w),powerUnknown:s.has(e.key)?void 0:e.powerUnknown,indicators:n.has(e.key)?n.get(e.key):e.indicators}),r=o.filter(e=>!e.isRest).reduce((e,t)=>e+t.w,0),a=o.findIndex(e=>e.isRest);if(a>=0&&!o[a].powerUnknown){const e=t.house.available?t.house.w-r:o[a].w;o[a]={...o[a],w:Math.max(0,e)}}return{entries:o,segments:Qi(o,i)}}(function(e,t,i=!1){const s=Hi(e,t,i);return{entries:s,segments:Qi(s,t)}}(t,i,this._showAll),e,i),n=Ki(this._flowsOf(t),i),o=new Map(n.map(e=>[e.connection,this._config?.colors[e.colorKey]??""])),r=n.find(e=>"grid_battery"===e.connection),a=n.find(e=>"battery_grid"===e.connection);r&&a&&a.w>r.w&&o.set("grid_battery",o.get("battery_grid")??""),this._lastEntries=new Map(s.entries.map(e=>[e.key,{w:e.w,color:e.color,threshold:e.threshold}]));const l=i.list.solar?function(e,t){const i=new Map,s=Pa(t),n=1===s.length;for(const e of s){const s=Ta(e,t,n,!1);!n&&s.powerUnknown||i.set(e.key,s)}return e.map(e=>{const t=i.get(e.key);if(!t)return e;const{powerUnknown:s,...n}=e;return{...n,...t}})}(Wa(t,i,this._showAll),e):[];this._lastSolar=new Map(l.map(e=>[e.key,{w:e.w,color:e.color,threshold:e.threshold}]));const c=this._splitsLists()&&!this._stacked,d=this._historyRender(s,i),h=i.view.pvScales.length>0?{segments:Ia(e,i,this._pvScale,Wa(t,i,!0).map(e=>e.key)),layout:this._pvScale}:void 0,u=(e,t,i)=>i?na(t.currentTarget,{node:i,entity:e||void 0}):oa(t.currentTarget,e),m=this._config.content;return V`
      <ha-card
        translate="no"
        @hass-more-info=${this._onMoreInfo}
        @enerlens-detail=${this._onDetail}
      >
        <div
          class="content align-${m?.align??"center"}"
          style=${m?`max-width: ${m.maxWidth}px`:""}
        >
          ${Ca(this._config,this._hass,this._rawConfig?.title,this._mode,this._since,e=>this._setMode(e),this._showAll,()=>this._toggleShowAll(),this._energyChip(this._hass,this._config),this._pvScaleChip(this._hass,this._config),this._cacheResetButton(this._config))}
          ${!0===this._outage?(f=this._hass,V`<div class="outage-banner" role="status">
    <ha-icon icon="mdi:flash-off"></ha-icon>
    <span>${Fe("outage.banner",f)}</span>
  </div>`):H}
          ${this._example?function(e){return V`<div class="example-banner" role="status">
    <ha-icon icon="mdi:information-outline"></ha-icon>
    <span>${Fe("example.banner",e)}</span>
  </div>`}(this._hass):H}
          <div
            class="body layout-${this._config.layout.replace("_","-")} ${this._stacked?"stacked":""} ${this._config.list.alwaysBelow||this._stacked&&this._splitsLists()?"force-below":""} ${c?"split":""} ${this._config.list.enabled||l.length>0?"":"no-list"}"
            style=${function(e,t){const i=Pr(e.layout,e.flow.lines,t),s=Object.keys(i.nodePos).filter(e=>"battery"!==e||t),n=e=>"grid"===e||"battery"===e,o=i.viewH/2,r=s.filter(e=>i.labelAbove[e]&&i.nodePos[e].y<o),a=s.filter(e=>!i.labelAbove[e]&&i.nodePos[e].y>o+1),l=Math.max(8,...r.map(t=>26+_a(e,t,n(t))-15)),c=a.length>0?Math.max(8,...a.map(t=>28+_a(e,t,n(t))-30)):28,d=l-26-(c-28);return`--el-pad-top:${l}px;--el-pad-bottom:${c}px;--el-list-mt:${Math.max(0,d)}px;--el-list-mb:${Math.max(0,-d)}px`}(this._config,null!==e.battery)}
          >
            <svg class="fan" aria-hidden="true"></svg>
            <svg class="fan pv-fan" aria-hidden="true"></svg>
            ${c?function(e,t,i,s,n,o){return 0===n.length?H:V`
    <div class="list pv-side ${t.list.solarFrame?"framed":""}" style="--el-row-h:${mc(vc(e,t,n))}px">
      ${xc(n,t,i,s,!1,o)}
    </div>
  `}(s,i,this._hass,u,l,d):H}
            ${Ma(e,i,this._hass,o,this._config.ring.enabled?s.segments:[],this._nodePx,!0===this._outage,this._animationsWanted,this._holeR,this._seeThrough,h)}
            ${bc(s,i,this._hass,u,this._stacked,l,c,d)}
          </div>
        </div>
      </ha-card>
    `;var f}}Yc.styles=Cc,Yc.properties={hass:{attribute:!1,noAccessor:!0},_model:{state:!0},_showAll:{state:!0},_pvScale:{state:!0},_outage:{state:!0},_scale:{state:!0},_seeThrough:{state:!0}},customElements.get(xi)||customElements.define(xi,Yc);const Jc=window;function Xc(e,t){const i=(t-e.start)/Mc,s=i>=1?1:zl(Math.max(0,i)),n=(e,t)=>e+(t-e)*s;return{k:0,share:n(e.from.share,e.to.share),a0:n(e.from.a0,e.to.a0),late:n(e.from.late,e.to.late)}}Jc.customCards=Jc.customCards||[],Jc.customCards.some(e=>e.type===xi)||Jc.customCards.push({type:xi,name:Si,description:"Energy flow with a consumer breakdown - PV, battery, heat pump and grid.",preview:!0,documentationURL:"https://github.com/wawersich/enerlens-card"}),console.info(`%c ${xi.toUpperCase()} %c ${Mi} · ${zi} `,"color:#fff;background:#03a9f4;font-weight:700","color:#03a9f4;background:#fff;font-weight:700");const ed=Lr(class extends Rr{constructor(){super(...arguments),this.key=H}render(e,t){return this.key=e,t}update(e,[t,i]){return t!==this.key&&(jr(e),this.key=t),i}}),td=[{domain:"sensor",device_class:"power"},{domain:"sensor",unit_of_measurement:["W","kW","mW","MW"]}],id=[{domain:"sensor",device_class:"battery"},{domain:"sensor",unit_of_measurement:"%"}],sd=["solar","grid","house","battery"],nd="consumers_slot",od="solar_slot";function rd(e){const t=e.split(".")[0];return"binary_sensor"===t||"input_boolean"===t}const ad=[["=","="],["!=","≠"],[">",">"],["<","<"],[">=","≥"],["<=","≤"]],ld=e=>void 0===e||""===e||"="===e||"!="===e;function cd(e){const t=Gd(e.condition)?e.condition:void 0,i=t&&ld(t.operator)&&void 0!==t.value&&!Array.isArray(t.value)?{...e,condition:{...t,value:xd(t.value)}}:e,s=Gd(i.charge)?i.charge:void 0;if(!s||!Bd(s.soc))return i;const{show:n,plugged:o,unplugged:r,soc:a,label:l,...c}=s,{charge:d,...h}=i,u={...h},m=Gd(i.indicators)?i.indicators:void 0;if(m&&!je.every(e=>void 0===m[e])||(u.indicators={...c,...m??{},ring:Yd({entity:a,label:Bd(l)?l:void 0}),idle_value:"power"===m?.idle_value?"power":"ring",in_energy:!1!==m?.in_energy}),Bd(i.show))return u;if("always"===n)u.show="always";else if("plugged"===n&&Bd(o)){const e=rd(o)?[]:Ud(r)??[];u.show="condition",u.condition=e.length>0?{entity:o,operator:"!=",value:e}:{entity:o,operator:"=",value:["on"]}}return u}const dd="__virtual",hd=e=>Gd(e)&&"rest"===e.type;function ud(e){if(null!=e&&!Array.isArray(e))return e;const t=Array.isArray(e)?e:[];return t.some(hd)?t:[...t,{type:"rest",[dd]:!0}]}function md(e){const{[dd]:t,entity:i,condition:s,charge:n,...o}=e,r=Gd(e.indicators)?{...e.indicators}:void 0;return r&&(r.idle_value=void 0),Yd({...o,type:"rest",show:"always"===e.show?"always":void 0,highlight:vd(e.highlight),indicators:_d(r)})??{type:"rest"}}function fd(e){const t=function(e){const t=Gd(e.indicators)?e.indicators:{};return{...e,indicators:{...t,in_energy:!1!==t.in_energy,...!0!==t.in_energy?{[gd]:!0}:{}}}}(cd(e)),{frame:i,...s}=t,n=!0===i?t:s,o=n.highlight;return Gd(o)?{...n,highlight:bd.filter(e=>!0===o[e])}:n}function pd(e,t,i){const s=!0===i.frame;return s!==(!0===t.frame)?s?{frame:!0}:{frame:void 0}:{frame:e.frame}}const gd="__in_energy_default";function _d(e){if(!Gd(e))return;const t={...Ld(e,[...je,"idle_value","in_energy","values",gd])};for(const i of je){const s=e[i];if(!Gd(s)||!Bd(s.entity))continue;const n=e=>"number"==typeof e&&Number.isFinite(e)?e:void 0;t[i]=Yd({...Ld(s,["entity","label","min","max","color"]),entity:s.entity,label:Bd(s.label)?s.label:void 0,min:n(s.min),max:n(s.max),color:"fill"!==i&&Bd(s.color)?s.color:void 0})}const i=e.idle_value;if("string"==typeof i&&"power"!==i&&void 0!==t[i]&&(t.idle_value=i),!1===e.in_energy?t.in_energy=!1:!0===e.in_energy&&!0!==e[gd]&&(t.in_energy=!0),Array.isArray(e.values)){const i=e.values.map(yd).filter(e=>void 0!==e);i.length>0&&(t.values=i)}else void 0!==e.values&&(t.values=e.values);return je.some(e=>void 0!==t[e])||void 0!==t.values?Yd(t):void 0}const wd=["entity","prefix","decimals"];function yd(e){if(null==e)return{};if(!Gd(e))return;const t=e.decimals;return Yd({...Ld(e,wd),entity:Bd(e.entity)?e.entity:void 0,prefix:Bd(e.prefix)?e.prefix:void 0,decimals:null==t||""===t||"ha"===t?void 0:"string"==typeof t&&/^\d$/.test(t)?Number(t):t})??{}}const bd=["bold","band"];function vd(e){if(Gd(e))return Yd({...Ld(e,["bold","band"]),bold:!0===e.bold||void 0,band:!0===e.band||void 0})}function xd(e){const t=(Array.isArray(e)?e:[e]).map(e=>!0===e?"on":!1===e?"off":"number"==typeof e?String(e):e).filter(e=>"string"==typeof e&&""!==e.trim());return t.length?t:void 0}function kd(e,t){if("condition"!==e||!Gd(t))return;const i=ld(t.operator)?xd(t.value):function(e){const t="number"==typeof e?e:"string"==typeof e?Number(e):Number.NaN;return"string"==typeof e&&""===e.trim()?void 0:Number.isFinite(t)?t:void 0}(t.value);return Yd({...Ld(t,["entity","operator","value"]),entity:Bd(t.entity)?t.entity:void 0,operator:Bd(t.operator)?t.operator:void 0,value:i})}const $d=[...sd,"rest"],Sd={solar:["entity","sources","derived"],grid:["entity","split","derived"],house:["entity","derived"],battery:["none","entity","split","derived"]},Md={grid:["grid_import","grid_export"],battery:["battery_discharge","battery_charge"]},Ad={grid:["import","export"],battery:["discharge","charge"]},Ed=["solar","house","grid_import","grid_export","battery_charge","battery_discharge","rest"],zd="var(--primary-text-color)";function Cd(e,t){if("derived"===t)return"derived";if("solar"===e&&Array.isArray(t))return"sources";if("string"==typeof t&&!(e=>null==e||"string"==typeof e&&""===e.trim())(t))return"entity";if(Gd(t)&&"entity"in t)return"entity";const i=Ad[e];return Gd(t)&&i&&(i[0]in t||i[1]in t)?"split":"house"===e?"derived":"battery"===e?"none":"entity"}function Pd(e,t,i){const s=Cd(e,t);if(i[`${e}_source`]=s,"sources"===s)return void(i[`${e}_sources`]=t.map(e=>function(e){if("string"==typeof e)return{entity:e,excluded:!1};const{house:t,...i}=e;return{...i,excluded:"excluded"===t}}("string"==typeof e||Gd(e)?e:"")));if("string"==typeof t)return void("entity"===s&&(i[e]=t));const n=t;if(!Gd(n))return;const o=e=>"string"==typeof e?e:void 0;if("entity"===s)return i[e]=o(n.entity),void(i[`${e}_invert`]=!0===n.invert);const r=Md[e],a=Ad[e];"split"===s&&r&&a&&(i[r[0]]=o(n[a[0]]),i[r[1]]=o(n[a[1]]))}const Nd=["inside","label"],Td=(e,t)=>"label"===t||"battery"!==e;function Wd(e,t){return Nd.some(i=>Td(t,i)&&!("grid"===t&&"inside"===i)&&Bd(e[`node_${t}_${i}_entity`]))}const Id=e=>"grid"===e||"battery"===e;function Ld(e,t){return Gd(e)?Object.fromEntries(Object.entries(e).filter(([e])=>!t.includes(e))):{}}const Rd={inside:["entity","position","decimals","size","weight"],label:["entity","prefix","decimals","size","weight"]},Fd=["show_name","show_state","inside","label","in_energy"];function Od(e,t,i,s){const n=`node_${t}_${i}_`,o=e[`${n}entity`];if(!Bd(o))return;const r=e[`${n}decimals`],a=e[`${n}prefix`],l=e[`${n}weight`];return Yd({...Ld(s,Rd[i]),entity:o,..."inside"===i?{position:"below"===e[`${n}position`]?"below":void 0}:{prefix:Bd(a)?a:void 0},decimals:Bd(r)&&"ha"!==r?/^\d$/.test(r)?Number(r):r:void 0,size:Zd(e[`${n}size`]),weight:Bd(l)&&"normal"!==l?l:void 0})}function Dd(e,t){const i={};for(const s of sd)for(const n of Nd){if(!Td(s,n))continue;const o=("battery"!==s||t)&&Bd(e[`node_${s}_${n}_entity`]);i[`${s}_${n}`]=o?e[`color_${s}_${n}`]:void 0}return i.battery_inside=void 0,i}function qd(e){const t=e.entities??{},i=t.grid_status,s="object"==typeof i&&null!==i?i:void 0,n={title:e.title,layout:e.layout,flow_lines:e.flow?.lines,flow_radial:!1!==e.flow?.radial,battery_soc:t.battery_soc,grid_status:"string"==typeof i?i:s?.entity,grid_status_outage:s?.outage,grid_status_ok:s?.ok,consumers:ud(e.consumers),max_consumers:e.max_consumers,min_consumer_w:e.min_consumer_w,update_interval_s:e.update_interval_s,rest_label:e.list?.rest_label,appearance:e.appearance,list_enabled:e.list?.enabled,list_always_below:e.list?.always_below,list_consumer_frame:!0===e.list?.consumer_frame,list_solar_frame:!0===e.list?.solar_frame,list_arc:!0===e.list?.arc,list_history_consumers:!0===e.list?.history?.consumers,list_history_solar:!0===e.list?.history?.solar,list_history_place:e.list?.history?.place??"auto",list_history_hours:e.list?.history?.hours??12,content_max_width:e.content?.max_width,content_align:e.content?.align,ring_enabled:e.ring?.enabled,ring_animation:e.ring?.animation,power_unit:e.power?.unit,power_decimals:e.power?.decimals,power_digits:e.power?.digits,modes:Xd(e.view?.modes),default_mode:e.view?.default_mode,avg_short_minutes:e.view?.avg_short_minutes,avg_long_minutes:e.view?.avg_long_minutes,energy_periods:Xd(e.view?.energy_periods),default_energy:e.view?.default_energy,scope:Xd(e.list?.scope),default_scope:e.list?.default_scope,inactive_lines:e.flow?.inactive_lines,animation:e.flow?.animation,design:e.flow?.design,dot_color:e.flow?.dot_color,dot_size:e.flow?.dot_size??100,line_width:e.flow?.line_width??100,min_w:e.flow?.min_w,peak_w:e.flow?.peak_w,slow_below_w:e.flow?.slow_below_w,full_speed_w:e.flow?.full_speed_w,more_dots_above_w:e.flow?.more_dots_above_w,max_dots_at_w:e.flow?.max_dots_at_w,max_dots:e.flow?.max_dots,slow_s:e.flow?.slow_s,fast_s:e.flow?.fast_s};for(const e of sd)Pd(e,t[e],n);n.pv_scales=Xd(e.view?.pv_scales),n.quick_style=e.view?.quick_style,n.energy_highlight=e.view?.energy_highlight;const o=ah(e.view?.expanded);for(const e of oh)n[`expanded_${e}`]=!!o.includes(e)||void 0;n.default_pv_scale=e.view?.default_pv_scale,n.list_solar=e.list?.solar,n.list_solar_always=!0===e.list?.solar_always,n.ring_solar=e.ring?.solar;const r=e.colors??{};for(const e of Ed)n[`color_${e}`]=r[e];n.color_arrows=r.arrows,n.soc_stops=r.soc_stops,function(e,t){const i=e.colors??{};for(const s of sd){const n=e.nodes?.[s]??{},o=`node_${s}_`;t[`${o}show_name`]=!1!==n.show_name,Id(s)&&(t[`${o}show_state`]=!1!==n.show_state),t[`${o}in_energy`]=!1!==n.in_energy;for(const e of Nd){if(!Td(s,e))continue;const r=Gd(n[e])?n[e]:{},a=`${o}${e}_`;t[`${a}entity`]=r.entity,"inside"===e?t[`${a}position`]=r.position??"above":t[`${a}prefix`]=r.prefix,t[`${a}decimals`]=void 0===r.decimals||null===r.decimals||""===r.decimals?"ha":String(r.decimals),t[`${a}size`]=r.size??100,t[`${a}weight`]=r.weight??"normal",t[`color_${s}_${e}`]=i[`${s}_${e}`]}}}(e,n);const a=e.icons??{};for(const e of $d)n[`icon_${e}`]=a[e];return n}const Bd=e=>"string"==typeof e&&""!==e.trim();function Vd(e,t){try{return void wi(e,t,[])}catch(e){return e}}function jd(e,t){switch(t[`${e}_source`]??Cd(e,void 0)){case"none":return;case"derived":return"house"===e?void 0:"derived";case"entity":{const i=t[e];if(!Bd(i))return;return!0===t[`${e}_invert`]?{entity:i,invert:!0}:i}case"sources":return function(e){if(!Array.isArray(e))return;const t=e.flatMap(e=>{const t="string"==typeof e?{entity:e}:Gd(e)?e:{};if(!Bd(t.entity))return[];const{excluded:i,...s}=t;return[Yd({...s,kwp:Hd(s.kwp),invert:!0===s.invert||void 0,house:!0===i?"excluded":void 0})]});return 0!==t.length?1===t.length&&1===Object.keys(t[0]).length?t[0].entity:t:void 0}(t[`${e}_sources`]);case"split":{const i=Md[e],s=Ad[e];if(!i||!s)return;const n=t[i[0]],o=t[i[1]];if(!Bd(n)||!Bd(o))return;return{[s[0]]:n,[s[1]]:o}}}}const Kd=e=>null===e||""===e?void 0:e;function Hd(e){return"number"==typeof e&&Number.isFinite(e)?e:void 0}function Zd(e){const t=Hd(e);return 100===t?void 0:t}function Ud(e){if(!Array.isArray(e))return;const t=e.filter(e=>"string"==typeof e&&""!==e.trim());return t.length?t:void 0}function Qd(e){if(!Gd(e))return;const t=e=>Bd(e)?e:void 0,i="plugged"===e.show?t(e.plugged):void 0,s=Yd({...Ld(e,["soc","show","plugged","unplugged","label"]),soc:t(e.soc),label:t(e.label),show:t(e.show),plugged:i,unplugged:i&&!rd(i)?Ud(e.unplugged):void 0});return s&&Bd(s.soc)?s:void 0}const Gd=e=>"object"==typeof e&&null!==e&&!Array.isArray(e);function Yd(e){const t={};for(const[i,s]of Object.entries(e))null!=s&&""!==s&&(t[i]=s);return Object.keys(t).length?t:void 0}function Jd(e,t){const i=t&&"object"==typeof t?t.history:void 0,s=String(e.list_history_hours??"").trim(),n=""===s?Number.NaN:Number(s),o=Number.isFinite(n)&&12!==n?n:void 0;return Yd({...Ld(i,["consumers","solar","place","hours"]),consumers:!0===e.list_history_consumers||void 0,solar:!0===e.list_history_solar||void 0,place:"inline"===e.list_history_place||"below"===e.list_history_place?e.list_history_place:void 0,hours:o})}function Xd(e){return Array.isArray(e)?e.filter(e=>"string"==typeof e):void 0}function eh(e,t){if(!Array.isArray(e))return;const i=t.filter(t=>e.includes(t));return i.length>0?i:void 0}function th(e,t,i){if("string"!=typeof e)return;const s=eh(t,i);return void 0===s||s.includes(e)?e:void 0}function ih(e){return"derived"!==e.grid_source&&"derived"!==e.battery_source}const sh=["flow_lines","flow_radial","inactive_lines","animation","design","dot_color","dot_size","line_width","min_w","peak_w","slow_below_w","full_speed_w","more_dots_above_w","max_dots_at_w","max_dots","slow_s","fast_s"],nh=["quick_style","energy_highlight","expanded_modes","expanded_energy_periods","expanded_pv_scales","expanded_scope","modes","default_mode","avg_short_minutes","avg_long_minutes","energy_periods","default_energy","pv_scales","default_pv_scale"],oh=["modes","energy_periods","pv_scales","scope"],rh=["segment","segment_compact","single"];function ah(e){return Array.isArray(e)?e:null==e||""===e?[]:[e]}function lh(e,t){const i=new Set(oh),s=[...oh.filter(t=>!0===e[`expanded_${t}`]),...ah(t).filter(e=>!i.has(e))];return s.length>0?s:void 0}const ch=["current","avg_short","avg_long"],dh=["filtered","full"],hh=["share","peak"],uh={modes:ch,energy_periods:Ge,scope:dh},mh=["power","today","24h","week"],fh=["title","layout","max_consumers","min_consumer_w","update_interval_s","appearance"];function ph(e){if(fh.includes(e)||"consumers"===e)return e;if("battery_soc"===e)return"entities.battery_soc";if(e.startsWith("grid_status"))return"entities.grid_status";for(const t of sd){if(e===t||e===`${t}_source`||e===`${t}_sources`||e===`${t}_invert`||(Md[t]??[]).includes(e))return`entities.${t}`}return"rest_label"===e||e.startsWith("list_")||"scope"===e||"default_scope"===e?"list":e.startsWith("ring_")?"ring":e.startsWith("content_")?"content":e.startsWith("power_")?"power":nh.includes(e)?"view":sh.includes(e)?"flow":e.startsWith("color_")||"soc_stops"===e?"colors":e.startsWith("node_")?"nodes":e.startsWith("icon_")?"icons":void 0}const gh={"entities.battery_soc":["entities.battery"],nodes:["entities.battery"],colors:["entities.battery","nodes"]};function _h(e,t){if(e===t)return!0;if(Array.isArray(e)&&Array.isArray(t))return e.length===t.length&&e.every((e,i)=>_h(e,t[i]));if(Gd(e)&&Gd(t)){return[...new Set([...Object.keys(e),...Object.keys(t)])].every(i=>_h(e[i],t[i]))}return!1}function wh(e){if(null!==e&&("string"!=typeof e||""!==e.trim())){if(Array.isArray(e)){const t=e.map(wh).filter(e=>void 0!==e);return t.length?t:void 0}if(Gd(e)){const t={};for(const[i,s]of Object.entries(e)){const e="values"===i&&Array.isArray(s)?yh(s):wh(s);void 0!==e&&(t[i]=e)}return Object.keys(t).length?t:void 0}return e}}function yh(e){return e.map(e=>null===e||Gd(e)&&0===Object.keys(e).length?e:wh(e)??{})}const bh=e=>Gd(e)?e:{};function vh(e,t){const i=e,s=function(e,t){const i=new Set;for(const s of new Set([...Object.keys(e),...Object.keys(t)])){const n=ph(s);n&&!_h(e[s],t[s])&&i.add(n)}for(const[e,t]of Object.entries(gh))t.some(e=>i.has(e))&&i.add(e);return i}(i,qd(t)),n=t,o=bh(t.entities),r=(e,t,i)=>s.has(e)?t():wh(i),a={...o};for(const e of sd)a[e]=r(`entities.${e}`,()=>jd(e,i),o[e]);const l=void 0!==a.battery;a.battery_soc=r("entities.battery_soc",()=>l?Kd(e.battery_soc):void 0,o.battery_soc),a.grid_status=r("entities.grid_status",()=>{const t=Kd(e.grid_status);return t?Yd({...Ld(o.grid_status,["entity","outage","ok"]),entity:t,outage:Ud(e.grid_status_outage),ok:Ud(e.grid_status_ok)}):void 0},o.grid_status);const c=[...sd,"battery_soc","grid_status"].map(e=>`entities.${e}`),d=Gd(t.entities)||c.some(e=>s.has(e))?Yd(a):wh(t.entities);return{...t,type:t.type,title:r("title",()=>Kd(e.title),n.title),entities:d,consumers:r("consumers",()=>function(e){if(!Array.isArray(e))return;const t=new Set,i=[];let s=!1;for(const n of e){if(!Gd(n))continue;if("rest"===n.type&&!s){if(!0===n[dd])continue;s=!0,i.push(md(n));continue}if(void 0!==n.type){const e=wh(n);Gd(e)&&i.push(e);continue}const e=Yd({...n,charge:Qd(n.charge),condition:kd(n.show,n.condition),highlight:vd(n.highlight),indicators:_d(n.indicators)}),o=e?.entity;e&&"string"==typeof o&&!t.has(o)&&(t.add(o),i.push(e))}return i.length?i:void 0}(e.consumers),n.consumers),max_consumers:r("max_consumers",()=>Hd(e.max_consumers),n.max_consumers),min_consumer_w:r("min_consumer_w",()=>Hd(e.min_consumer_w),n.min_consumer_w),update_interval_s:r("update_interval_s",()=>Hd(e.update_interval_s),n.update_interval_s),appearance:r("appearance",()=>Kd(e.appearance),n.appearance),layout:r("layout",()=>Kd(e.layout),n.layout),list:r("list",()=>Yd({...Ld(n.list,["enabled","rest_label","always_below","consumer_frame","solar_frame","arc","history","scope","default_scope","solar","solar_always"]),enabled:e.list_enabled,solar:e.list_solar,solar_always:!0===e.list_solar_always||void 0,rest_label:e.rest_label,always_below:e.list_always_below,consumer_frame:!0===e.list_consumer_frame||void 0,solar_frame:!0===e.list_solar_frame||void 0,arc:!0===e.list_arc||void 0,history:Jd(e,n.list),scope:eh(e.scope,dh),default_scope:th(e.default_scope,e.scope,dh)}),n.list),ring:r("ring",()=>Yd({...Ld(n.ring,["enabled","animation","solar"]),enabled:e.ring_enabled,solar:e.ring_solar,animation:Kd(e.ring_animation)}),n.ring),content:r("content",()=>{const e=Hd(i.content_max_width);return Yd({...Ld(n.content,["max_width","align"]),max_width:e,align:void 0===e?void 0:Kd(i.content_align)})},n.content),power:r("power",()=>Yd({...Ld(n.power,["unit","decimals","digits"]),unit:Kd(e.power_unit),decimals:Hd(e.power_decimals),digits:Hd(e.power_digits)}),n.power),view:r("view",()=>Yd({...Ld(n.view,["modes","default_mode","avg_short_minutes","avg_long_minutes","show_selector","energy_periods","default_energy","pv_scales","default_pv_scale","quick_style","expanded","energy_highlight"]),quick_style:Kd(e.quick_style),energy_highlight:!1!==e.energy_highlight&&void 0,expanded:lh(e,Gd(n.view)?n.view.expanded:void 0),modes:eh(e.modes,ch),default_mode:th(e.default_mode,e.modes,ch),avg_short_minutes:Hd(e.avg_short_minutes),avg_long_minutes:Hd(e.avg_long_minutes),energy_periods:eh(e.energy_periods,Ge),default_energy:th(e.default_energy,e.energy_periods,Ge),pv_scales:eh(e.pv_scales,hh),default_pv_scale:th(e.default_pv_scale,e.pv_scales,hh)}),n.view),flow:r("flow",()=>Yd({...bh(t.flow),lines:e.flow_lines,radial:!1!==e.flow_radial&&void 0,inactive_lines:e.inactive_lines,animation:e.animation,design:e.design,dot_color:Kd(e.dot_color),dot_size:Zd(e.dot_size),line_width:Zd(e.line_width),min_w:Hd(e.min_w),peak_w:Hd(e.peak_w),slow_below_w:Hd(e.slow_below_w),full_speed_w:Hd(e.full_speed_w),more_dots_above_w:Hd(e.more_dots_above_w),max_dots_at_w:Hd(e.max_dots_at_w),max_dots:Hd(e.max_dots),slow_s:Hd(e.slow_s),fast_s:Hd(e.fast_s)}),n.flow),colors:r("colors",()=>Yd({...bh(t.colors),...Object.fromEntries(Ed.map(e=>[e,i[`color_${e}`]])),...void 0!==i.soc_stops?{soc_stops:i.soc_stops}:{},arrows:i.color_arrows,...Dd(i,l)}),n.colors),nodes:r("nodes",()=>function(e,t,i){const s=Ld(i,sd);for(const n of sd){if("battery"===n&&!t)continue;const o=`node_${n}_`,r=Gd(i)?i[n]:void 0,a=Gd(r)?r:{},l=Yd({...Ld(a,Fd),show_name:!1!==e[`${o}show_name`]&&void 0,show_state:(!Id(n)||!1!==e[`${o}show_state`])&&void 0,in_energy:Wd(e,n)?!1!==e[`${o}in_energy`]&&(!0===a.in_energy||void 0):void 0,inside:Td(n,"inside")?Od(e,n,"inside",a.inside):void 0,label:Od(e,n,"label",a.label)});l&&(s[n]=l)}return Yd(s)}(i,l,t.nodes),n.nodes),icons:r("icons",()=>Yd({...Ld(n.icons,$d),...Object.fromEntries($d.map(e=>[e,i[`icon_${e}`]]))}),n.icons)}}function xh(e){return{select:{mode:"dropdown",options:["ha","0","1","2","3","sig2","sig3","sig4"].map(t=>({value:t,label:e(`decimals_${t}`)}))}}}function kh(e){return{select:{mode:"dropdown",options:["normal","medium","bold"].map(t=>({value:t,label:e(`weight_${t}`)}))}}}const $h={name:"colors_hint",type:"constant"};function Sh(e){const{min:t,max:i}=St[e];return void 0===i?{min:t}:{min:t,max:i}}const Mh=new Set(Object.keys(St).map(e=>Ah(e)).filter(e=>void 0!==e));function Ah(e){return e.startsWith("view.")||e.startsWith("flow.")?e.slice(5):e.startsWith("power.")||e.startsWith("content.")?e.replace(".","_"):"list.history.hours"===e?"list_history_hours":e.includes(".")||e.includes("[")?void 0:e}function Eh(e){const t=e.schema;return t?t.flatMap(Eh):"string"==typeof e.name?[e.name]:[]}const zh={current:"mode_current",avg_short:"mode_short",avg_long:"mode_long"};function Ch(e){const t=ih(e)?eh(e.energy_periods,Ge)??mh:["power"];return{modes:eh(e.modes,ch)??ch,energy_periods:t,scope:eh(e.scope,dh)??dh}}function Ph(e){const t=Array.isArray(e.consumers)&&e.consumers.some(e=>Gd(e)&&Bd(e.entity)),i=(e,t)=>null==e||""===e?t:e,s=i(e.layout,"cross");return{list_enabled:i(e.list_enabled,t),ring_enabled:i(e.ring_enabled,t),ring_solar:i(e.ring_solar,!0),quick_style:i(e.quick_style,"segment"),energy_highlight:i(e.energy_highlight,!0),layout:s,flow_lines:i(e.flow_lines,"cross"===s?"curved":"straight"),appearance:i(e.appearance,"auto"),content_align:i(e.content_align,"center"),ring_animation:i(e.ring_animation,"overtake"),power_unit:i(e.power_unit,"kW"),power_decimals:i(e.power_decimals,2),power_digits:i(e.power_digits,3),inactive_lines:i(e.inactive_lines,"show"),animation:i(e.animation,"auto"),design:i(e.design,Yi)}}function Nh(e){const t=[],i=e=>{if(Array.isArray(e))for(const s of e){s.disabled&&t.push(String(s.name));const e=s.selector?.select;for(const i of e?.options??[])i.disabled&&t.push(`${s.name}=${i.value}`);i(s.schema)}};return i(e),t.join(",")}function Th(e,t,i){return t.map(t=>({value:t,label:i(t),...1===e.length&&e[0]===t?{disabled:!0}:{}}))}function Wh(e,t){const i=t=>Fe(`editor.${t}`,e),s=Ch(t),n=s.energy_periods.includes("power"),o=Array.isArray(t.consumers),r=Array.isArray(t.consumers)&&t.consumers.some(e=>Gd(e)&&!e.type),a=sd.filter(e=>"derived"===t[`${e}_source`]),l="sources"===t.solar_source,c=l||"entity"===t.solar_source,d=(Array.isArray(t.solar_sources)?t.solar_sources:[]).filter(e=>Gd(e)&&Bd(e.entity)),h=d.length>1,u=d.length>0&&d.every(e=>void 0!==Hd(e.kwp)),m=(eh(t.pv_scales,hh)??hh).filter(e=>"share"===e?h:u),f=sd.map(s=>{const n=function(e,t,i,s){const n=t[`${e}_source`]??Cd(e,void 0),o=Sd[e].filter(e=>"derived"!==e||!i||"derived"===n).map(t=>({value:t,label:s("split"===t?`source_split_${e}`:`source_${t}`)})),r=[{name:`${e}_source`,selector:{select:{mode:"dropdown",options:o}}}];if("entity"===n)r.push({type:"grid",name:"",schema:[{name:e,selector:{entity:{filter:td}}},{name:`${e}_invert`,selector:{boolean:{}}}]});else if("split"===n)for(const t of Md[e]??[])r.push({name:t,selector:{entity:{filter:td}}});return r}(s,t,a.some(e=>e!==s),i);return"battery"===s&&"none"!==t.battery_source&&n.push({name:"battery_soc",selector:{entity:{filter:id}}}),{name:`entities_${s}`,type:"expandable",flatten:!0,title:Fe(`node.${s}`,e),schema:n}}),p="string"==typeof t.grid_status?t.grid_status:void 0,g=p?e.states?.[p]?.attributes.options:void 0,_={select:{multiple:!0,custom_value:!0,mode:"list",options:(Array.isArray(g)?g:[]).filter(e=>"string"==typeof e).map(e=>({value:e,label:e}))}};return[{name:"title",selector:{text:{}}},{name:"entities",type:"expandable",flatten:!0,title:i("entities"),schema:[...f,$h]},{name:"nodes",type:"expandable",flatten:!0,title:i("nodes"),schema:[...sd.filter(e=>"battery"!==e||"none"!==t.battery_source).map(s=>function(e,t,i,s){const n=`node_${e}_`,o=[{name:`${n}show_name`,selector:{boolean:{}}}];Id(e)&&o.push({name:`${n}show_state`,selector:{boolean:{}}});for(const i of Nd){if(!Td(e,i))continue;const r=`${n}${i}_`;o.push({name:`${r}entity`,selector:{entity:{}}}),Bd(t[`${r}entity`])&&("inside"===i?o.push({name:`${r}position`,selector:{select:{mode:"dropdown",options:[{value:"above",label:s("position_above")},{value:"below",label:s("position_below")}]}}}):o.push({name:`${r}prefix`,selector:{text:{}}}),o.push({name:`${r}decimals`,selector:xh(s)},{name:`${r}size`,selector:{number:{min:60,max:150,step:5,mode:"slider",unit_of_measurement:"%"}}},{name:`${r}weight`,selector:kh(s)}))}return Wd(t,e)&&o.push({name:`${n}in_energy`,selector:{boolean:{}}}),{name:`node_${e}`,type:"expandable",flatten:!0,title:Fe(`node.${e}`,i),schema:o}}(s,t,e,i)),$h]},...l?[{name:od,type:"constant"}]:[],{name:nd,type:"constant"},{name:"grid_status",type:"expandable",flatten:!0,title:i("grid_status_section"),schema:[{name:"grid_status",selector:{entity:{}}},{name:"grid_status_outage",selector:_},{name:"grid_status_ok",selector:_}]},{name:"display",type:"expandable",flatten:!0,title:i("display"),schema:[{name:"appearance",selector:{select:{mode:"dropdown",options:[{value:"auto",label:i("appearance_auto")},{value:"light",label:i("appearance_light")},{value:"dark",label:i("appearance_dark")}]}}},{name:"content_max_width",selector:{number:{...Sh("content.max_width"),mode:"box",unit_of_measurement:"px"}}},...void 0===Hd(t.content_max_width)?[]:[{name:"content_align",selector:{select:{mode:"dropdown",options:[{value:"left",label:i("content_align_left")},{value:"center",label:i("content_align_center")},{value:"right",label:i("content_align_right")}]}}}],{name:"layout",selector:{select:{mode:"dropdown",options:[{value:"cross",label:i("layout_cross")},{value:"square_right",label:i("layout_square_right")},{value:"square_left",label:i("layout_square_left")},{value:"triangle",label:i("layout_triangle")},{value:"triangle_battery",label:i("layout_triangle_battery")}]}}},{name:"flow_lines",selector:{select:{mode:"dropdown",options:[{value:"curved",label:i("lines_curved")},{value:"straight",label:i("lines_straight")}]}}},{name:"flow_radial",selector:{boolean:{}}},{name:"list_enabled",selector:{boolean:{}}},...c?[{name:"list_solar",selector:{boolean:{}}}]:[],...l&&d.length>1&&!0===t.list_solar?[{name:"list_solar_always",selector:{boolean:{}}}]:[],{name:"list_always_below",selector:{boolean:{}}},...!1!==t.list_enabled?[{name:"list_consumer_frame",selector:{boolean:{}}}]:[],...c&&!0===t.list_solar?[{name:"list_solar_frame",selector:{boolean:{}}}]:[],{name:"list_arc",selector:{boolean:{}}},...!1!==t.list_enabled?[{name:"list_history_consumers",selector:{boolean:{}}}]:[],...c&&!0===t.list_solar?[{name:"list_history_solar",selector:{boolean:{}}}]:[],...!0===t.list_history_consumers||!0===t.list_history_solar?[{name:"list_history_place",selector:{select:{mode:"dropdown",options:[{value:"auto",label:i("history_place_auto")},{value:"inline",label:i("history_place_inline")},{value:"below",label:i("history_place_below")}]}}},{name:"list_history_hours",selector:{number:{...Sh("list.history.hours"),mode:"box",unit_of_measurement:"h"}}}]:[],{name:"ring_enabled",selector:{boolean:{}}},...l?[{name:"ring_solar",selector:{boolean:{}}}]:[],{name:"ring_animation",selector:{select:{mode:"dropdown",options:[{value:"overtake",label:i("ring_overtake")},{value:"fade",label:i("ring_fade")},{value:"jump",label:i("ring_jump")}]}}},{name:"max_consumers",selector:{number:{...Sh("max_consumers"),mode:"box"}}},{name:"min_consumer_w",selector:{number:{...Sh("min_consumer_w"),mode:"box"}}},...o?[]:[{name:"rest_label",selector:{text:{}}}],{name:"power_unit",selector:{select:{mode:"dropdown",options:[{value:"auto",label:i("power_auto")},{value:"kW",label:i("power_kw")},{value:"W",label:i("power_w")}]}}},..."auto"===t.power_unit?[{name:"power_digits",selector:{select:{mode:"dropdown",options:[{value:2,label:"2"},{value:3,label:"3"},{value:4,label:"4"}]}}}]:[],..."W"===t.power_unit||"auto"===t.power_unit?[]:[{name:"power_decimals",selector:{select:{mode:"dropdown",options:[{value:1,label:"1"},{value:2,label:"2"},{value:3,label:"3"}]}}}],{name:"update_interval_s",selector:{number:{...Sh("update_interval_s"),mode:"box"}}}]},(()=>{const o=(e,t,i=!1)=>t.length>1?[{name:`expanded_${e}`,disabled:i,selector:{boolean:{}}}]:[],a=[{name:"quick_style",selector:{select:{mode:"dropdown",options:rh.map(e=>({value:e,label:i(`quick_style_${e}`)}))}}}],c=[{name:"modes",disabled:!n,selector:{select:{multiple:!0,mode:"list",options:Th(s.modes,ch,e=>i(zh[e]))}}},{name:"avg_short_minutes",disabled:!n,selector:{number:{...Sh("view.avg_short_minutes"),mode:"box"}}},{name:"avg_long_minutes",disabled:!n,selector:{number:{...Sh("view.avg_long_minutes"),mode:"box"}}},...o("modes",s.modes,!n)],d=[{name:"energy_periods",disabled:!ih(t),selector:{select:{multiple:!0,mode:"list",options:Th(s.energy_periods,Ge,e=>i(`energy_${e}`))}}},...o("energy_periods",s.energy_periods,!ih(t)),...s.energy_periods.length>1&&s.energy_periods.some(e=>"power"!==e)?[{name:"energy_highlight",selector:{boolean:{}}}]:[]],f=r?[{name:"scope",selector:{select:{multiple:!0,mode:"list",options:Th(s.scope,dh,e=>i(`scope_${e}`))}}},...o("scope",s.scope)]:[],p=!1!==t.ring_solar,g=l&&p&&(h||u),_=g?[{name:"pv_scales",selector:{select:{multiple:!0,mode:"list",options:Th(m,hh,e=>i(`pv_scale_${e}`)).map(e=>"share"===e.value&&!h||"peak"===e.value&&!u?{...e,disabled:!0}:e)}}},...o("pv_scales",m.filter(e=>"share"===e?h:u))]:[],w=g?u?h?void 0:Fe("editor_help.pv_scale_share_locked",e):Fe("editor_help.pv_scale_peak_locked",e):void 0;return{name:"quick_buttons",type:"expandable",flatten:!0,title:i("quick_buttons"),schema:[...a,...c,...d,..._,...f],parts:[{title:i("group_quick_style"),schema:a},{title:i("group_smoothing"),notice:n?void 0:Fe("editor_help.modes_locked",e),schema:c},{title:i("group_energy"),schema:d},...g?[{title:i("group_pv_scale"),notice:w,schema:_}]:[],...r?[{title:i("group_scope"),schema:f}]:[]]}})(),{name:"flow",type:"expandable",flatten:!0,title:i("flow"),schema:[{name:"min_w",selector:{number:{...Sh("flow.min_w"),mode:"box"}}},{name:"peak_w",selector:{number:{...Sh("flow.peak_w"),mode:"box"}}},{name:"inactive_lines",selector:{select:{mode:"dropdown",options:[{value:"show",label:i("lines_show")},{value:"dim",label:i("lines_dim")},{value:"hide",label:i("lines_hide")}]}}},{name:"animation",selector:{select:{mode:"dropdown",options:[{value:"auto",label:i("anim_auto")},{value:"on",label:i("anim_on")},{value:"off",label:i("anim_off")}]}}},{name:"design",selector:{select:{mode:"dropdown",options:[{value:Yi,label:i("design_none")},...Ji.map(t=>({value:t.id,label:es(t,e)}))]}}},{name:"dot_size",selector:{number:{...Sh("flow.dot_size"),step:1,mode:"slider",unit_of_measurement:"%"}}},{name:"line_width",selector:{number:{...Sh("flow.line_width"),step:1,mode:"slider",unit_of_measurement:"%"}}},{name:"flow_fine",type:"expandable",flatten:!0,title:i("flow_fine"),schema:[{name:"slow_below_w",selector:{number:{...Sh("flow.slow_below_w"),mode:"box"}}},{name:"full_speed_w",selector:{number:{...Sh("flow.full_speed_w"),mode:"box"}}},{name:"more_dots_above_w",selector:{number:{...Sh("flow.more_dots_above_w"),mode:"box"}}},{name:"max_dots_at_w",selector:{number:{...Sh("flow.max_dots_at_w"),mode:"box"}}},{name:"max_dots",selector:{number:{...Sh("flow.max_dots"),mode:"box"}}},{name:"slow_s",selector:{number:{...Sh("flow.slow_s"),step:.1,mode:"box"}}},{name:"fast_s",selector:{number:{...Sh("flow.fast_s"),step:.1,mode:"box"}}}]}]},{name:"icons",type:"expandable",flatten:!0,title:i("icons"),schema:$d.filter(e=>"rest"!==e||!o).map(e=>({name:`icon_${e}`,selector:{icon:{}}}))}]}class Ih extends ce{constructor(){super(...arguments),this._wasValid=!0,this._openColors=new Set,this._pickerMode="hex",this._consumerKeys=[],this._nextConsumerKey=0,this._openConsumers=new Set,this._builtSections=new Set,this._builtConsumers=new Set,this._openPanels=new Set,this._valuesOpen=new Map,this._label=e=>{const t=e.name,i=/^node_(?:solar|grid|house|battery)_(.+)$/.exec(t);return i?Fe(`editor.node_${i[1]}`,this.hass):"grid_status"===t?Fe("editor.grid_status",this.hass):t.endsWith("_source")?Fe(`editor.${t.replace(/_source$/,"")}`,this.hass):t.endsWith("_invert")?Fe("editor.invert",this.hass):t.startsWith("icon_")?Fe(`editor.${t.slice(5)}`,this.hass):sd.includes(t)?Fe("editor.entity",this.hass):"list_always_below"===t&&this._bothLists()?Fe("editor.list_always_below_both",this.hass):Fe(`editor.${t}`,this.hass)},this._helper=e=>{if("grid_status"===e.name)return"";const t=this._flat??{};if("energy_periods"===e.name&&!ih(t))return Fe("editor_help.energy_periods_locked",this.hass);let i=`editor_help.${e.name.replace(/^node_(?:solar|grid|house|battery)_/,"node_")}`;if(e.name.startsWith("color_")&&(i="editor_help.color"),"list_always_below"===e.name&&this._bothLists()&&(i="editor_help.list_always_below_both"),e.name.endsWith("_source")){if("derived"!==(this._flat??{})[e.name])return"";i="editor_help.derived"}const s=Fe(i,this.hass);return s===i?"":s},this._probe=e=>{const t=this.shadowRoot;if(!t||"undefined"==typeof getComputedStyle)return"";const i=document.createElement("span");if(i.style.display="none",i.style.color=e,""===i.style.color)return"";t.appendChild(i);const s=getComputedStyle(i).color;return i.remove(),s},this._hexTyped=e=>{const t=e.target,i=ze(t.value);i&&this._picker?(this._picker={id:this._picker.id,hsv:Ce(i,this._picker.hsv.h)},this._applyColor(this._picker.id,i)):this._picker&&(t.value=Pe(this._picker.hsv))},this._addStop=()=>{const e=this._socStops();if(!e)return;const t=e.length-1;let i=50,s=t,n=-1;for(let o=1;o<=t;o++){const t=e[o].at-e[o-1].at;t>n&&(n=t,s=o,i=Math.round((e[o].at+e[o-1].at)/2))}const o=[...e];o.splice(s,0,{at:i,color:e[s].color}),this._remapColors("stop",e=>e<s?e:e+1),this._writeStops(o)},this._notes=new Map,this._sourceLabel=e=>Fe(`editor.pv_source_${e.name}`,this.hass),this._sourceHelper=e=>{const t=`editor_help.pv_source_${e.name}`,i=Fe(t,this.hass);return i===t?"":i},this._restHelper=e=>"min_w"===e.name?Fe("editor_help.rest_min_w",this.hass):"position"===e.name?Fe("editor_help.rest_position",this.hass):"show"===e.name?Fe("editor_help.rest_show",this.hass):this._consumerHelper(e),this._consumerLabel=e=>{if(""===e.labelKey)return"";if(e.labelKey)return Fe(`editor.${e.labelKey}`,this.hass);const t=`editor.consumer_${e.name}`,i=Fe(t,this.hass);return i===t?Fe(`editor.${e.name}`,this.hass):i},this._consumerHelper=e=>{if(e.helperKey)return Fe(`editor_help.${e.helperKey}`,this.hass);if(""===e.labelKey)return"";const t=`editor_help.${e.labelKey??`consumer_${e.name}`}`,i=Fe(t,this.hass);return i===t?"":i},this._addConsumer=()=>{const e=this._consumerRows(),t=[...this._keysFor(e.length)],i=e[e.length-1],s=Gd(i)&&!0===i[dd]?e.length-1:e.length,n=[...e],o=this._nextConsumerKey++;n.splice(s,0,{}),t.splice(s,0,o),this._openConsumers=new Set([...this._openConsumers,o]),this._builtConsumers=new Set([...this._builtConsumers,o]),this._writeConsumers(n,t)},this._moveConsumer=e=>{e.stopPropagation(),this._moveTo(e.detail.oldIndex,e.detail.newIndex)}}_remapColors(e,t){const i=i=>{const s=i.split(":");if(!("consumer"===e?"consumer"===s[0]||"indicator"===s[0]:"stop"===s[0]))return i;const n=t(Number(s[1]));return void 0!==n?(s[1]=String(n),s.join(":")):void 0},s=new Set;for(const e of this._openColors){const t=i(e);t&&s.add(t)}if(this._openColors=s,this._picker){const e=i(this._picker.id);this._picker=e?{...this._picker,id:e}:void 0}}_followKeys(e){const t=this._consumerKeys;t.length===e.length&&t.every((t,i)=>t===e[i])||this._remapColors("consumer",i=>{const s=void 0===t[i]?-1:e.indexOf(t[i]);return-1===s?void 0:s})}_panelToggled(e,t){if(t.target!==t.currentTarget)return;if(t.detail.expanded===this._openPanels.has(e))return;const i=new Set(this._openPanels);t.detail.expanded?i.add(e):i.delete(e),this._openPanels=i}setConfig(e){this._config=e,void 0!==this._flat&&JSON.stringify(e)===this._emitted||(this._flat=qd(e),this._consumerKeys=[],this._openConsumers=new Set,this._remapColors("consumer",()=>{}),this._remapColors("stop",()=>{}),this._valuesOpen=new Map),queueMicrotask(()=>this._fixOnOpen(e))}connectedCallback(){super.connectedCallback();const e=this._config;e&&queueMicrotask(()=>this._fixOnOpen(e))}_fixOnOpen(e){if(this._config!==e||this._fixedFor===e||!this.isConnected)return;this._fixedFor=e;let t=function(e){const t=e.view;if(!Gd(t)||!1!==t.show_selector)return;let i;try{i=wi(e)}catch{return}const{show_selector:s,...n}=t,o={...e,view:{...n,modes:i.view.modes,energy_periods:eh(n.energy_periods,Ge)??(i.view.power?["power"]:i.view.energyPeriods)}};return i.consumers.length>0&&(o.list={...e.list??{},scope:i.list.scope}),i.view.pvScales.length>0&&(o.view.pv_scales=i.view.pvScales),o}(e);const i=vi(e.memory_id);if((void 0===i||this._twiceInDashboard(i))&&(t={...t??e,memory_id:yi()}),!t)return;const s=t;this._config=s,this._fixedFor=s,this._flat=qd(s),this._emitted=JSON.stringify(s),this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:s},bubbles:!0,composed:!0})),this.requestUpdate()}_twiceInDashboard(e){let t=this;for(;t;){const i=t.lovelace?.config;if(i){return bi(i.views).filter(t=>vi(t.memory_id)===e).length>1}t=t.parentNode??(t instanceof ShadowRoot?t.host:null)}return!1}_bothLists(){const e=this._shownFlat(),t=(Array.isArray(e.solar_sources)?e.solar_sources:[]).filter(e=>Gd(e)&&Bd(e.entity));return("sources"===e.solar_source?t.length>0:"entity"===e.solar_source&&Bd(e.solar))&&!0===e.list_solar&&!0===e.list_enabled}_shownFlat(){const e=this._flat??{};return this._shown?.from!==e&&(this._shown={from:e,data:{...e,...Ch(e),...Ph(e)}}),this._shown.data}_valueChanged(e){const t={...e.detail.value},i=this._flat??{},s=Ch(i);for(const e of["modes","energy_periods","scope"]){!(void 0!==eh(i[e],uh[e]))&&_h(t[e],s[e])&&(t[e]=void 0)}const n=Ph(i);for(const[e,s]of Object.entries(n)){(void 0===i[e]||null===i[e]||""===i[e])&&_h(t[e],s)&&(t[e]=void 0)}this._emit(t)}_emit(e){if(!this._config)return;let t=e;if("sources"===t.solar_source&&"sources"!==this._flat?.solar_source){this._openPanels=new Set([...this._openPanels,"solar_sources"]);const e=t,i=this._flat;if(!(Array.isArray(e.solar_sources)?e.solar_sources:[]).some(e=>Gd(e)&&Bd(e.entity))){const s="entity"===i?.solar_source&&Bd(e.solar)&&void 0===Vd(this._config,this.hass)?{entity:e.solar,...!0===e.solar_invert?{invert:!0}:{},excluded:!1}:{excluded:!1};t={...e,solar_sources:[s]}}}this._flat=t;const i=vh(t,this._config);try{this._config!==this._validFor&&(this._validFor=this._config,this._wasValid=void 0===Vd(this._config,this.hass)),this._wasValid&&wi(i,this.hass,[]),this._held=void 0}catch(e){return void(this._held=function(e,t){for(const i of sd){const s=e[`${i}_source`]??Cd(i,void 0);if(("entity"===s||"split"===s||"sources"===s)&&void 0===jd(i,e))return Fe("editor.incomplete",t,{name:Fe(`node.${i}`,t)})}}(t,this.hass)??(e instanceof Error?e.message:String(e)))}this._emitted=JSON.stringify(i),this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:i},bubbles:!0,composed:!0}))}_setColor(e,t){if(!this._flat)return;const i=""===t.trim()?void 0:t,s=this._consumerRows(),n=s.findIndex(hd);"rest"===e&&n>=0?this._writeRest(s,n,{color:i}):this._emit({...this._flat,[`color_${e}`]:i})}_renderColors(){return V`
      <ha-expansion-panel
        outlined
        .expanded=${this._openPanels.has("colors")}
        @expanded-changed=${e=>this._panelToggled("colors",e)}
      >
        <div slot="header" role="heading" aria-level="3">${(e=>Fe(`editor.${e}`,this.hass))("colors")}</div>
        <div class="colors">
          ${this._picker?V`<div
                  class="scrim"
                  @pointerdown=${e=>{e.stopPropagation(),this._picker=void 0}}
                ></div>`:""}
          <p class="hint">${Fe("editor_help.color",this.hass)}</p>
          ${Ed.map(e=>this._renderNodeColor(e))}
          ${this._renderExtraColors()}
          ${this._renderDotColor()} ${this._renderArrowColors()} ${this._renderConsumerColors()}
          ${this._renderSocStops()}
        </div>
      </ha-expansion-panel>
    `}_renderExtraColors(){const e=this._flat??{},t=[];for(const i of sd)if("battery"!==i||"none"!==e.battery_source)for(const s of Nd){if(!Td(i,s)||!Bd(e[`node_${i}_${s}_entity`]))continue;const n=`color_${i}_${s}`,o=e[n],r=Fe(`editor.color_extra_${s}`,this.hass,{node:Fe(`node.${i}`,this.hass)});t.push(this._colorRow({id:`flat:${n}`,label:r,name:r,value:"string"==typeof o?o:"",preset:"var(--secondary-text-color)"}))}return t.length?V`${this._group(Fe("editor.colors_extras",this.hass))}${t}`:""}_group(e){return V`<p class="group">${e}</p>`}_renderNodeColor(e){const t="rest"===e?this._restColour():this._flat?.[`color_${e}`],i=Fe(`editor.color_${e}`,this.hass);return this._colorRow({id:`node:${e}`,label:i,name:i,value:"string"==typeof t?t:"",preset:be[e]})}_renderDotColor(){const e=this._flat?.dot_color,t="string"==typeof e&&""!==e.trim(),i=Fe("editor.dot_color",this.hass);return V`
      ${this._group(Fe("editor.colors_dots",this.hass))}
      <label class="switch">
        <input
          type="checkbox"
          .checked=${!t}
          @change=${i=>{const s=i.target.checked;s&&t&&(this._lastDotColor=e),this._setFlat("dot_color",s?"":this._lastDotColor??zd)}}
        />
        <span>${Fe("editor.dot_color_follow",this.hass)}</span>
      </label>
      ${t?this._colorRow({id:"flat:dot_color",label:i,name:i,value:e,preset:zd}):H}
    `}_renderArrowColors(){const e=this._flat?.color_arrows;return V`
      ${this._group(Fe("editor.colors_arrows",this.hass))}
      <label class="switch">
        <input
          class="arrow-colors"
          type="checkbox"
          .checked=${"direction"!==e}
          @change=${e=>{const t=e.target.checked;this._setFlat("color_arrows",t?"":"direction")}}
        />
        <span>${Fe("editor.arrow_colors_red_green",this.hass)}</span>
      </label>
    `}_renderConsumerColors(){const e=this._flat?.consumers,t=(Array.isArray(e)?e:[]).map((e,t)=>({entry:e,index:t})).filter(e=>Gd(e.entry));if(t.every(({entry:e})=>hd(e)&&!Gd(e.indicators)))return V``;const i=xe;let s=0;return V`
      ${this._group(Fe("editor.colors_consumers",this.hass))}
      ${t.map(({entry:e,index:t})=>{const n=hd(e);n&&s++;const o=n?this._restView(e).name||Fe("list.rest",this.hass):"string"==typeof e.name&&e.name.trim()||("string"==typeof e.entity?e.entity:`#${t+1}`),r="string"==typeof e.color?e.color:"",a=n?this._restColour()||be.rest:r||i[(t-s)%i.length],l=cd(e),c=Gd(l.indicators)?l.indicators:{},d=["ring","bar_top","bar_bottom"].filter(e=>{const t=c[e];return Gd(t)&&Bd(t.entity)});return V`${n?H:this._colorRow({id:`consumer:${t}`,label:o,name:o,value:r,preset:a})}${d.map(e=>{const i=c[e],s=`${o} · ${Fe(`editor.indicator_${e}`,this.hass)}`;return this._colorRow({id:`indicator:${t}:${e}`,label:s,name:s,value:"string"==typeof i.color?i.color:"",preset:a})})}`})}
    `}_renderSocStops(){const e=this._socStops();if(!e)return V`
        ${this._group(Fe("editor.colors_soc",this.hass))}
        <p class="hint">${Fe("editor.yaml_only",this.hass)}</p>
      `;const t=e.length-1;return V`
      ${this._group(Fe("editor.colors_soc",this.hass))}
      ${e.map((e,i)=>{const s=0===i||i===t;return this._colorRow({id:`stop:${i}`,label:`${e.at} %`,name:V`
            <span class="at">
              ${s?V`<span class="fixed">${e.at}</span>`:V`<input
                      class="percent"
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      .value=${String(e.at)}
                      aria-label=${Fe("editor.color_at",this.hass)}
                      @change=${e=>{const t=e.target,s=this._setStopAt(i,Number(t.value));void 0!==s&&(t.value=String(s))}}
                    />`}
              <span class="unit">%</span>
            </span>
          `,value:e.color,preset:e.color,trail:s?void 0:V`<button
                class="reset"
                title=${Fe("editor.color_remove",this.hass)}
                aria-label=${Fe("editor.color_remove",this.hass)}
                @click=${()=>this._removeStop(i)}
              >
                <ha-icon icon="mdi:close"></ha-icon>
              </button>`})})}
      <button class="add" @click=${this._addStop}>
        <ha-icon icon="mdi:plus"></ha-icon>${Fe("editor.color_add_stop",this.hass)}
      </button>
    `}_colorRow(e){const{id:t,label:i,name:s,value:n,preset:o,trail:r}=e,a=this._openColors.has(t),l=this._picker?.id===t,c=`color-field-${t.replace(":","-")}`,d=l?Pe(this._picker.hsv):ze(n||o,this._probe)??"#888888";return V`
      <div class="color ${a?"open":""} ${l?"picking":""}">
        <div class="head">
          <button
            class="swatch"
            data-key=${t}
            style="background:${d}"
            aria-label=${`${i} - ${Fe("editor.color_pick",this.hass)}`}
            aria-haspopup="dialog"
            aria-expanded=${l?"true":"false"}
            @click=${()=>this._togglePicker(t,d)}
          ></button>
          <span class="name">${s}</span>
          <span class="css">${n||Fe("editor.color_default",this.hass)}</span>
          <button
            class="more"
            aria-expanded=${a?"true":"false"}
            aria-controls=${c}
            @click=${()=>this._toggleColor(t)}
          >
            ${Fe("editor.color_css",this.hass)} ${a?"▴":"▾"}
          </button>
          ${r??""}
        </div>
        ${l?this._renderPicker(d):""}
        <div class="body" id=${c} ?hidden=${!a}>
          <ha-textfield
            .label=${i}
            .value=${n}
            .placeholder=${o}
            @input=${e=>this._applyColor(t,e.target.value)}
          ></ha-textfield>
          <button
            class="reset"
            ?disabled=${""===n}
            title=${Fe("editor.color_reset",this.hass)}
            aria-label=${Fe("editor.color_reset",this.hass)}
            @click=${()=>this._applyColor(t,"")}
          >
            <ha-icon icon="mdi:backup-restore"></ha-icon>
          </button>
        </div>
      </div>
    `}_renderPicker(e){const{h:t,s:i,v:s}=this._picker.hsv;return V`
      <div
        class="picker"
        role="dialog"
        aria-label=${Fe("editor.color_pick",this.hass)}
        @keydown=${this._pickerKeydown}
      >
        <div
          class="sv"
          tabindex="0"
          role="group"
          aria-label=${Fe("editor.color_sv",this.hass)}
          style="--hue:${t}"
          @pointerdown=${e=>this._drag(e,"sv")}
        >
          <span class="knob" style="left:${100*i}%;top:${100*(1-s)}%"></span>
        </div>
        <div
          class="hue"
          tabindex="0"
          role="slider"
          aria-label=${Fe("editor.color_hue",this.hass)}
          aria-valuemin="0"
          aria-valuemax="360"
          aria-valuenow=${Math.round(t)}
          @pointerdown=${e=>this._drag(e,"hue")}
        >
          <span class="knob" style="left:${t/360*100}%"></span>
        </div>
        <div class="foot">
          <span class="chip" style="background:${e}"></span>
          ${"hex"===this._pickerMode?V`<input
                  class="hex"
                  type="text"
                  spellcheck="false"
                  .value=${e}
                  aria-label=${Fe("editor.color_hex",this.hass)}
                  @change=${this._hexTyped}
                />`:V`<code class="reading">${e}</code>`}
          <div class="modes" role="group" aria-label=${Fe("editor.color_mode",this.hass)}>
            ${["hex","rgb","hsl"].map(e=>V`<button
                class="mode"
                aria-pressed=${this._pickerMode===e?"true":"false"}
                @click=${()=>{this._pickerMode=e}}
              >
                ${e.toUpperCase()}
              </button>`)}
          </div>
        </div>
        ${"hex"===this._pickerMode?"":this._renderChannels()}
        ${this._renderInUse()}
      </div>
    `}_renderChannels(){const e=this._picker.hsv,t="rgb"===this._pickerMode,i=Ne(e),s=t?(()=>{const t=/^#(..)(..)(..)$/.exec(Pe(e)),[i,s,n]=t?[1,2,3].map(e=>Number.parseInt(t[e],16)):[0,0,0];return[{key:"r",label:"R",value:i,max:255},{key:"g",label:"G",value:s,max:255},{key:"b",label:"B",value:n,max:255}]})():[{key:"h",label:"H",value:Math.round(i.h),max:360},{key:"s",label:"S",value:Math.round(100*i.s),max:100},{key:"l",label:"L",value:Math.round(100*i.l),max:100}];return V`
      <div class="channels">
        ${s.map(e=>V`
            <label class="channel">
              <span class="tag">${e.label}</span>
              <input
                class="range"
                type="range"
                min="0"
                max=${e.max}
                step="1"
                .value=${String(e.value)}
                @input=${t=>this._setChannel(e.key,Number(t.target.value),!1)}
                @change=${t=>this._setChannel(e.key,Number(t.target.value),!0)}
              />
              <input
                class="number"
                type="number"
                min="0"
                max=${e.max}
                step="1"
                .value=${String(e.value)}
                @change=${t=>this._setChannel(e.key,Number(t.target.value),!0)}
              />
            </label>
          `)}
      </div>
    `}_setChannel(e,t,i){if(!this._picker||!Number.isFinite(t))return;const s=this._picker.hsv;let n;if("r"===e||"g"===e||"b"===e){const i=/^#(..)(..)(..)$/.exec(Pe(s)),o=i?[1,2,3].map(e=>Number.parseInt(i[e],16)):[0,0,0];o["rgb".indexOf(e)]=Math.min(255,Math.max(0,Math.round(t)));const r=`#${o.map(e=>e.toString(16).padStart(2,"0")).join("")}`;n=Ce(r,s.h)}else{const i=Ne(s),o=Math.max(0,t);"h"===e&&(i.h=Math.min(360,o)%360),"s"===e&&(i.s=Math.min(100,o)/100),"l"===e&&(i.l=Math.min(100,o)/100),n={...Te(i),h:i.h}}this._picker={id:this._picker.id,hsv:n},i&&this._commitPicker()}_renderInUse(){const e=this._coloursInUse();return 0===e.length?V``:V`
      <div class="used">
        <span class="cap">${Fe("editor.color_used",this.hass)}</span>
        <div class="chips">
          ${e.map(e=>V`<button
              class="chip"
              style="background:${e.hex}"
              title=${e.value}
              aria-label=${e.value}
              @click=${()=>this._takeColour(e.value,e.hex)}
            ></button>`)}
        </div>
      </div>
    `}_coloursInUse(){const e=this._flat??{},t=[],i=new Set,s=e=>{if("string"!=typeof e||""===e.trim())return;const s=ze(e,this._probe);s&&!i.has(s)&&(i.add(s),t.push({value:e,hex:s}))};for(const t of Ed)s(e[`color_${t}`]??be[t]);const n=Array.isArray(e.consumers)?e.consumers:[];let o=0;n.forEach((e,t)=>{hd(e)&&o++,Gd(e)&&!hd(e)&&s(e.color??xe[(t-o)%xe.length])});for(const e of this._socStops()??[])s(e.color);return t}_takeColour(e,t){this._picker&&(this._picker={id:this._picker.id,hsv:Ce(t,this._picker.hsv.h)},this._applyColor(this._picker.id,e))}_applyColor(e,t){const i=e.indexOf(":"),s=e.slice(0,i),n=e.slice(i+1);if("flat"===s)this._setFlat(n,t);else if("node"===s)this._setColor(n,t);else if("consumer"===s)this._setConsumerColor(Number(n),t);else if("stop"===s)this._setStopColor(Number(n),t);else if("indicator"===s){const[e,i]=n.split(":");this._setIndicatorColor(Number(e),i,t)}}_setFlat(e,t){if(!this._flat)return;const i=""===t.trim()?void 0:t;this._emit({...this._flat,[e]:i})}_setConsumerColor(e,t){if(!this._flat)return;const i=this._flat,s=Array.isArray(i.consumers)?[...i.consumers]:[];if(!Gd(s[e]))return;const{color:n,...o}=s[e];s[e]=""===t.trim()?o:{...o,color:t},this._emit({...i,consumers:s})}_setIndicatorColor(e,t,i){if(!this._flat)return;const s=this._flat,n=Array.isArray(s.consumers)?[...s.consumers]:[];if(!Gd(n[e]))return;const o=cd(n[e]),r=Gd(o.indicators)?{...o.indicators}:{},a=Gd(r[t])?r[t]:void 0;if(!a)return;const{color:l,...c}=a;r[t]=""===i.trim()?c:{...c,color:i},n[e]=Yd({...o,indicators:r}),this._emit({...s,consumers:n})}_socStops(){const e=this._flat?.soc_stops;if(null==e||""===e)return ve.map(e=>({...e}));return Array.isArray(e)&&e.length>=2&&e.every(e=>Gd(e)&&"number"==typeof e.at&&Number.isFinite(e.at)&&Bd(e.color))?e:void 0}_writeStops(e){this._flat&&this._emit({...this._flat,soc_stops:e})}_setStopColor(e,t){const i=this._socStops();""!==t.trim()&&i&&this._writeStops(i.map((i,s)=>s===e?{...i,color:t}:i))}_setStopAt(e,t){const i=this._socStops();if(!i||!Number.isFinite(t)||e<=0||e>=i.length-1)return;const s=i[e-1].at,n=i[e+1].at,o=Math.min(n,Math.max(s,Math.round(t)));return this._writeStops(i.map((t,i)=>i===e?{...t,at:o}:t)),o}_removeStop(e){const t=this._socStops();!t||t.length<=2||0===e||e===t.length-1||(this._remapColors("stop",t=>t<e?t:t===e?void 0:t-1),this._writeStops(t.filter((t,i)=>i!==e)))}_togglePicker(e,t){this._picker?.id!==e?this._picker={id:e,hsv:Ce(t,this._picker?.hsv.h??0)}:this._picker=void 0}_drag(e,t){const i=e.currentTarget;e.preventDefault(),e.stopPropagation(),i.setPointerCapture?.(e.pointerId);const s=e=>{if(!this._picker)return;const s=i.getBoundingClientRect(),n=s.width?Math.min(1,Math.max(0,(e.clientX-s.left)/s.width)):0,o=s.height?Math.min(1,Math.max(0,(e.clientY-s.top)/s.height)):0,r=this._picker.hsv;this._picker={id:this._picker.id,hsv:"hue"===t?{h:360*n,s:r.s||1,v:r.v||1}:{...r,s:n,v:1-o}}},n=()=>{i.removeEventListener("pointermove",s),i.removeEventListener("pointerup",n),i.removeEventListener("pointercancel",n),this._commitPicker()};i.addEventListener("pointermove",s),i.addEventListener("pointerup",n),i.addEventListener("pointercancel",n),s(e)}_pickerKeydown(e){if("Escape"===e.key)return this._picker=void 0,void e.stopPropagation();if(!this._picker)return;const t=e.target.classList.contains("hue"),i=e.shiftKey?10:1,s={...this._picker.hsv};switch(e.key){case"ArrowLeft":t?s.h-=i:s.s-=i/100;break;case"ArrowRight":t?s.h+=i:s.s+=i/100;break;case"ArrowUp":if(t)return;s.v+=i/100;break;case"ArrowDown":if(t)return;s.v-=i/100;break;default:return}e.preventDefault(),e.stopPropagation(),this._picker={id:this._picker.id,hsv:{h:(s.h%360+360)%360,s:Math.min(1,Math.max(0,t?s.s||1:s.s)),v:Math.min(1,Math.max(0,t?s.v||1:s.v))}},this._commitPicker()}_commitPicker(){this._picker&&this._applyColor(this._picker.id,Pe(this._picker.hsv))}_toggleColor(e){const t=new Set(this._openColors);t.delete(e)||t.add(e),this._openColors=t}render(){return this.hass&&this._config&&this._flat?V`${this._held?V`<p class="field-note held-note" role="alert">
            ${Fe("editor.held",this.hass,{message:this._held})}
          </p>`:H}${this._renderBody()}`:H}_renderBody(){if(!this.hass||!this._config||!this._flat)return H;this._notesFor!==this._config&&(this._notesFor=this._config,this._notes=this._notesOf(this._config));const e=Wh(this.hass,this._flat),t=e.findIndex(e=>e.name===od),i=e.findIndex(e=>e.name===nd),s=-1===i?e:e.slice(0,i),n=-1===t?s:s.slice(0,t),o=-1===t?[]:s.slice(t+1),r=-1===i?[]:e.slice(i+1),a=r.findIndex(e=>"icons"===e.name),l=-1===a?r.length:a;return V`${this._renderPieces(n)}${-1===t?H:this._renderSources()}${this._renderPieces(o)}${this._renderConsumers()}${this._renderPieces(r.slice(0,l))}${this._renderColors()}${this._renderPieces(r.slice(l))}`}_notesOf(e){const t=[];try{wi(e,this.hass,t)}catch{}const i=t.filter((e,i)=>t.findIndex(t=>t.field===e.field)===i);return new Map(i.flatMap(e=>{const t=Ah(e.field);if(!t)return[];const{min:i,max:s}=St[e.field.replace(/\[\d+\]/,"")]??{min:0},n="order"===e.reason?`editor.note_order_${t}`:`editor.note_${e.reason}`,o=Fe(n,this.hass,{min:i,max:s??""});return[[t,o===n?Fe("editor.note_order",this.hass):o]]}))}_form(e){const t=[];let i=[];for(const s of e){i.push(s);const e=Eh(s);if(!e.some(e=>Mh.has(e)))continue;const n=e.filter(e=>this._notes.has(e));t.push(V`${this._haForm(i)}${n.map(e=>V`<p class="field-note" role="note">${this._notes.get(e)}</p>`)}`),i=[]}return(i.length>0||0===t.length)&&t.push(this._haForm(i)),V`${t}`}_haForm(e){return V`
      <ha-form
        .hass=${this.hass}
        .data=${this._shownFlat()}
        .schema=${e}
        .computeLabel=${this._label}
        .computeHelper=${this._helper}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `}_renderPieces(e){const t=[];let i=[];for(const s of e)"expandable"===s.type?(i.length&&t.push(this._form(i)),i=[],t.push(this._renderSection(s))):i.push(s);return i.length&&t.push(this._form(i)),t}_renderParts(e){const t=e.parts??[e],i=e=>V`
      ${e.notice?V`<p class="section-notice" role="note">${e.notice}</p>`:H}
      ${ed(Nh(e.schema),this._form(e.schema))}
    `;return t[0]===e?[i(e)]:t.map(e=>V`<fieldset class="part">
        <legend class="part-title">${e.title}</legend>
        ${i(e)}
      </fieldset>`)}_renderSection(e){const t=String(e.name),i=this._builtSections.has(t),s=Fe(`editor_help.${t}`,this.hass),n=s===`editor_help.${t}`?"":s;return V`
      <ha-expansion-panel
        outlined
        class="section"
        data-section=${t}
        .expanded=${this._openPanels.has(t)}
        @expanded-changed=${e=>this._panelToggled(t,e)}
        @expanded-will-change=${e=>{e.target===e.currentTarget&&e.detail.expanded&&!i&&(this._builtSections=new Set([...this._builtSections,t]))}}
      >
        <div slot="header" role="heading" aria-level="3">${e.title}</div>
        <div class="section-content">
          ${n?V`<p class="section-description">${n}</p>`:H}
          ${i?this._renderParts(e):H}
        </div>
      </ha-expansion-panel>
    `}_sourceRows(){const e=this._flat?.solar_sources;return Array.isArray(e)?e:[]}_writeSources(e){this._flat&&this._emit({...this._flat,solar_sources:e})}_renderSources(){const e=e=>Fe(`editor.${e}`,this.hass),t=this._sourceRows();return V`
      <ha-expansion-panel
        outlined
        class="consumers-panel sources-panel"
        .expanded=${this._openPanels.has("solar_sources")}
        @expanded-changed=${e=>this._panelToggled("solar_sources",e)}
      >
        <div slot="header" role="heading" aria-level="3">${e("solar_sources")}</div>
        <div class="consumers">
          <p class="hint">${Fe("editor_help.solar_sources",this.hass)}</p>
          ${t.map((t,i)=>V`<div class="source">
              <ha-form
                .hass=${this.hass}
                .data=${t}
                .schema=${[{name:"entity",required:!0,selector:{entity:{filter:td}}},{name:"name",selector:{text:{}}},{name:"kwp",selector:{number:{...Sh("entities.solar.kwp"),step:.01,mode:"box"}}},{name:"icon",selector:{icon:{}}},{name:"excluded",selector:{boolean:{}}}]}
                .computeLabel=${this._sourceLabel}
                .computeHelper=${this._sourceHelper}
                @value-changed=${e=>{e.stopPropagation();const t=[...this._sourceRows()];t[i]=e.detail.value,this._writeSources(t)}}
              ></ha-form>
              <button
                class="remove"
                type="button"
                aria-label=${e("source_remove")}
                title=${e("source_remove")}
                @click=${()=>{const e=[...this._sourceRows()];e.splice(i,1),this._writeSources(e)}}
              >
                <ha-icon icon="mdi:close"></ha-icon>
              </button>
            </div>`)}
          <button
            class="add-consumer"
            type="button"
            @click=${()=>this._writeSources([...this._sourceRows(),{excluded:!1}])}
          >
            <ha-icon icon="mdi:plus"></ha-icon>${e("source_add")}
          </button>
        </div>
      </ha-expansion-panel>
    `}_consumerRows(){const e=this._flat?.consumers;return Array.isArray(e)?e:[]}_keysFor(e){for(;this._consumerKeys.length<e;)this._consumerKeys.push(this._nextConsumerKey++);return this._consumerKeys.length>e&&(this._consumerKeys.length=e),this._consumerKeys}_writeConsumers(e,t){this._flat&&(this._followKeys(t),this._consumerKeys=t,this._emit({...this._flat,consumers:e}))}_renderConsumers(){const e=e=>Fe(`editor.${e}`,this.hass),t=this._consumerRows(),i=this._keysFor(t.length);let s=0;const n=t.map((e,t)=>{const n=hd(e);n&&s++;const o=Gd(e)&&void 0!==e.type&&!(n&&1===s);return{row:e,index:t,key:i[t],colour:t-s,ignored:o}});return V`
      <ha-expansion-panel
        outlined
        class="consumers-panel"
        .expanded=${this._openPanels.has("consumers")}
        @expanded-changed=${e=>this._panelToggled("consumers",e)}
      >
        <div slot="header" role="heading" aria-level="3">${e("consumers")}</div>
        <div class="consumers">
          <p class="hint">${Fe("editor_help.consumers_list",this.hass)}</p>
          ${this._renderHeldWarning(t)}
          <ha-sortable handle-selector=".handle" @item-moved=${this._moveConsumer}>
            <div class="consumer-list">
              ${Zr(n,e=>e.key,e=>e.ignored?this._renderIgnored(e.row,e.index):hd(e.row)?this._renderRest(e.row,e.index,e.key):this._renderConsumer(e.row,e.index,e.key,e.colour))}
            </div>
          </ha-sortable>
          <button class="add-consumer" type="button" @click=${this._addConsumer}>
            <ha-icon icon="mdi:plus"></ha-icon>${e("consumer_add")}
          </button>
          <p class="hint">${e("colors_hint")}</p>
        </div>
      </ha-expansion-panel>
    `}_renderHeldWarning(e){const t=this._config?.max_consumers;if("number"!=typeof t||!Number.isFinite(t))return H;const i=new Set,s=e.filter(e=>{if(!Gd(e)||!Bd(e.entity)||i.has(e.entity))return!1;i.add(e.entity);const t=cd(e);if("always"===t.show)return!0;const s=kd(t.show,t.condition);return Boolean(s?.entity&&s.operator&&void 0!==s.value)}).length;return s<t?H:V`<p class="hint warn">
      ${Fe("editor_help.consumers_held_limit",this.hass,{held:s,limit:t})}
    </p>`}_renderConsumer(e,t,i,s){const n=e=>Fe(`editor.${e}`,this.hass),o=Gd(e)?e:{},r="string"==typeof o.entity?o.entity:"",a=this.hass?.states?.[r]?.attributes?.friendly_name,l="string"==typeof o.name&&o.name.trim()||"string"==typeof a&&a||r||n("consumer_new"),c=cd(o),d=Gd(c.indicators)?c.indicators:{},h=e=>Gd(d[e])&&Bd(d[e].entity),u=[h("ring")?n("badge_ring"):"",h("bar_top")||h("bar_bottom")?n("badge_bars"):"",h("fill")?n("badge_fill"):""].filter(Boolean),m=[u.length>0?`${n(1===u.length?"badge_indicator":"badge_indicators")} (${u.join(", ")})`:"",Array.isArray(d.values)&&d.values.some(e=>Gd(e)&&Bd(e.entity))?n("values"):""].filter(Boolean),f=xe,p="string"==typeof o.color&&""!==o.color.trim()?o.color:f[s%f.length];return V`
      <ha-expansion-panel
        outlined
        class="consumer"
        .expanded=${this._openConsumers.has(i)}
        @expanded-will-change=${e=>{e.target===e.currentTarget&&e.detail.expanded&&(this._builtConsumers.has(i)||(this._builtConsumers=new Set([...this._builtConsumers,i])))}}
        @expanded-changed=${e=>{if(e.target!==e.currentTarget)return;const t=new Set(this._openConsumers);e.detail.expanded?t.add(i):t.delete(i),this._openConsumers=t}}
      >
        <div slot="header" class="consumer-head">
          ${this._moveControls(t)}
          <ha-icon
            class="consumer-icon"
            icon=${"string"==typeof o.icon&&o.icon?o.icon:"mdi:flash"}
            style="color:${p}"
          ></ha-icon>
          <span class="consumer-title">
            <span class="consumer-name">${l}</span>
            ${r?V`<small>${r}</small>`:H}
          </span>
          ${m.length>0?V`<span class="badges">${m.map(e=>V`<span class="badge"><ha-icon icon="mdi:gauge"></ha-icon>${e}</span>`)}</span>`:H}
          <button
            class="remove"
            type="button"
            aria-label=${n("consumer_remove")}
            title=${n("consumer_remove")}
            @click=${e=>{e.stopPropagation(),this._removeConsumer(t)}}
            @keydown=${e=>{e.stopPropagation()}}
          >
            <ha-icon icon="mdi:close"></ha-icon>
          </button>
        </div>
        ${this._builtConsumers.has(i)?V`<div class="entry-body">${this._renderEntryForms(t,i,fd(o),!1)}</div>`:H}
      </ha-expansion-panel>
    `}_renderRest(e,t,i){const s=this._restView(e),n="string"==typeof s.name&&s.name.trim()||Fe("list.rest",this.hass),o=this._restColour()||be.rest;return V`
      <ha-expansion-panel
        outlined
        class="rest-entry"
        .expanded=${this._openConsumers.has(i)}
        @expanded-will-change=${e=>{e.target===e.currentTarget&&e.detail.expanded&&(this._builtConsumers.has(i)||(this._builtConsumers=new Set([...this._builtConsumers,i])))}}
        @expanded-changed=${e=>{if(e.target!==e.currentTarget)return;const t=new Set(this._openConsumers);e.detail.expanded?t.add(i):t.delete(i),this._openConsumers=t}}
      >
        <div slot="header" class="consumer-head">
          ${this._moveControls(t)}
          <ha-icon
            class="consumer-icon"
            icon=${"string"==typeof s.icon&&s.icon?s.icon:"mdi:cloud-question"}
            style="color:${o}"
          ></ha-icon>
          <span class="consumer-title">
            <span class="consumer-name">${n}</span>
            <small>${(e=>Fe(`editor.${e}`,this.hass))("rest_entry")}</small>
          </span>
        </div>
        ${this._builtConsumers.has(i)?V`<div class="entry-body">${this._renderEntryForms(t,i,fd(s),!0)}</div>`:H}
      </ha-expansion-panel>
    `}_renderEntryForms(e,t,i,s){const n=function(e,t,i=!1,s=!1){const n=t=>Fe(`editor.${t}`,e),o=Gd(t.condition)?t.condition:{},r="string"==typeof o.entity?o.entity:"",a=e.states?.[r]?.attributes?.options,l=rd(r)?["on","off"]:(Array.isArray(a)?a:[]).filter(e=>"string"==typeof e),c=ld(o.operator)?{name:"value",labelKey:"condition_values",selector:{select:{multiple:!0,custom_value:!0,mode:"list",options:l.map(e=>({value:e,label:e}))}}}:{name:"value",labelKey:"condition_number",selector:{number:{mode:"box",step:"any"}}},d=[{name:"position",selector:{select:{mode:"dropdown",options:[{value:"",label:n("position_sorted")},{value:"top",label:n("position_top")},{value:"bottom",label:n("position_bottom")}]}}},{name:"show",selector:{select:{mode:"dropdown",options:[{value:"",label:n("show_power")},{value:"always",label:n("show_always")},...i?[]:[{value:"condition",label:n("show_condition")}]]}}}];"condition"!==t.show||i||d.push({name:"condition",type:"grid",schema:[{name:"entity",labelKey:"",selector:{entity:{}}},{name:"operator",labelKey:"condition_operator",selector:{select:{mode:"dropdown",options:ad.map(([e,t],i)=>({value:e,label:`${t}  ${n(`operator_${i}`)}`}))}}},c]}),d.push({name:"highlight",labelKey:"highlight",selector:{select:{multiple:!0,mode:"list",options:[{value:"bold",label:n("highlight_bold")},{value:"band",label:n("highlight_band")}]}}}),d.push({name:"frame",labelKey:"entry_frame",selector:{boolean:{}},...s?{disabled:!0,helperKey:"entry_frame_all"}:{}});const h=Gd(t.indicators)?t.indicators:{},u=je.filter(e=>{const t=h[e];return Gd(t)&&Bd(t.entity)}),m=je.filter(e=>Gd(h[e]));return d.push({name:"indicators",type:"expandable",title:n("indicators"),expanded:m.length>0,schema:[...je.map(e=>({name:e,type:"expandable",title:n(`indicator_${e}`),expanded:m.includes(e),schema:[{name:"entity",labelKey:"indicator_entity",selector:{entity:{}}},{name:"label",labelKey:"indicator_label_"+("ring"===e?"ring":"other"),selector:{text:{}}},{name:"",type:"grid",schema:[{name:"min",labelKey:"indicator_min",selector:{number:{mode:"box",step:"any"}}},{name:"max",labelKey:"indicator_max",selector:{number:{mode:"box",step:"any"}}}]}]})),...i?[]:[{name:"idle_value",labelKey:"idle_value",selector:{select:{mode:"dropdown",options:[{value:"",label:n("idle_power")},...u.map(e=>({value:e,label:n(`indicator_${e}`)}))]}}}]]}),{basics:[...i?[]:[{name:"entity",required:!0,selector:{entity:{filter:td}}}],{name:"name",selector:{text:{}}},{name:"icon",selector:{icon:{}}},{name:"min_w",selector:{number:{...Sh("consumers.min_w"),mode:"box"}}}],display:d,energy:[{name:"indicators",type:"grid",schema:[{name:"in_energy",labelKey:"in_energy",selector:{boolean:{}}}]}]}}(this.hass,i,s,!0===this._flat?.list_consumer_frame),o=t=>V`<ha-form
      .hass=${this.hass}
      .data=${i}
      .schema=${t}
      .computeLabel=${this._consumerLabel}
      .computeHelper=${s?this._restHelper:this._consumerHelper}
      @value-changed=${t=>{t.stopPropagation(),s?this._setRest(e,t.detail.value):this._setConsumer(e,t.detail.value)}}
    ></ha-form>`;return V`${o(n.basics)}
      <ha-expansion-panel outlined class="display-panel">
        <!-- The title as an element of its own, as ha-form's groups do: the
             header property keeps room for a second line (Markus 09.11.2026). -->
        <div slot="header" role="heading" aria-level="4">
          ${Fe("editor.consumer_display",this.hass)}
        </div>
        <div class="display-body">
          ${ed(Nh(n.display),o(n.display))} ${this._renderValues(e,t,i,s)}
          ${o(n.energy)}
        </div>
      </ha-expansion-panel>`}_renderValues(e,t,i,s){const n=e=>Fe(`editor.${e}`,this.hass),o=Gd(i.indicators)?i.indicators:{},r=Array.isArray(o.values)?o.values:[],a=void 0!==customElements.get("ha-sortable"),l=[{name:"entity",selector:{entity:{}}},{name:"prefix",selector:{text:{}}},{name:"decimals",selector:xh(n)}],c=V`<div class="value-list">
      ${r.map((t,o)=>V`<div class="value-row">
          <div class="value-head">
          ${a?V`<ha-icon class="vhandle" icon="mdi:drag"></ha-icon>`:V`<span class="move">
                  ${[-1,1].map(t=>V`<button
                      type="button"
                      aria-label=${n(t<0?"value_up":"value_down")}
                      ?disabled=${o+t<0||o+t>=r.length}
                      @click=${()=>this._moveValue(e,i,s,o,o+t)}
                    >
                      <ha-icon icon=${t<0?"mdi:chevron-up":"mdi:chevron-down"}></ha-icon>
                    </button>`)}
                </span>`}
          <span class="value-title">${this._valuePlace(o,t)}</span>
          <button
            class="remove"
            type="button"
            aria-label=${n("value_remove")}
            title=${n("value_remove")}
            @click=${()=>this._removeValue(e,i,s,o)}
          >
            <ha-icon icon="mdi:close"></ha-icon>
          </button>
          </div>
          <ha-form
            .hass=${this.hass}
            .data=${function(e){const t=Gd(e)?e:{};return{...t,entity:"string"==typeof t.entity?t.entity:"",prefix:"string"==typeof t.prefix?t.prefix:"",decimals:void 0===t.decimals||null===t.decimals||""===t.decimals?"ha":String(t.decimals)}}(t)}
            .schema=${l}
            .computeLabel=${e=>n(`value_${e.name}`)}
            @value-changed=${t=>{t.stopPropagation(),this._setValue(e,i,s,o,t.detail.value)}}
          ></ha-form>
        </div>`)}
    </div>`,d=s?"rest":String(t);return V`<ha-expansion-panel
      outlined
      class="values-panel"
      .expanded=${this._valuesOpen.get(d)??r.length>0}
      @expanded-changed=${e=>{e.target===e.currentTarget&&this._valuesOpen.get(d)!==e.detail.expanded&&(this._valuesOpen=new Map([...this._valuesOpen,[d,e.detail.expanded]]))}}
    ><div slot="header" role="heading" aria-level="5">${n("values")}</div><div class="values">
      ${a?V`<ha-sortable
              handle-selector=".vhandle"
              @item-moved=${t=>{t.stopPropagation(),this._moveValue(e,i,s,t.detail.oldIndex,t.detail.newIndex)}}
              >${c}</ha-sortable
            >`:c}
      <button class="add-value" type="button" @click=${()=>this._addValue(e,i,s)}>
        <ha-icon icon="mdi:plus"></ha-icon>${n("value_add")}
      </button>
      <p class="hint">${Fe("editor_help.values",this.hass)}</p>
    </div></ha-expansion-panel>`}_valuePlace(e,t){const i=e=>Fe(`editor.${e}`,this.hass),s=Fe("editor.value_place",this.hass,{line:String(Math.floor(e/2)+1),side:i(e%2==0?"value_left":"value_right")});return!Gd(t)||!Bd(t.entity)?`${s} · ${i("value_placeholder")}`:s}_writeValues(e,t,i,s){const n=i?"rest":String(this._consumerKeys[e]);!0!==this._valuesOpen.get(n)&&(this._valuesOpen=new Map([...this._valuesOpen,[n,!0]]));const o=Gd(t.indicators)?t.indicators:{},r={...t,indicators:{...o,values:s}};i?this._setRest(e,r):this._setConsumer(e,r)}_writtenValues(e){const t=Gd(e.indicators)?e.indicators:{};return Array.isArray(t.values)?[...t.values]:[]}_setValue(e,t,i,s,n){const o=this._writtenValues(t);s>=o.length||JSON.stringify(yd(n))!==JSON.stringify(yd(o[s]))&&(o[s]=n,this._writeValues(e,t,i,o))}_addValue(e,t,i){this._writeValues(e,t,i,[...this._writtenValues(t),{}])}_removeValue(e,t,i,s){const n=this._writtenValues(t);s>=n.length||(n.splice(s,1),this._writeValues(e,t,i,n))}_moveValue(e,t,i,s,n){const o=this._writtenValues(t);if(s<0||s>=o.length||n<0||n>=o.length||s===n)return;const[r]=o.splice(s,1);o.splice(n,0,r),this._writeValues(e,t,i,o)}_renderIgnored(e,t){const i=e=>Fe(`editor.${e}`,this.hass);return V`
      <div class="ignored-entry">
        <div class="consumer-head">
          ${this._moveControls(t)}
          <ha-icon class="consumer-icon" icon="mdi:help-circle-outline"></ha-icon>
          <span class="consumer-title">
            <span class="consumer-name">type: ${String(e.type)}</span>
            <small>${i("entry_ignored")}</small>
          </span>
          <button
            class="remove"
            type="button"
            aria-label=${i("consumer_remove")}
            title=${i("consumer_remove")}
            @click=${()=>this._removeConsumer(t)}
          >
            <ha-icon icon="mdi:close"></ha-icon>
          </button>
        </div>
      </div>
    `}_restView(e){const t=this._flat??{},{[dd]:i,type:s,...n}=e;return Yd({...n,name:Bd(n.name)?n.name:t.rest_label,icon:Bd(n.icon)?n.icon:t.icon_rest})??{}}_restColour(){const e=this._flat??{},t=this._consumerRows().find(hd),i=t?.color;return"string"==typeof i&&""!==i.trim()?i:"string"==typeof e.color_rest?e.color_rest:""}_writeRest(e,t,i,s=[...this._consumerKeys]){if(!this._flat)return;const n=this._flat,o=Gd(e[t])?e[t]:{},{[dd]:r,...a}=o,l=[...e];l[t]=Yd({name:n.rest_label,icon:n.icon_rest,color:n.color_rest,...a,...i,type:"rest"}),this._followKeys(s),this._consumerKeys=s,this._emit({...n,consumers:l,rest_label:void 0,icon_rest:void 0,color_rest:void 0})}_setRest(e,t){const i=this._consumerRows(),s=Gd(i[e])?i[e]:{};if(JSON.stringify(fd(this._restView(s)))===JSON.stringify(t))return;const n=t.highlight,o=Array.isArray(n)?{...t,highlight:{...Ld(s.highlight,[...bd]),bold:n.includes("bold"),band:n.includes("band")}}:t,r=fd(this._restView(s)),a=Object.fromEntries(Object.keys(r).filter(e=>!(e in o)).map(e=>[e,void 0]));this._writeRest(i,e,{...a,...o,...pd(s,r,t)})}_moveControls(e){const t=e=>Fe(`editor.${e}`,this.hass);return customElements.get("ha-sortable")?V`<ha-icon
          class="handle"
          icon="mdi:drag"
          @click=${e=>e.stopPropagation()}
          @keydown=${e=>e.stopPropagation()}
        ></ha-icon>`:V`<span class="move">
          ${[-1,1].map(i=>V`<button
              type="button"
              aria-label=${t(i<0?"consumer_up":"consumer_down")}
              ?disabled=${e+i<0||e+i>=this._consumerRows().length}
              @click=${t=>{t.stopPropagation(),this._moveTo(e,e+i)}}
              @keydown=${e=>e.stopPropagation()}
            >
              <ha-icon icon=${i<0?"mdi:chevron-up":"mdi:chevron-down"}></ha-icon>
            </button>`)}
        </span>`}_setConsumer(e,t){const i=[...this._consumerRows()],s=i[e],n=Gd(s)&&JSON.stringify(fd(s))===JSON.stringify(t),o=t.highlight,r=Array.isArray(o)?{...t,highlight:{...Ld(Gd(s)?s.highlight:void 0,[...bd]),bold:o.includes("bold"),band:o.includes("band")}}:t,a=Gd(s)?s:{},{frame:l,...c}=r,d=Yd({...c,...pd(a,fd(a),t)})??{};i[e]=n?s:cd(d),this._writeConsumers(i,[...this._consumerKeys])}_removeConsumer(e){const t=[...this._consumerRows()],i=[...this._consumerKeys];t.splice(e,1),i.splice(e,1),this._writeConsumers(t,i)}_moveTo(e,t){const i=[...this._consumerRows()],s=[...this._consumerKeys];if(e===t||e>=i.length)return;const n=i.findIndex(hd);i.splice(t,0,...i.splice(e,1)),s.splice(t,0,...s.splice(e,1));const o=i.findIndex(hd);Gd(i[o])&&!0===i[o][dd]&&o!==n?this._writeRest(i,o,{},s):this._writeConsumers(i,s)}}Ih.properties={hass:{attribute:!1},_config:{state:!0},_flat:{state:!0},_openColors:{state:!0},_picker:{state:!0},_pickerMode:{state:!0},_openConsumers:{state:!0},_openPanels:{state:!0},_valuesOpen:{state:!0},_builtSections:{state:!0},_builtConsumers:{state:!0},_held:{state:!0}},Ih.styles=o`
    /* One PV source: its form, the remove button beside it (PV-9). */
    .source {
      display: flex;
      gap: 8px;
      align-items: flex-start;
      padding: 8px 0;
      border-bottom: 1px solid var(--divider-color);
    }

    .source ha-form {
      flex: 1;
    }

    /*
     * One gap between the panels, whoever draws them.
     *
     * The colours cannot live in the schema - ha-form has no row with a swatch
     * (C-1) - so the editor is three pieces: a form, the colours panel, a
     * second form for the icons. ha-form spaces its own rows and stops at the
     * last one, so the two seams between the pieces had no gap at all while
     * every other panel had one. 24 px is what ha-form puts between its rows.
     */
    :host {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    ha-form {
      display: block;
    }

    /* A top-level group, drawn as ha-form-expandable draws its own. */
    .section {
      display: block;
      --expansion-panel-content-padding: 0;
      border-radius: var(--ha-border-radius-md);
      --ha-card-border-radius: var(--ha-border-radius-md);
    }

    .section-content {
      padding: 12px;
    }

    .section-description {
      margin: 0 0 24px;
    }

    .part {
      margin: 0 0 16px;
      padding: 4px 12px 12px;
      border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.3));
      border-radius: 12px;
      min-width: 0;
    }

    .part:last-child {
      margin-bottom: 0;
    }

    .part-title {
      padding: 0 6px;
      font-size: 1.05em;
      font-weight: 500;
      color: var(--primary-color);
    }

    .field-note {
      margin: -8px 0 16px;
      padding: 0 16px;
      font-size: 0.9em;
      color: var(--error-color, #db4437);
    }

    .section-notice {
      margin: 0 0 16px;
      color: var(--error-color, #db4437);
    }

    /* The consumers (REQ E-4): one unfoldable entry each, its form inside. */
    .consumers {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 8px 0 4px;
    }

    .consumer-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    /* No padding around the content: it stays below the title when folded
       and pushes the name off the middle (16 px, Markus 09.11.2026). The room
       goes inside the content instead. */
    .consumer,
    .rest-entry {
      --expansion-panel-summary-padding: 0 8px 0 4px;
      --expansion-panel-content-padding: 0;
    }

    .entry-body {
      padding: 4px 12px 12px;
    }

    /* An entry the card skips (L-21): framed like the others, nothing to unfold. */
    .ignored-entry {
      border: 1px solid var(--divider-color);
      border-radius: var(--ha-card-border-radius, 12px);
      padding: 8px 8px 8px 4px;
      color: var(--secondary-text-color);
    }

    .consumer-head {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      width: 100%;
    }

    .handle {
      cursor: grab;
      color: var(--secondary-text-color);
      padding: 4px;
    }

    .consumer-icon {
      flex: none;
    }

    .consumer-title {
      display: flex;
      flex-direction: column;
      min-width: 0;
      flex: 1;
    }

    .consumer-name,
    .consumer-title small {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .consumer-title small {
      color: var(--secondary-text-color);
    }

    /* One badge below the other: indicators, then extra values. */
    .badges {
      flex: none;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
    }

    .badge {
      flex: none;
      display: inline-flex;
      align-items: center;
      gap: 2px;
      font-size: 0.8em;
      padding: 2px 8px;
      border-radius: 10px;
      color: var(--primary-color);
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.12);
      --mdc-icon-size: 14px;
    }

    .move {
      display: flex;
      flex-direction: column;
    }

    .move button {
      background: none;
      border: 0;
      padding: 0;
      cursor: pointer;
      color: var(--secondary-text-color);
      display: flex;
      --mdc-icon-size: 18px;
    }

    .move button:disabled {
      opacity: 0.3;
      cursor: default;
    }

    .remove,
    .add-consumer,
    .add-value {
      background: none;
      border: 0;
      cursor: pointer;
      color: var(--secondary-text-color);
      font: inherit;
    }

    .remove {
      flex: none;
      padding: 6px;
      border-radius: 50%;
      display: flex;
    }

    .add-consumer,
    .add-value {
      align-self: flex-start;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 18px;
      color: var(--primary-color);
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.12);
      font-weight: 500;
    }

    .remove:focus-visible,
    .add-consumer:focus-visible,
    .add-value:focus-visible {
      outline: 2px solid var(--primary-color);
    }

    /* Text values of an entry (LZ-10): below its form, one small form each. */
    .values {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 8px 0 4px;
    }

    /* "Display" of an entry and its groups (LZ-10): panels of the editor's
       own, looking like the groups of ha-form around them. */
    /* As ha-form's own groups: no padding around the content, which would
       stay below the title when folded (16 px measured, Markus 09.11.2026),
       the room inside the content instead. */
    .display-panel,
    .values-panel {
      display: block;
      --expansion-panel-content-padding: 0;
      border-radius: 6px;
      --ha-card-border-radius: 6px;
    }

    .display-panel {
      margin-top: 8px;
    }

    .display-body {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 12px;
    }

    .values-panel .values {
      padding: 0 12px 12px;
    }

    .value-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    /* One block per value: a frame around its three fields, a head line
       saying where it lands (Markus 09.11.2026). */
    .value-row {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 4px 8px 8px;
      border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.3));
      border-radius: 8px;
    }

    .value-head {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .value-title {
      flex: 1;
      min-width: 0;
      color: var(--secondary-text-color);
      font-size: 0.9em;
    }

    .value-row ha-form {
      min-width: 0;
    }

    .vhandle {
      flex: none;
      cursor: grab;
      color: var(--secondary-text-color);
    }

    .colors {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 8px 0 4px;
    }

    /* A plain checkbox, because this one is not a form field but a choice
       about whether the field below it exists at all. */
    .switch {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 2px 0 6px;
      cursor: pointer;
      font-size: 0.95em;
    }

    .switch input {
      accent-color: var(--primary-color);
      width: 18px;
      height: 18px;
      margin: 0;
    }

    .hint.warn {
      color: var(--warning-color, #ffa600);
    }

    .hint {
      margin: 0 0 4px;
      color: var(--secondary-text-color);
      font-size: 0.85em;
    }

    /* Name and colour first; the CSS field folds out under them. Seven text
       fields at once are a wall - and most of them are never touched. */
    /* Which of the three kinds of colour follows. */
    .group {
      margin: 14px 0 2px;
      color: var(--secondary-text-color);
      font-size: 0.8em;
      font-weight: 500;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .at {
      display: inline-flex;
      align-items: baseline;
      gap: 2px;
      font-variant-numeric: tabular-nums;
    }

    .at .percent {
      width: 3.4em;
      padding: 2px 4px;
      border: none;
      border-bottom: 1px solid var(--divider-color, #c8c8c8);
      border-radius: 4px 4px 0 0;
      background: var(--secondary-background-color, rgba(127, 127, 127, 0.1));
      color: var(--primary-text-color);
      font: inherit;
      font-variant-numeric: tabular-nums;
    }

    .at .fixed {
      display: inline-block;
      width: 3.4em;
      padding: 2px 4px;
      color: var(--secondary-text-color);
    }

    .at .unit {
      color: var(--secondary-text-color);
    }

    .add {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-top: 8px;
      padding: 6px 10px 6px 6px;
      border: none;
      border-radius: 16px;
      background: none;
      color: var(--primary-color);
      font: inherit;
      font-size: 0.9em;
      cursor: pointer;
    }

    .add:hover {
      background: var(--divider-color, rgba(0, 0, 0, 0.08));
    }

    .add ha-icon {
      --mdc-icon-size: 18px;
    }

    .color {
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
      padding-bottom: 6px;
    }

    .color:last-child {
      border-bottom: none;
    }

    .head {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .head .name {
      flex: 1;
      min-width: 0;
    }

    /* What is set, in the notation it was written in - so a theme variable is
       readable without folding the row out. */
    .head .css {
      max-width: 42%;
      color: var(--secondary-text-color);
      font-family: var(--code-font-family, ui-monospace, monospace);
      font-size: 0.8em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .more {
      flex: none;
      padding: 4px 2px;
      border: none;
      background: none;
      color: var(--primary-color);
      font: inherit;
      font-size: 0.8em;
      font-family: var(--code-font-family, ui-monospace, monospace);
      cursor: pointer;
      white-space: nowrap;
    }

    .body {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 0 2px 40px;
    }

    /* Wins over the display above, which the UA rule alone would not. */
    .body[hidden] {
      display: none;
    }

    .body ha-textfield {
      flex: 1;
      min-width: 0;
    }

    /* The swatch is a button now: it opens the wheel below, in this shadow root,
       where the surrounding dialog can see what is going on. */
    .swatch {
      flex: none;
      width: 30px;
      height: 30px;
      padding: 0;
      border: 1px solid var(--divider-color, #c8c8c8);
      border-radius: 7px;
      cursor: pointer;
    }

    .scrim {
      position: fixed;
      inset: 0;
      z-index: 1;
    }

    /* Only the row being picked is lifted over the scrim. */
    .color.picking {
      position: relative;
      z-index: 2;
    }

    .picker {
      margin: 8px 0 2px;
      padding: 10px;
      border: 1px solid var(--divider-color, #c8c8c8);
      border-radius: 10px;
      background: var(--card-background-color, var(--ha-card-background, #fff));
      box-shadow: var(--ha-card-box-shadow, 0 4px 14px rgba(0, 0, 0, 0.22));
      display: flex;
      flex-direction: column;
      gap: 10px;
      touch-action: none;
    }

    .picker .sv {
      position: relative;
      height: 128px;
      border-radius: 7px;
      cursor: crosshair;
      background:
        linear-gradient(to top, #000, transparent),
        linear-gradient(to right, #fff, hsl(var(--hue) 100% 50%));
    }

    .picker .hue {
      position: relative;
      height: 15px;
      border-radius: 8px;
      cursor: ew-resize;
      background: linear-gradient(
        to right,
        #f00 0%,
        #ff0 17%,
        #0f0 33%,
        #0ff 50%,
        #00f 67%,
        #f0f 83%,
        #f00 100%
      );
    }

    .picker .knob {
      position: absolute;
      width: 13px;
      height: 13px;
      margin: -7px 0 0 -7px;
      border: 2px solid #fff;
      border-radius: 50%;
      box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.45);
      pointer-events: none;
    }

    .picker .hue .knob {
      top: 50%;
    }

    .picker :is(.sv, .hue):focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }

    .picker .foot {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .picker .foot .chip {
      width: 18px;
      height: 18px;
      border-radius: 5px;
      border: 1px solid var(--divider-color, #c8c8c8);
    }

    .picker .foot .hex {
      flex: 1;
      min-width: 0;
      padding: 4px 6px;
      border: none;
      border-bottom: 1px solid var(--divider-color, #c8c8c8);
      border-radius: 4px 4px 0 0;
      background: var(--secondary-background-color, rgba(127, 127, 127, 0.1));
      color: var(--primary-text-color);
      font-family: var(--code-font-family, ui-monospace, monospace);
      font-size: 0.85em;
    }

    .picker .foot .hex:focus {
      outline: none;
      border-bottom-color: var(--primary-color);
    }

    .picker .foot .reading {
      flex: 1;
      min-width: 0;
      font-family: var(--code-font-family, ui-monospace, monospace);
      font-size: 0.85em;
      color: var(--secondary-text-color);
    }

    .modes {
      flex: none;
      display: flex;
      border: 1px solid var(--divider-color, #c8c8c8);
      border-radius: 6px;
      overflow: hidden;
    }

    .mode {
      padding: 3px 7px;
      border: none;
      background: none;
      color: var(--secondary-text-color);
      font: inherit;
      font-size: 0.7em;
      letter-spacing: 0.04em;
      cursor: pointer;
    }

    .mode[aria-pressed="true"] {
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }

    .channels {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .channel {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .channel .tag {
      flex: none;
      width: 1.2em;
      color: var(--secondary-text-color);
      font-size: 0.85em;
      text-align: center;
    }

    .channel .range {
      flex: 1;
      min-width: 0;
      accent-color: var(--primary-color);
    }

    .channel .number {
      flex: none;
      width: 3.6em;
      padding: 2px 4px;
      border: none;
      border-bottom: 1px solid var(--divider-color, #c8c8c8);
      border-radius: 4px 4px 0 0;
      background: var(--secondary-background-color, rgba(127, 127, 127, 0.1));
      color: var(--primary-text-color);
      font: inherit;
      font-size: 0.85em;
      font-variant-numeric: tabular-nums;
    }

    .used .cap {
      display: block;
      margin-bottom: 5px;
      color: var(--secondary-text-color);
      font-size: 0.75em;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .used .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      /* Five rows of 22 px chips plus their gaps - beyond that it scrolls,
         so the popup cannot grow past the dialog. */
      max-height: 140px;
      overflow-y: auto;
    }

    .used .chip {
      width: 22px;
      height: 22px;
      padding: 0;
      border: 1px solid var(--divider-color, #c8c8c8);
      border-radius: 6px;
      cursor: pointer;
    }

    .used .chip:hover {
      transform: scale(1.12);
    }

    .reset {
      flex: none;
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      padding: 0;
      border: none;
      border-radius: 50%;
      background: none;
      color: var(--secondary-text-color);
      cursor: pointer;
    }

    .reset:hover:not([disabled]) {
      background: var(--divider-color, rgba(0, 0, 0, 0.1));
    }

    .reset[disabled] {
      opacity: 0.3;
      cursor: default;
    }
  `,customElements.get(ki)||customElements.define(ki,Ih);var Lh=Object.freeze({__proto__:null,consumerView:cd,fieldOwner:ph});export{Ke as ConfigError};
