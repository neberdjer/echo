# Configuration Guide

Configuration priority (highest to lowest):
```
constructor > environment variables > logger.json > defaults
```

## Complete Configuration Example

**logger.json:**
```json
{
  "directory": "logs",
  "level": "debug",
  "disableFile": false,
  "rotate": true,
  "maxFiles": 3,
  "fileNameFormat": "yyyy-MM-dd",
  "subDirectory": null,
  "console": true,
  "consoleColor": true,
  "dateFormat": "yyyy-MM-dd HH:mm:ss.SSS",
  "timezone": "local",
  "silent": false,
  "pattern": "{color:gray}{timestamp}{reset} {color:levelColor}[{level-name}]{reset} {color:gray}({reset}{file-name}:{line}:{column}{color:gray}){reset} {data}",
  "customPattern": "{color:gray}{pretty-timestamp}{reset} {color:tagColor}[{tag}]{reset} {color:contextColor}({context}){reset} {data}",
  "levelColor": {
    "debug": "blue",
    "info": "green",
    "warn": "yellow",
    "error": "red",
    "fatal": "red"
  },
  "tagColors": {
    "GET": "green",
    "POST": "blue",
    "PUT": "yellow",
    "DELETE": "red",
    "PATCH": "cyan"
  },
  "prettyPrint": true
}
```

## All Configuration Options

| Option | Type | Environment Variable | Default | Description |
|--------|------|---------------------|---------|-------------|
| `level` | string | `LOG_LEVEL` | `info` | Log level filtering |
| `directory` | string | `LOG_DIRECTORY` | `logs` | Directory for log files |
| `disableFile` | boolean | `LOG_DISABLE_FILE` | `false` | Disable file output |
| `rotate` | boolean | `LOG_ROTATE` | `true` | Enable daily file rotation |
| `maxFiles` | number | `LOG_MAX_FILES` | `7` | Max rotated files to keep |
| `fileNameFormat` | string | `LOG_FILE_NAME_FORMAT` | `yyyy-MM-dd` | File name date format |
| `subDirectory` | string | `LOG_SUB_DIRECTORY` | `null` | Subdirectory for logs |
| `console` | boolean | `LOG_CONSOLE` | `true` | Enable console output |
| `consoleColor` | boolean | `LOG_CONSOLE_COLOR` | `true` | Enable ANSI colors |
| `dateFormat` | string | `LOG_DATE_FORMAT` | `yyyy-MM-dd HH:mm:ss.SSS` | Display timestamp format |
| `timezone` | string | `LOG_TIMEZONE` | `local` | Timezone (local or IANA) |
| `silent` | boolean | `LOG_SILENT` | `false` | Disable all output |
| `pattern` | string | `LOG_PATTERN` | See below | Console log format |
| `customPattern` | string | `LOG_CUSTOM_PATTERN` | See below | Format for `echo.custom()` |
| `prettyPrint` | boolean | `LOG_PRETTY_PRINT` | `true` | Pretty-print objects |
| `levelColor` | object | `LOG_LEVEL_COLOR` | See above | Level-to-color mapping |
| `tagColors` | object | `LOG_TAG_COLORS` | See above | Tag-to-color mapping |

### Environment Variable Format

**.env file:**
```env
LOG_LEVEL=debug
LOG_DIRECTORY=./app-logs
LOG_CONSOLE_COLOR=true

# Color mappings (comma-separated key:value pairs)
LOG_LEVEL_COLOR=debug:blue,info:green,warn:yellow,error:red
LOG_TAG_COLORS=GET:green,POST:blue,DELETE:red
```

## Pattern Tokens

| Token | Output Example | Description |
|-------|----------------|-------------|
| `{timestamp}` | `2025-05-24T16:15:00.000Z` | ISO timestamp |
| `{pretty-timestamp}` | `2025-05-24 16:15:00.000` | Formatted timestamp |
| `{level-name}` | `INFO` | Uppercase log level |
| `{level}` | `2` | Numeric log level |
| `{file-name}` | `app.ts` | Source filename |
| `{line}` | `42` | Line number |
| `{column}` | `12` | Column number |
| `{data}` | `Server started` | Log message/data |
| `{id}` | `aB4cD9xZ` | Unique short ID |
| `{tag}` | `GET` | Custom tag (for `echo.custom()`) |
| `{context}` | `/health` | Custom context |
| `{color:red}` | *starts red* | ANSI color start |
| `{color:levelColor}` | *dynamic* | Color based on log level |
| `{color:tagColor}` | *dynamic* | Color based on tag |
| `{reset}` | *resets color* | Reset ANSI colors |

### Pattern Examples

**Default:**
```
{color:gray}{timestamp}{reset} {color:levelColor}[{level-name}]{reset} {color:gray}({reset}{file-name}:{line}:{column}{color:gray}){reset} {data}
```
→ `2025-05-24T16:15:00.000Z [INFO] (app.ts:3:6) Server started`

**Simple:**
```
{pretty-timestamp} [{level-name}] {data}
```
→ `2025-05-24 16:15:00.000 [INFO] Server started`

**Minimal:**
```
[{level-name}] {data}
```
→ `[INFO] Server started`

## File Naming

| Format | Output |
|--------|--------|
| `yyyy-MM-dd` | `2025-06-03.jsonl` |
| `yyyy-MM-dd_HH-mm` | `2025-06-03_18-30.jsonl` |
| `yyyyMMdd` | `20250603.jsonl` |

## Constructor Override

```ts
import { Echo } from "@atums/echo";

const logger = new Echo({
  level: "debug",
  directory: "./custom-logs",
  consoleColor: false,
  pattern: "[{level-name}] {data}"
});
```

## Available Colors

`black` | `red` | `green` | `yellow` | `blue` | `magenta` | `cyan` | `white` | `gray`

Plus: `bright*`, `bold*`, `bg*` variants
