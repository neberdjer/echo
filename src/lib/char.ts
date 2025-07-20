import { randomBytes } from "node:crypto";
import { basename } from "node:path";
import { format, inspect } from "node:util";
import { ansiColors, defaultLevelColor, logLevelValues } from "#lib/config";

import type {
	LoggerConfig,
	LogLevel,
	LogLevelValue,
	PatternContext,
	PatternTokens,
} from "#types";

function getTimestamp(config: Required<LoggerConfig>): {
	prettyTimestamp: string;
	timestamp: string;
} {
	const now = new Date();

	if (config.timezone === "local") {
		return {
			prettyTimestamp: formatDateLazy(now, config.dateFormat),
			timestamp: now.toISOString(),
		};
	}

	return {
		prettyTimestamp: formatDateLazy(now, config.dateFormat, {
			timeZone: config.timezone,
		}),
		timestamp: now.toISOString(),
	};
}

function formatDateLazy(
	date: Date,
	pattern: string,
	options?: { timeZone?: string },
): string {
	const { format: formatDate } = require("date-fns-tz");
	return formatDate(date, pattern, options);
}

function getCallerInfo(config: Required<LoggerConfig>): {
	id: string;
	fileName: string;
	line: string;
	column: string;
	timestamp: string;
	prettyTimestamp: string;
} {
	const id = generateShortId();
	const timestampInfo = getTimestamp(config);
	const fallback = {
		id,
		fileName: "unknown",
		line: "0",
		column: "0",
		timestamp: timestampInfo.timestamp,
		prettyTimestamp: timestampInfo.prettyTimestamp,
	};

	const stack = new Error().stack;
	if (!stack) return fallback;

	const lines = stack.split("\n");

	for (let i = 1; i < lines.length; i++) {
		const line = lines[i].trim();

		// try file:// URLs first (works on all platforms)
		const fileURLMatch = line.match(
			/at\s+(?:.*\()?file:\/\/(.*):(\d+):(\d+)\)?/,
		);
		if (fileURLMatch) {
			const [_, fullPath, lineNumber, columnNumber] = fileURLMatch;
			const isInternal =
				fullPath.includes("atums.echo") || fullPath.includes("@atums/echo");

			if (isInternal) continue;

			return {
				id,
				fileName: basename(fullPath),
				line: lineNumber,
				column: columnNumber,
				timestamp: timestampInfo.timestamp,
				prettyTimestamp: timestampInfo.prettyTimestamp,
			};
		}

		const pathMatch = parseStackTracePath(line);
		if (pathMatch) {
			const { fullPath, lineNumber, columnNumber } = pathMatch;
			const isInternal =
				fullPath.includes("atums.echo") || fullPath.includes("@atums/echo");

			if (isInternal) continue;

			return {
				id,
				fileName: basename(fullPath),
				line: lineNumber,
				column: columnNumber,
				timestamp: timestampInfo.timestamp,
				prettyTimestamp: timestampInfo.prettyTimestamp,
			};
		}
	}

	return fallback;
}

function parseStackTracePath(line: string): {
	fullPath: string;
	lineNumber: string;
	columnNumber: string;
} | null {
	const cleanLine = line.replace(/^\s*at\s+/, "").trim();

	const parenMatch = cleanLine.match(/\(([^)]+)\)$/);
	const pathPart = parenMatch ? parenMatch[1] : cleanLine;

	// unified regex that handles both Windows and Unix paths
	const patterns = [
		// Windows drive letter (C:\path or C:/path)
		/^([a-zA-Z]:[/\\][^:]*):(\d+):(\d+)$/,
		// UNC path (\\server\share\path)
		/^(\\\\[^\\]+\\[^:]*):(\d+):(\d+)$/,
		// Unix/Linux path (/path/to/file)
		/^([^:]+):(\d+):(\d+)$/,
	];

	for (const pattern of patterns) {
		const match = pathPart.match(pattern);
		if (match) {
			const [_, fullPath, lineNumber, columnNumber] = match;
			return {
				fullPath: fullPath.trim(),
				lineNumber,
				columnNumber,
			};
		}
	}

	return null;
}

function generateShortId(length = 8): string {
	const bytes = randomBytes(Math.ceil((length * 3) / 4));
	return bytes
		.toString("base64")
		.replace(/[+/]/g, (char) => (char === "+" ? "-" : "_"))
		.slice(0, length);
}

function formatData(data: unknown, config: Required<LoggerConfig>): string {
	if (config.fastMode) {
		return String(data);
	}

	return config.prettyPrint && typeof data === "object" && data !== null
		? inspect(data, {
				depth: null,
				colors: config.consoleColor,
				breakLength: 1,
				compact: false,
			})
		: format(data);
}

function getConsoleMethod(level: LogLevel): "log" | "warn" | "error" {
	if (level === "error" || level === "fatal") return "error";
	if (level === "warn") return "warn";
	return "log";
}

const colorLookup: Record<
	string,
	(config: Required<LoggerConfig>, level?: LogLevel, tag?: string) => string
> = {
	levelColor: (config, level) =>
		level
			? (ansiColors[config.levelColor?.[level] ?? defaultLevelColor[level]] ??
				"")
			: "",
	tagColor: (config, _, tag) =>
		tag
			? (ansiColors[config.tagColors?.[tag.toUpperCase()] ?? "green"] ?? "")
			: "",
	contextColor: () => ansiColors.cyan ?? "",
};

