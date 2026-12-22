// An error the browser may see. "code" is a fixed word, never a message from
// another service, so nothing private can leak through it.
export class Fail extends Error {
  constructor(status, code, extra = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}
