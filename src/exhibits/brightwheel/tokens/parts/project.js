export const ROOM = "src/components/RoomCard.jsx";
const text = (s) => s.replaceAll("´", "`").replaceAll("§", "$").trimStart();

const FILES = {
  ".vscode/extensions.json": `
{
  "recommendations": [
    "brightwheel.design-tokens",
    "jpoissonnier.vscode-styled-components",
    "dbaeumer.vscode-eslint"
  ]
}
`,
  "src/components/Avatar.jsx": `
import React from 'react';
import styled from 'styled-components';

import { colors, fontWeights } from '../styles';

const Circle = styled.span´
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: §{colors.background};
  color: §{colors.text};
  font-weight: §{fontWeights.semibold};
´;

export default function Avatar({ name }) {
  return <Circle aria-hidden="true">{name.charAt(0)}</Circle>;
}
`,
  "src/components/CheckInButton.jsx": `
import React from 'react';
import styled from 'styled-components';

import { colors, fontSizes, fontWeights } from '../styles';

const Button = styled.button´
  padding: 8px 16px;
  border: 0;
  border-radius: 4px;
  background: §{colors.primary};
  color: §{colors.surface};
  font-size: §{fontSizes.body};
  font-weight: §{fontWeights.semibold};
´;

export default function CheckInButton({ onCheckIn }) {
  return (
    <Button type="button" onClick={onCheckIn}>
      Check in
    </Button>
  );
}
`,
  [ROOM]: `
import React from 'react';
import styled from 'styled-components';

import { colors, fontSizes } from '../styles';
import Avatar from './Avatar';

const Card = styled.article´
  padding: 16px;
  border: 1px solid §{colors.border};
  background: §{colors.surface};
´;

const Name = styled.h3´
  margin: 0 0 4px;
  color: ;
  font-size: ;
  font-weight: ;
´;

const Count = styled.p´
  margin: 0;
  color: §{colors.textLight};
  font-size: §{fontSizes.caption};
´;

export default function RoomCard({ name, present, total }) {
  return (
    <Card>
      <Avatar name={name} />
      <Name>{name}</Name>
      <Count>
        {present} of {total} checked in
      </Count>
    </Card>
  );
}
`,
  "src/styles/colors.js": `
const colors = {
  /** Main buttons, links and the selected tab. #4A58B0 */
  primary: '#4A58B0',

  /** Second buttons and progress. #00B9BB */
  secondary: '#00B9BB',

  /** New messages and badges. #F646A9 */
  accent: '#F646A9',

  /** Needs attention, but nothing is wrong. #FEA144 */
  warning: '#FEA144',

  /** Headings and body text. #54535A */
  text: '#54535A',

  /** Captions and help text, on white only. #6E6E73 */
  textLight: '#6E6E73',

  /** Lines around cards and fields. #D9D9DE */
  border: '#D9D9DE',

  /** The page behind the cards. #F1F1F1 */
  background: '#F1F1F1',

  /** Cards, and text on primary. #FFFFFF */
  surface: '#FFFFFF',
};

export default colors;
`,
  "src/styles/index.js": `
export { default as colors } from './colors';
export { fontSizes, fontWeights } from './typography';
`,
  "src/styles/typography.js": `
export const fontSizes = {
  /** Page titles. One on a page. 32px */
  heading: '32px',

  /** Section titles. 24px */
  title: '24px',

  /** Card titles. 20px */
  subtitle: '20px',

  /** Text, buttons and fields. 16px */
  body: '16px',

  /** Captions and help text. 14px */
  caption: '14px',
};

export const fontWeights = {
  /** Body text. 400 */
  regular: 400,

  /** Labels and tabs. 500 */
  medium: 500,

  /** Buttons and titles. 600 */
  semibold: 600,
};
`,
  "package.json": `
{
  "name": "web",
  "private": true,
  "scripts": {
    "start": "webpack serve",
    "test": "jest"
  },
  "dependencies": {
    "react": "^16.13.1",
    "react-dom": "^16.13.1",
    "styled-components": "^5.2.0"
  }
}
`,
  "README.md": `
# web

Install the recommended extensions when the editor asks.

- ´yarn start´ runs the app
- ´yarn test´ runs the tests
`,
};
export const docs = {};
export function restore() {
  for (const [path, raw] of Object.entries(FILES)) {
    const content = text(raw);
    docs[path] = {
      path,
      name: path.split("/").pop(),
      text: content,
      saved: content,
      head: content,
      undo: [],
      redo: [],
      a: 0,
      b: 0,
      back: false,
      top: 0,
      left: 0,
      pairs: [],
      eol: "LF",
      tab: 2,
    };
  }
  const room = docs[ROOM];
  room.head = room.text.replace(/\n {2}color: ;\n.*\n.*/, "");
  room.a = room.b = room.text.indexOf("color: ;") + 7;
}
restore();
