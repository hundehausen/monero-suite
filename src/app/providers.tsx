"use client";

import { MantineProvider, createTheme } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import { CodeHighlightAdapterProvider, createHighlightJsAdapter } from '@mantine/code-highlight';
import hljs from 'highlight.js/lib/core';
import bashLang from 'highlight.js/lib/languages/bash';
import yamlLang from 'highlight.js/lib/languages/yaml';
import iniLang from 'highlight.js/lib/languages/ini';

hljs.registerLanguage('bash', bashLang);
hljs.registerLanguage('yaml', yamlLang);
hljs.registerLanguage('ini', iniLang);

const highlightJsAdapter = createHighlightJsAdapter(hljs);

const customTheme = createTheme({
  // Mantine defaults every button to the arrow cursor; clickable controls
  // should show a pointer.
  cursorType: "pointer",
  fontFamily: "var(--font-sans), sans-serif",
  headings: { fontFamily: "var(--font-sans), sans-serif" },
  defaultRadius: "md",
  primaryColor: "monero-orange",
  colors: {
    dark: [
      "#e6e7ef", "#c5c6d3", "#a3a6b8", "#626779", "#424654",
      "#303441", "#212430", "#191c26", "#12141d", "#0c0e15",
    ],
    "monero-orange": [
      "#fff1e2",
      "#ffe2cc",
      "#ffc39b",
      "#ffa264",
      "#fe8637",
      "#fe741a",
      "#ff6c09",
      "#e45a00",
      "#cb4f00",
      "#b14100",
    ],
  },
});

const Provider = ({ children }: { children: React.ReactNode }) => (
  <MantineProvider defaultColorScheme="dark" theme={customTheme}>
    <Notifications />
    <CodeHighlightAdapterProvider adapter={highlightJsAdapter}>
    {children}
    </CodeHighlightAdapterProvider>
  </MantineProvider>
);

export default Provider;
