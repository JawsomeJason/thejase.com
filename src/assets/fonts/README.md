# Fonts

Every font is cut down to the characters that the site needs. `brands/` has the fonts of the site and of the companies, and `print/` has the cuts for paper. [THIRD-PARTY.md](../../../THIRD-PARTY.md) names the license of each.

Some licenses reserve the name of the font for the whole font. A file that is cut down gets another name then, inside the file and in the CSS. `scripts/check-fonts.mjs` stops when one still has the reserved name.

## The LCARS resume

`lcars/` has the four files of `/resume-lcars/`, and the small LCARS panel uses three of them: Antonio version 1 and Lato 2.015, the versions that Jason set the resume in. The versions on Google Fonts are up to 7 pt narrower per line, so do not swap them.

Both names are reserved, so the smaller files are called "Resume Narrow" and "Resume Text". To add a character, add it to `--unicodes`, and set the names again. Install `fonttools` and `brotli` for Python first.

```bash
pyftsubset Antonio-Regular.ttf --unicodes="U+20-7E,U+A0,U+2013,U+2019" --layout-features=kern,liga --no-hinting --name-IDs=0,1,2,4,6,13,14 --output-file=/tmp/narrow.ttf
python - /tmp/narrow.ttf "Resume Narrow" Regular lcars/resume-narrow-400.woff2 <<'EOF'
import sys
from fontTools.ttLib import TTFont
source, family, style, target = sys.argv[1:]
font = TTFont(source)
names = {1: family, 2: style, 4: f"{family} {style}", 6: f"{family.replace(' ', '')}-{style}"}
for record in font["name"].names:
    if record.nameID in names:
        record.string = names[record.nameID]
font.flavor = "woff2"
font.save(target)
EOF
```
