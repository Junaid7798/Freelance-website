begin;
do $$
declare
  -- The block between the markers is copied from tests/fixtures/builder-appearance-cases.json; tests/builder-appearance-parity.test.cjs fails if they differ.
  -- BEGIN SHARED CASES
  cases jsonb := $cases${
 "profile": {
  "id": "appearance-test",
  "username": "appearance-test",
  "displayName": "Creator",
  "bio": "",
  "avatarUrl": "",
  "socials": [],
  "blocks": [
   {
    "id": "one",
    "type": "link",
    "title": "One",
    "destinationUrl": "https://example.com",
    "sortOrder": 0,
    "isActive": true,
    "metadata": {
     "section": "first"
    }
   },
   {
    "id": "two",
    "type": "link",
    "title": "Two",
    "destinationUrl": "https://example.com/two",
    "sortOrder": 1,
    "isActive": true,
    "metadata": {
     "section": "second"
    }
   }
  ],
  "pageLayout": {
   "version": 2,
   "enabled": true,
   "sections": [
    {
     "id": "first",
     "arrangement": "list"
    },
    {
     "id": "second",
     "arrangement": "grid"
    }
   ],
   "canvas": {
    "version": 1,
    "sections": []
   }
  }
 },
 "valid": [
  {
   "name": "empty appearance",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "empty style objects are preserved",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {}
     }
    ],
    "sections": [
     {
      "sectionId": "first",
      "style": {}
     }
    ],
    "header": {},
    "presets": []
   }
  },
  {
   "name": "every block style key",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "surface": "outline",
       "fill": "surface",
       "ink": "#0a0a0a",
       "border": "accent",
       "borderWeight": "strong",
       "radius": "pill",
       "padding": "l",
       "shadow": "hard",
       "titleFont": "display",
       "titleScale": "xl",
       "titleWeight": "bold",
       "titleCase": "upper",
       "align": "center",
       "imageFit": "contain"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "every colour token and a lowercase hex",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "fill": "ink",
       "ink": "muted",
       "border": "line"
      }
     },
     {
      "blockId": "two",
      "style": {
       "fill": "page",
       "ink": "accent",
       "border": "#00ff7f"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "every section style key",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [
     {
      "sectionId": "first",
      "style": {
       "fill": "#112233",
       "ink": "page",
       "padding": "none",
       "divider": "both",
       "accentRule": true,
       "headingScale": "s"
      }
     },
     {
      "sectionId": "second",
      "style": {
       "accentRule": false,
       "divider": "top"
      }
     }
    ],
    "presets": []
   }
  },
  {
   "name": "every header style key",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "header": {
     "nameScale": "display",
     "nameFont": "display",
     "rule": "accent-top"
    },
    "presets": []
   }
  },
  {
   "name": "presets with spaces, forty units and emoji",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "quiet-card",
      "name": "Quiet card",
      "style": {
       "surface": "card",
       "radius": "m"
      }
     },
     {
      "id": "x",
      "name": "😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀",
      "style": {}
     },
     {
      "id": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "name": "abcdefghijabcdefghijabcdefghijabcdefghij",
      "style": {
       "shadow": "soft"
      }
     },
     {
      "id": "zero-width",
      "name": "​Name​",
      "style": {
       "padding": "none"
      }
     }
    ]
   }
  }
 ],
 "invalid": [
  {
   "name": "version 2",
   "appearance": {
    "version": 2,
    "blocks": [],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "version as a string",
   "appearance": {
    "version": "1",
    "blocks": [],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "missing version",
   "appearance": {
    "blocks": [],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "unknown top-level key",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [],
    "theme": {}
   }
  },
  {
   "name": "missing blocks",
   "appearance": {
    "version": 1,
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "missing sections",
   "appearance": {
    "version": 1,
    "blocks": [],
    "presets": []
   }
  },
  {
   "name": "missing presets",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": []
   }
  },
  {
   "name": "blocks as an id-keyed object",
   "appearance": {
    "version": 1,
    "blocks": {
     "one": {}
    },
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "appearance is an array",
   "appearance": []
  },
  {
   "name": "appearance is null",
   "appearance": null
  },
  {
   "name": "appearance is a string",
   "appearance": "none"
  },
  {
   "name": "null header",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "header": null,
    "presets": []
   }
  },
  {
   "name": "unknown header key",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "header": {
     "nameSize": "m"
    },
    "presets": []
   }
  },
  {
   "name": "unknown header value",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "header": {
     "rule": "above"
    },
    "presets": []
   }
  },
  {
   "name": "block entry with an extra key",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {},
      "note": "x"
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "block entry without a style",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one"
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "block style as an array",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": []
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "block style as null",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": null
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "unknown block style key",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "opacity": "m"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "section-only key on a block",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "divider": "top"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "block-only key on a section",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [
     {
      "sectionId": "first",
      "style": {
       "surface": "card"
      }
     }
    ],
    "presets": []
   }
  },
  {
   "name": "unknown enum value",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "surface": "glass"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "uppercase enum value",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "radius": "M"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "enum as a number",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "padding": 1
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "enum as null",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "shadow": null
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "enum as an array",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "shadow": [
        "soft"
       ]
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "free number for radius",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "radius": 12
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "uppercase hex",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "fill": "#AABBCC"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "short hex",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "fill": "#abc"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "eight digit hex",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "fill": "#aabbccdd"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "hex without a hash",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "fill": "aabbcc"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "non-hex digits",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "fill": "#gggggg"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "named colour",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "fill": "red"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "declaration injection",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "fill": "red;}x{"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "url function",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "ink": "url(https://example.com/x.png)"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "expression function",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "border": "expression(alert(1))"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "var function",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "fill": "var(--profile-ink)"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "hex followed by a semicolon",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "fill": "#aabbcc;"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "hex followed by a newline",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "fill": "#aabbcc\n"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "token with a leading space",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "ink": " ink"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "uppercase token",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "ink": "INK"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "colour as a number",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "ink": 0
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "empty colour",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {
       "ink": ""
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "duplicate block entries",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "one",
      "style": {}
     },
     {
      "blockId": "one",
      "style": {
       "padding": "s"
      }
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "dangling block",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "missing",
      "style": {}
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "block id with different case",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "ONE",
      "style": {}
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "block id with padding",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": " one",
      "style": {}
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "block id as a number",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": 1,
      "style": {}
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "empty block id",
   "appearance": {
    "version": 1,
    "blocks": [
     {
      "blockId": "",
      "style": {}
     }
    ],
    "sections": [],
    "presets": []
   }
  },
  {
   "name": "duplicate section entries",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [
     {
      "sectionId": "first",
      "style": {}
     },
     {
      "sectionId": "first",
      "style": {}
     }
    ],
    "presets": []
   }
  },
  {
   "name": "dangling section",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [
     {
      "sectionId": "missing",
      "style": {}
     }
    ],
    "presets": []
   }
  },
  {
   "name": "section id with different case",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [
     {
      "sectionId": "First",
      "style": {}
     }
    ],
    "presets": []
   }
  },
  {
   "name": "accent rule as a string",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [
     {
      "sectionId": "first",
      "style": {
       "accentRule": "true"
      }
     }
    ],
    "presets": []
   }
  },
  {
   "name": "accent rule as null",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [
     {
      "sectionId": "first",
      "style": {
       "accentRule": null
      }
     }
    ],
    "presets": []
   }
  },
  {
   "name": "nine presets",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "p1",
      "name": "1",
      "style": {}
     },
     {
      "id": "p2",
      "name": "2",
      "style": {}
     },
     {
      "id": "p3",
      "name": "3",
      "style": {}
     },
     {
      "id": "p4",
      "name": "4",
      "style": {}
     },
     {
      "id": "p5",
      "name": "5",
      "style": {}
     },
     {
      "id": "p6",
      "name": "6",
      "style": {}
     },
     {
      "id": "p7",
      "name": "7",
      "style": {}
     },
     {
      "id": "p8",
      "name": "8",
      "style": {}
     },
     {
      "id": "p9",
      "name": "9",
      "style": {}
     }
    ]
   }
  },
  {
   "name": "preset id in uppercase",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "Quiet",
      "name": "Quiet",
      "style": {}
     }
    ]
   }
  },
  {
   "name": "preset id too long",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "a1234567890123456789012345678901234567890",
      "name": "Long",
      "style": {}
     }
    ]
   }
  },
  {
   "name": "empty preset id",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "",
      "name": "Quiet",
      "style": {}
     }
    ]
   }
  },
  {
   "name": "duplicate preset ids",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "same",
      "name": "A",
      "style": {}
     },
     {
      "id": "same",
      "name": "B",
      "style": {}
     }
    ]
   }
  },
  {
   "name": "empty preset name",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "quiet",
      "name": "",
      "style": {}
     }
    ]
   }
  },
  {
   "name": "padded preset name",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "quiet",
      "name": " Quiet",
      "style": {}
     }
    ]
   }
  },
  {
   "name": "preset name with a no-break space",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "quiet",
      "name": " Quiet",
      "style": {}
     }
    ]
   }
  },
  {
   "name": "preset name with a byte order mark",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "quiet",
      "name": "Quiet﻿",
      "style": {}
     }
    ]
   }
  },
  {
   "name": "preset name of forty-one characters",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "quiet",
      "name": "abcdefghijabcdefghijabcdefghijabcdefghijk",
      "style": {}
     }
    ]
   }
  },
  {
   "name": "preset name of forty-two UTF-16 units",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "quiet",
      "name": "😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀",
      "style": {}
     }
    ]
   }
  },
  {
   "name": "preset name as a number",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "quiet",
      "name": 7,
      "style": {}
     }
    ]
   }
  },
  {
   "name": "preset with an extra key",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "quiet",
      "name": "Quiet",
      "style": {},
      "shared": true
     }
    ]
   }
  },
  {
   "name": "preset without a style",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "quiet",
      "name": "Quiet"
     }
    ]
   }
  },
  {
   "name": "preset with a section-only key",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "quiet",
      "name": "Quiet",
      "style": {
       "divider": "top"
      }
     }
    ]
   }
  },
  {
   "name": "preset with an invalid value",
   "appearance": {
    "version": 1,
    "blocks": [],
    "sections": [],
    "presets": [
     {
      "id": "quiet",
      "name": "Quiet",
      "style": {
       "fill": "#FFF"
      }
     }
    ]
   }
  }
 ]
}$cases$::jsonb;
  -- END SHARED CASES
  profile jsonb := cases -> 'profile'; layout jsonb := cases -> 'profile' -> 'pageLayout'; test_case jsonb; result jsonb; item jsonb; many jsonb;
  revision_before integer; empty jsonb := '{"version":1,"blocks":[],"sections":[],"presets":[]}'::jsonb;
