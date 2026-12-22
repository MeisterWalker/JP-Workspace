(function (prototype) {
  'use strict';
  const { start, mountPlaybook } = prototype;
  start((container, access) => mountPlaybook(container, access, {}));
})(globalThis.JPChatPlaybooksPrototype);
