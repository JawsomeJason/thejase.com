/**
 * Puts the shared parts into the code of a thing, so that the file people copy runs alone. A line "// shared: drag.js" or "/* shared: formed.css *\/" stands where the part goes.
 * @param {string} code
 * @param {(name: string) => string} partOf
 */
export const putIn = (code, partOf) =>
  code.replace(/^( *)(?:\/\/|\/\*) shared: (\S+)(?: \*\/)?$/gm, (_, indent, name) => partOf(name).trimEnd().replace(/^(?=.)/gm, indent));
