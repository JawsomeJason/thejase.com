/* How a lower layer speaks up without knowing who listens: close, changed, moved. */

const listeners = {};
export const on = (name, run) => (listeners[name] ??= []).push(run);
export const tell = (name) => listeners[name]?.forEach((run) => run());
