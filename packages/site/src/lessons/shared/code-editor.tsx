import Editor, { loader } from "@monaco-editor/react";
import { useEffect } from "react";

// The editor itself is fetched from a CDN at runtime, so this (not package.json) sets the Monaco version.
// Without it, @monaco-editor/loader falls back to whichever older version it was released with.
const MONACO_VERSION = "0.58.0";
loader.config({ paths: { vs: `https://cdn.jsdelivr.net/npm/monaco-editor@${MONACO_VERSION}/min/vs` } });

interface Props {
  initialCode: string;
  className?: string;
  onCodeChanged?: (code: string) => void;
  saveKey?: string;
  height?: number | string;
  language: "javascript" | "html" | "css" | "json";
  path?: string;
}

export default function CodeEditor(props: Props) {
  const saveKey = props.saveKey;
  const storedCode = saveKey ? localStorage.getItem(saveKey) : null;
  const code = storedCode ? JSON.parse(storedCode) : props.initialCode;

  useEffect(() => {
    props.onCodeChanged?.(code);
  }, [code]);

  const onUpdate = (code?: string) => {
    if (code !== undefined && (saveKey || props.onCodeChanged)) {
      if (saveKey) {
        localStorage.setItem(saveKey, JSON.stringify(code));
      }
      props.onCodeChanged?.(code);
    }
  };

  return (
    <Editor
      theme="light"
      height={props.height || 400}
      path={props.path}
      key={props.path}
      defaultValue={code}
      defaultLanguage={props.language}
      onChange={onUpdate}
      options={{
        scrollBeyondLastLine: false,
        codeLens: false,
        minimap: {
          enabled: false,
        },
        automaticLayout: true,
      }}
    />
  );
}
