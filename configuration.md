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
| `consoleBuffer` | boolean | `LOG_CONSOLE_BUFFER` | `false` | Enable console output buffering |
| `consoleBufferSize` | number | `LOG_CONSOLE_BUFFER_SIZE` | `100` | Buffer size before flushing |
| `consoleFlushInterval` | number | `LOG_CONSOLE_FLUSH_INTERVAL` | `1000` | Flush interval in milliseconds |
| `maxConsoleRate` | number | `LOG_MAX_CONSOLE_RATE` | `0` | Max console logs per second |
| `lazyInit` | boolean | - | `true` | Defer initialization until first log |
| `fastMode` | boolean | `LOG_FAST_MODE` | `false` | Enable maximum performance mode |

### Environment Variable Format

**.env file:**
```env
LOG_LEVEL=debug
LOG_DIRECTORY=./app-logs
LOG_CONSOLE_COLOR=true

# Color mappings (comma-separated key:value pairs)
LOG_LEVEL_COLOR=debug:blue,info:green,warn:yellow,error:red
LOG_TAG_COLORS=GET:green,POST:blue,DELETE:red

# Performance Options
LOG_CONSOLE_BUFFER=false
LOG_CONSOLE_BUFFER_SIZE=100
LOG_CONSOLE_FLUSH_INTERVAL=1000
LOG_MAX_CONSOLE_RATE=0
LOG_FAST_MODE=false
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
  pattern: "[{level-name}] {data}",
  lazyInit: true,
  fastMode: false
});
```

## Available Colors

`black` | `red` | `green` | `yellow` | `blue` | `magenta` | `cyan` | `white` | `gray`

Plus: `bright*`, `bold*`, `bg*` variants

## Configuration Examples

### Development Setup
```json
{
  "level": "debug",
  "directory": "logs",
  "console": true,
  "consoleColor": true,
  "prettyPrint": true,
  "lazyInit": true,
  "fastMode": false
}
```

### Production Setup
```json
{
  "level": "info",
  "directory": "/var/log/myapp",
  "rotate": true,
  "maxFiles": 30,
  "console": false,
  "silent": false,
  "lazyInit": true,
  "fastMode": false
}
```

### High-Performance Setup
```json
{
  "level": "warn",
  "disableFile": true,
  "console": true,
  "consoleColor": false,
  "prettyPrint": false,
  "fastMode": true,
  "lazyInit": true
}
```

### High-Volume Logging Setup
```json
{
  "level": "info",
  "console": true,
  "consoleBuffer": true,
  "consoleBufferSize": 50,
  "consoleFlushInterval": 100,
  "maxConsoleRate": 1000,
  "fastMode": false,
  "lazyInit": true
}
```

### Ultra-Fast Startup Setup  
```json
{
  "level": "info",
  "lazyInit": true,
  "fastMode": true,
  "consoleBuffer": false,
  "disableFile": true
}
```

## Performance Notes

- **`lazyInit: true`** - Recommended for all use cases, provides 20x+ faster startup
- **`fastMode: true`** - Use for maximum performance, trades formatting for speed
- **`consoleBuffer: true`** - Only use for high-volume logging (1000+ logs/sec)
- **`consoleBuffer: false`** - Default, better for low-volume and startup performance
