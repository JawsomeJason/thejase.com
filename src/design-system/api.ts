import ts from "typescript";

export interface Prop {
  name: string;
  type: string;
  isRequired: boolean;
  alternative?: string;
  fallback?: string;
  says: string;
}
export interface Slot { name: string; says: string }
export interface PublicProperty { name: string; fallback: string; says: string }
export interface Api {
  props: Prop[];
  nativeElements: string[];
  slots: Slot[];
  properties: PublicProperty[];
}

interface Member { name: string; type: string; isOptional: boolean; says: string }
interface Shape { members: Member[]; nativeElements: string[] }

const NOTHING = new Set(["undefined", "never", "false"]);

function shapesOf(type: ts.TypeNode, types: Map<string, ts.TypeNode>, file: ts.SourceFile): Shape[] {
  if (ts.isParenthesizedTypeNode(type)) return shapesOf(type.type, types, file);
  if (ts.isUnionTypeNode(type)) return type.types.flatMap((part) => shapesOf(part, types, file));
  if (ts.isIntersectionTypeNode(type))
    return type.types.reduce<Shape[]>(
      (before, part) => before.flatMap((one) => shapesOf(part, types, file).map((other) => ({ members: [...one.members, ...other.members], nativeElements: [...one.nativeElements, ...other.nativeElements] }))),
      [{ members: [], nativeElements: [] }],
    );
  if (ts.isTypeLiteralNode(type))
    return [{
      nativeElements: [],
      members: type.members.filter(ts.isPropertySignature).map((member) => ({
        name: (ts.isStringLiteral(member.name) ? member.name.text : member.name.getText(file)),
        type: member.type?.getText(file) ?? "unknown",
        isOptional: Boolean(member.questionToken),
        says: ts.getJSDocCommentsAndTags(member).map((doc) => (ts.isJSDoc(doc) && typeof doc.comment === "string" ? doc.comment : "")).join(" ").trim(),
      })),
    }];
  if (ts.isTypeReferenceNode(type)) {
    const name = type.typeName.getText(file);
    const known = types.get(name);
    if (known) return shapesOf(known, types, file);
    const [first] = type.typeArguments ?? [];
    if (name === "HTMLAttributes" && first) return [{ members: [], nativeElements: [first.getText(file).replaceAll('"', "")] }];
    if (name === "Omit" && first) return shapesOf(first, types, file);
  }
  throw new Error(`The page of a component cannot read the type ${type.getText(file)}. Teach src/design-system/api.ts, or write the type in a simpler way.`);
}

const isRefusal = (type: string) => NOTHING.has(type) || /^"[A-Z].* .*"$/.test(type);

export function apiOf(source: string): Api {
  const [, head = "", rest = ""] = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  const file = ts.createSourceFile("component.ts", head, ts.ScriptTarget.Latest, true);
  const types = new Map(file.statements.filter(ts.isTypeAliasDeclaration).map((one) => [one.name.text, one.type]));
  const props = types.get("Props");
  if (!props && source.includes("Astro.props")) throw new Error("A component of the design system that reads Astro.props needs a type Props");
  const shapes = props ? shapesOf(props, types, file) : [];

  const fallbacks = new Map<string, string>();
  for (const statement of file.statements)
    if (ts.isVariableStatement(statement))
      for (const { name, initializer } of statement.declarationList.declarations)
        if (ts.isObjectBindingPattern(name) && initializer?.getText(file) === "Astro.props")
          for (const { name: local, propertyName, initializer: value } of name.elements) if (value) fallbacks.set((propertyName ?? local).getText(file), value.getText(file).replace(/^"(.*)"$/, "$1"));

  const askedInPlaceOf = ({ members }: Shape, prop: string) => {
    const others = shapes.filter((shape) => shape.members.some((member) => member.name === prop && !isRefusal(member.type)));
    return members.find((member) => !member.isOptional && others.every((shape) => shape.members.every((other) => other.name !== member.name || other.isOptional)));
  };

  const names = [...new Set(shapes.flatMap(({ members }) => members.map(({ name }) => name)))];
  const rows = names.flatMap((name): Prop[] => {
    const each = shapes.map(({ members }) => members.find((member) => member.name === name && !isRefusal(member.type)));
    const taken = each.filter((member) => member !== undefined);
    if (!taken.length) return [];
    const says = taken.find((member) => member.says)?.says ?? "";
    if (!says) throw new Error(`The prop ${name} has no comment, so its page would say nothing about it`);
    return [{
      name,
      says,
      type: [...new Set(taken.map(({ type }) => type.replace(/^typeof LucideIcon$/, "Lucide icon")))].join(" | "),
      isRequired: each.every((member) => member && !member.isOptional),
      alternative: taken.some(({ isOptional }) => !isOptional) ? shapes.filter((_, at) => !each[at]).map((shape) => askedInPlaceOf(shape, name))[0]?.name : undefined,
      fallback: fallbacks.get(name),
    }];
  });

  const [markup = "", style = ""] = rest.split(/<style\b[^>]*>/);
  return {
    props: rows.sort((one, other) => Number(other.isRequired) - Number(one.isRequired)),
    nativeElements: [...new Set(shapes.flatMap(({ nativeElements }) => nativeElements))],
    slots: [...new Map([...markup.matchAll(/<slot(?:\s+name="([\w-]+)")?|Astro\.slots\.has\("([\w-]+)"\)/g)].toReversed().map((found) => [found[1] ?? found[2] ?? "default", found.index]))].map(([name, index]) => {
      const says = [...markup.slice(0, index).matchAll(/\{\/\*([\s\S]*?)\*\/\}/g)].at(-1)?.[1]?.trim();
      if (!says) throw new Error(`The slot ${name} has no comment before it, so its page would say nothing about it`);
      return { name, says };
    }),
    properties: propertiesOf(style),
  };
}

export const propertiesOf = (style: string): PublicProperty[] =>
  [...style.matchAll(/^\s*(--(?!_|thejase-)[\w-]+):\s*([^;]+);(?:\s*\/\*\s*(.*?)\s*\*\/)?/gm)].map(([, name = "", fallback = "", says]) => {
    if (!says) throw new Error(`The custom property ${name} has no comment, so its page would say nothing about it. Begin its name with --_ if it is private.`);
    return { name, fallback, says };
  });
