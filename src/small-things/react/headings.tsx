"use client";

import { createContext, useContext, type ComponentProps } from "react";

// <Section>
//   <Heading>Lake cabin</Heading>          h1
//   <Section>
//     <Heading>Kitchen</Heading>           h2
//     <CoffeeMachine />                    its own <Section> and <Heading> become h3
//   </Section>
// </Section>

type SectionProps = ComponentProps<"section"> & {
  /** Headings inside count from here. `base` alone means 0, for a part that starts a page of its own, such as a dialog. */
  base?: 0 | 1 | 2 | 3 | 4 | 5 | boolean;
};
type HeadingProps = ComponentProps<"h1"> & { level?: 1 | 2 | 3 | 4 | 5 | 6 };

const Base = createContext<number | null>(null);

export function Section({ base = false, ...props }: SectionProps) {
  const outer = useContext(Base);
  const nested = outer === null ? 0 : outer + 1;
  const own = typeof base === "number" ? base : base ? 0 : nested;
  return (
    <Base.Provider value={own}>
      <section {...props} />
    </Base.Provider>
  );
}

export function Heading({ level = 1, ...props }: HeadingProps) {
  const base = useContext(Base) ?? 0;
  // HTML has no h7. Everything deeper stays an h6.
  const Tag = `h${Math.min(base + level, 6)}` as "h1";
  return <Tag {...props} />;
}

type AliasProps = Omit<HeadingProps, "level">;
export const H1 = (props: AliasProps) => <Heading {...props} level={1} />;
export const H2 = (props: AliasProps) => <Heading {...props} level={2} />;
export const H3 = (props: AliasProps) => <Heading {...props} level={3} />;
export const H4 = (props: AliasProps) => <Heading {...props} level={4} />;
export const H5 = (props: AliasProps) => <Heading {...props} level={5} />;
export const H6 = (props: AliasProps) => <Heading {...props} level={6} />;