function resolveColor(
	colorKey: string,
	config: Required<LoggerConfig>,
	level?: LogLevel,
	tag?: string,
): string {
	if (!config.consoleColor) return "";

	const resolver = colorLookup[colorKey];
	if (resolver) {
		return resolver(config, level, tag);
	}

	return ansiColors[colorKey] ?? "";
}

function serializeLogData(data: unknown): unknown {
	if (data instanceof Error) {
		return {
			name: data.name,
			message: data.message,
			stack: data.stack,
		};
	}

	if (
		typeof data === "string" ||
		typeof data === "number" ||
		typeof data === "boolean" ||
		data === null ||
		data === undefined
	) {
		return data;
	}

	if (typeof data === "object") {
		try {
			return JSON.parse(JSON.stringify(data));
		} catch (err) {
			if (
				(err instanceof TypeError && err.message.includes("circular")) ||
				(err instanceof Error && err.message.includes("cyclic"))
			) {
				return createSafeObjectRepresentation(data);
			}
			return String(data);
		}
	}

	return data;
}

function createSafeObjectRepresentation(
	obj: unknown,
	seen = new WeakSet(),
): unknown {
	if (obj === null || typeof obj !== "object") {
		return obj;
	}

	if (seen.has(obj as object)) {
		return "[Circular Reference]";
	}

	seen.add(obj as object);

	if (Array.isArray(obj)) {
		return obj.map((item) => createSafeObjectRepresentation(item, seen));
	}

	const result: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(obj)) {
		try {
			result[key] = createSafeObjectRepresentation(value, seen);
		} catch {
			result[key] = "[Unserializable]";
		}
	}

	return result;
}

function processPattern(
	pattern: string,
	tokens: PatternTokens,
	config: Required<LoggerConfig>,
	level?: LogLevel,
	tag?: string,
): string {
	let processed = pattern;

	if (tokens.timestamp) {
		processed = processed.replace(/{timestamp}/g, tokens.timestamp);
	}
	if (tokens.prettyTimestamp) {
		processed = processed.replace(
			/{pretty-timestamp}/g,
			tokens.prettyTimestamp,
		);
	}
	if (tokens.levelName) {
		processed = processed.replace(/{level-name}/g, tokens.levelName);
	}
	if (tokens.level) {
		processed = processed.replace(/{level}/g, tokens.level);
	}
	if (tokens.fileName) {
		processed = processed.replace(/{file-name}/g, tokens.fileName);
	}
	if (tokens.line) {
		processed = processed.replace(/{line}/g, tokens.line);
	}
	if (tokens.column) {
		processed = processed.replace(/{column}/g, tokens.column);
	}
	if (tokens.data) {
		processed = processed.replace(/{data}/g, tokens.data);
	}
	if (tokens.id) {
		processed = processed.replace(/{id}/g, tokens.id);
	}
	if (tokens.tag) {
		processed = processed.replace(/{tag}/g, tokens.tag);
	}
	if (tokens.context) {
		processed = processed.replace(/{context}/g, tokens.context);
	}

	processed = processed.replace(/{color:(\w+)}/g, (_, colorKey) => {
		return resolveColor(colorKey, config, level, tag);
	});

	processed = processed.replace(
		/{reset}/g,
		config.consoleColor ? ansiColors.reset : "",
	);

	return processed;
}

function formatMultipleData(
	dataArray: unknown[],
	config: Required<LoggerConfig>,
): string {
	if (config.fastMode) {
		return dataArray.map(String).join(" ");
	}

	if (
		config.prettyPrint &&
		dataArray.some((item) => typeof item === "object" && item !== null)
	) {
		return dataArray.map((item) => formatData(item, config)).join(" ");
	}
	return format(...dataArray);
}

function parsePattern(ctx: PatternContext): string {
	const { level, data, config } = ctx;

	if (config.fastMode) {
		const resolvedData = Array.isArray(data)
			? formatMultipleData(data, config)
			: formatData(data, config);
		return `${level.toUpperCase()}: ${resolvedData}`;
	}

	const resolvedData: string = Array.isArray(data)
		? formatMultipleData(data, config)
		: formatData(data, config);

	// Only get caller info if pattern actually uses it
	const needsCallerInfo =
		config.pattern.includes("{file-name}") ||
		config.pattern.includes("{line}") ||
		config.pattern.includes("{column}") ||
		config.pattern.includes("{id}");

	let callerInfo: ReturnType<typeof getCallerInfo> | null = null;
	if (needsCallerInfo) {
		callerInfo = getCallerInfo(config);
	}

	const timestamps = getTimestamp(config);
	const numericLevel: LogLevelValue = logLevelValues[level];

	const tokens: PatternTokens = {
		timestamp: timestamps.timestamp,
		prettyTimestamp: timestamps.prettyTimestamp,
		levelName: level.toUpperCase(),
		level: String(numericLevel),
		fileName: callerInfo?.fileName ?? "unknown",
		line: callerInfo?.line ?? "0",
		column: callerInfo?.column ?? "0",
		data: resolvedData,
		id: callerInfo?.id ?? "",
	};
	return processPattern(config.pattern, tokens, config, level);
}

export {
	parsePattern,
	getCallerInfo,
	getTimestamp,
	generateShortId,
	formatData,
	getConsoleMethod,
	resolveColor,
	serializeLogData,
	processPattern,
};