begin
  profile := profile - 'pageLayout';
  assert jsonb_array_length(cases -> 'valid') > 0 and jsonb_array_length(cases -> 'invalid') > 0, 'shared cases are present';
  for test_case in select value from jsonb_array_elements(cases -> 'valid') loop
    result := private.clean_profile(profile || jsonb_build_object('pageLayout', layout || jsonb_build_object('appearance', test_case -> 'appearance')));
    assert result -> 'pageLayout' -> 'appearance' = test_case -> 'appearance', 'valid appearance survives exactly: ' || (test_case ->> 'name');
    assert (result -> 'pageLayout') - 'appearance' = layout, 'appearance leaves the rest of the layout alone: ' || (test_case ->> 'name');
  end loop;
  for test_case in select value from jsonb_array_elements(cases -> 'invalid') loop
    begin
      perform private.clean_profile(profile || jsonb_build_object('pageLayout', layout || jsonb_build_object('appearance', test_case -> 'appearance')));
      raise exception 'Invalid appearance accepted: %', test_case ->> 'name';
    exception when sqlstate 'PT400' then null;
    end;
  end loop;

  -- A layout without appearance is unchanged.
  assert private.clean_profile(profile || jsonb_build_object('pageLayout', layout)) -> 'pageLayout' = layout, 'no appearance is still valid';

  -- Dormant layouts keep their appearance.
  item := jsonb_set(layout, '{enabled}', 'false') || jsonb_build_object('appearance', jsonb_set(empty, '{blocks}', '[{"blockId":"one","style":{"surface":"card"}}]'));
  assert private.clean_profile(profile || jsonb_build_object('pageLayout', item)) -> 'pageLayout' = item, 'disabled layout keeps appearance';

  -- Only version 2 may carry appearance.
  foreach item in array array[
    '{"version":1,"enabled":true,"sections":[{"id":"first"}],"appearance":{"version":1,"blocks":[],"sections":[],"presets":[]}}'::jsonb,
    '{"enabled":true,"sections":[{"id":"first"}],"appearance":{"version":1,"blocks":[],"sections":[],"presets":[]}}'::jsonb,
    jsonb_set(layout || jsonb_build_object('appearance', empty), '{version}', '3'),
    (layout - 'canvas') || jsonb_build_object('appearance', empty)
  ] loop
    begin
      perform private.clean_profile(profile || jsonb_build_object('pageLayout', item));
      raise exception 'Appearance accepted outside a version 2 layout: %', item;
    exception when sqlstate 'PT400' then null;
    end;
  end loop;

  -- Legacy v1 behavior without appearance is unchanged.
  item := '{"version":1,"enabled":true,"sections":[{"id":"legacy","arrangement":"unknown"}]}'::jsonb;
  assert private.clean_profile(profile || jsonb_build_object('pageLayout', item)) -> 'pageLayout' = item, 'v1 SQL behavior remains unchanged';

  -- The largest reachable page: sixty blocks, each styled, plus eight presets.
  many := jsonb_build_object('version', 1,
    'blocks', (select jsonb_agg(jsonb_build_object('blockId', 'b' || number, 'style', '{"radius":"s"}'::jsonb)) from generate_series(1, 60) as number),
    'sections', '[]'::jsonb,
    'presets', (select jsonb_agg(jsonb_build_object('id', 'p' || number, 'name', 'Preset ' || number, 'style', '{}'::jsonb)) from generate_series(1, 8) as number));
  item := profile || jsonb_build_object('blocks', (select jsonb_agg(jsonb_build_object('id', 'b' || number, 'metadata', '{"section":"first"}'::jsonb)) from generate_series(1, 60) as number),
    'pageLayout', layout || jsonb_build_object('appearance', many));
  assert private.clean_profile(item) -> 'pageLayout' -> 'appearance' = many, 'sixty styled blocks and eight presets are accepted';
  -- A block identifier of one hundred UTF-16 units is referenced by exact equality, not by the canvas pattern.
  item := jsonb_set(profile, '{blocks,0,id}', to_jsonb(repeat(U&'\+01F600', 50)));
  many := jsonb_set(empty, '{blocks}', jsonb_build_array(jsonb_build_object('blockId', repeat(U&'\+01F600', 50), 'style', '{"padding":"m"}'::jsonb)));
  assert private.clean_profile(item || jsonb_build_object('pageLayout', layout || jsonb_build_object('appearance', many))) -> 'pageLayout' -> 'appearance' = many, 'any canonical block identifier can be styled';

  -- Limits that a real profile cannot reach are enforced by the assertion itself.
  begin
    perform private.assert_builder_appearance(
      jsonb_build_object('version', 1, 'blocks', (select jsonb_agg(jsonb_build_object('blockId', 'b' || number, 'style', '{}'::jsonb)) from generate_series(1, 61) as number), 'sections', '[]'::jsonb, 'presets', '[]'::jsonb),
      array['first'], (select array_agg('b' || number) from generate_series(1, 61) as number));
    raise exception 'Sixty-one styled blocks accepted';
  exception when sqlstate 'PT400' then null;
  end;
  begin
    perform private.assert_builder_appearance(
      jsonb_build_object('version', 1, 'blocks', '[]'::jsonb, 'sections', (select jsonb_agg(jsonb_build_object('sectionId', 's' || number, 'style', '{}'::jsonb)) from generate_series(1, 13) as number), 'presets', '[]'::jsonb),
      (select array_agg('s' || number) from generate_series(1, 13) as number), array['one']);
    raise exception 'Thirteen styled sections accepted';
  exception when sqlstate 'PT400' then null;
  end;
  perform private.assert_builder_appearance(
    jsonb_build_object('version', 1, 'blocks', '[]'::jsonb, 'sections', (select jsonb_agg(jsonb_build_object('sectionId', 's' || number, 'style', '{}'::jsonb)) from generate_series(1, 12) as number), 'presets', '[]'::jsonb),
    (select array_agg('s' || number) from generate_series(1, 12) as number), array['one']);

  -- Helper functions agree with the documented rules.
  assert private.valid_color_ref('"ink"') and private.valid_color_ref('"#0a0a0a"') and not private.valid_color_ref('"#0A0A0A"')
    and not private.valid_color_ref('"red;}x{"') and not private.valid_color_ref('12') and not private.valid_color_ref('null'), 'colour references';
  assert private.valid_block_style('{}') and private.valid_section_style('{"accentRule":true}') and private.valid_header_style('{"rule":"below"}'), 'empty and valid styles';
  assert not private.valid_block_style('{"accentRule":true}') and not private.valid_section_style('{"surface":"card"}') and not private.valid_header_style('{"surface":"card"}'), 'keys belong to one scope';
  assert not private.valid_block_style('[]') and not private.valid_block_style('null') and not private.valid_block_style('"card"'), 'styles are objects';

  assert not has_function_privilege('authenticated', 'private.assert_builder_appearance(jsonb,text[],text[])', 'EXECUTE')
    and not has_function_privilege('anon', 'private.valid_block_style(jsonb)', 'EXECUTE')
    and not has_function_privilege('service_role', 'private.valid_color_ref(jsonb)', 'EXECUTE')
    and not has_function_privilege('authenticated', 'private.appearance_options()', 'EXECUTE')
    and not has_function_privilege('service_role', 'private.assert_builder_layout(jsonb)', 'EXECUTE'), 'appearance validators are private';

  -- Draft and publication round trips keep appearance; a rejected save changes nothing.
  item := layout || jsonb_build_object('appearance', jsonb_build_object('version', 1,
    'blocks', jsonb_build_array(jsonb_build_object('blockId', 'one', 'style', '{"surface":"inverse","ink":"#ffffff","radius":"l"}'::jsonb)),
    'sections', jsonb_build_array(jsonb_build_object('sectionId', 'second', 'style', '{"divider":"top","accentRule":true}'::jsonb)),
    'header', '{"nameScale":"xl"}'::jsonb,
    'presets', jsonb_build_array(jsonb_build_object('id', 'loud', 'name', 'Loud', 'style', '{"titleCase":"upper"}'::jsonb))));
  insert into public.profiles(payload_id, handle, legacy_owner_hash, draft, revision)
    values ('appearance-test', 'appearance-test', repeat('a', 64), profile, 1);
  perform private.save_profile(profile || jsonb_build_object('pageLayout', item), false, 1, null, repeat('a', 64));
  assert (select draft -> 'pageLayout' = item from public.profiles where handle = 'appearance-test'), 'draft round trip preserves appearance';
  perform private.save_profile(profile || jsonb_build_object('pageLayout', item), true, 2, null, repeat('a', 64));
  assert (select document -> 'pageLayout' = item from public.published_profiles where handle = 'appearance-test'), 'publication round trip preserves appearance';
  select revision into revision_before from public.profiles where handle = 'appearance-test';
  begin
    perform private.save_profile(profile || jsonb_build_object('pageLayout', jsonb_set(item, '{appearance,blocks,0,style,fill}', '"#ABCDEF"')), true, revision_before, null, repeat('a', 64));
    raise exception 'Invalid appearance save accepted';
  exception when sqlstate 'PT400' then null;
  end;
  begin
    perform private.save_profile(profile || jsonb_build_object('pageLayout', jsonb_set(item, '{appearance,blocks,0,blockId}', '"gone"')), true, revision_before, null, repeat('a', 64));
    raise exception 'Dangling appearance save accepted';
  exception when sqlstate 'PT400' then null;
  end;
  assert (select revision = revision_before and draft -> 'pageLayout' = item from public.profiles where handle = 'appearance-test'), 'rejected save preserves draft and revision';
  assert (select document -> 'pageLayout' = item from public.published_profiles where handle = 'appearance-test'), 'rejected save preserves publication';
end;
$$;
rollback;
