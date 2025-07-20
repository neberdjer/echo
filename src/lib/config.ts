import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import type { LoggerConfig, LogLevel } from "#types";

class EchoConfigError extends Error {
	constructor(
		message: string,
		public readonly source: string,
	) {
		super(`[@atums/echo] ${message}`);
		this.name = "EchoConfigError";
	}
}

class EchoFileError extends Error {
	constructor(
		message: string,
		public readonly filePath: string,
	) {
		super(`[@atums/echo] ${message}`);
		this.name = "EchoFileError";
	}
}

const logLevelValues = {
	trace: 10,
	debug: 20,
	info: 30,
	warn: 40,
	error: 50,
	fatal: 60,
	silent: 70,
} as const;

const defaultLevelColor: Record<LogLevel, keyof typeof ansiColors> = {
	trace: "cyan",
	debug: "blue",
	info: "green",
	warn: "yellow",
	error: "red",
	fatal: "red",
	silent: "gray",
};

const ansiColors: Record<string, string> = {
	reset: "\x1b[0m",

	// text styles
	dim: "\x1b[2m",
	bright: "\x1b[1m",
	bold: "\x1b[1m",
	italic: "\x1b[3m",
	underline: "\x1b[4m",
	inverse: "\x1b[7m",
	hidden: "\x1b[8m",
	strikethrough: "\x1b[9m",

	// regular colors (30-37)
	black: "\x1b[30m",
	red: "\x1b[31m",
	green: "\x1b[32m",
	yellow: "\x1b[33m",
	blue: "\x1b[34m",
	magenta: "\x1b[35m",
	purple: "\x1b[35m", // alias for magenta
	cyan: "\x1b[36m",
	white: "\x1b[37m",

	// bold colors (1;30-37)
	boldBlack: "\x1b[1;30m",
	boldRed: "\x1b[1;31m",
	boldGreen: "\x1b[1;32m",
	boldYellow: "\x1b[1;33m",
	boldBlue: "\x1b[1;34m",
	boldMagenta: "\x1b[1;35m",
	boldPurple: "\x1b[1;35m", // alias for bold magenta
	boldCyan: "\x1b[1;36m",
	boldWhite: "\x1b[1;37m",

	// underline colors (4;30-37)
	underlineBlack: "\x1b[4;30m",
	underlineRed: "\x1b[4;31m",
	underlineGreen: "\x1b[4;32m",
	underlineYellow: "\x1b[4;33m",
	underlineBlue: "\x1b[4;34m",
	underlineMagenta: "\x1b[4;35m",
	underlinePurple: "\x1b[4;35m", // alias for underline magenta
	underlineCyan: "\x1b[4;36m",
	underlineWhite: "\x1b[4;37m",

	// background colors (40-47)
	bgBlack: "\x1b[40m",
	bgRed: "\x1b[41m",
	bgGreen: "\x1b[42m",
	bgYellow: "\x1b[43m",
	bgBlue: "\x1b[44m",
	bgMagenta: "\x1b[45m",
	bgPurple: "\x1b[45m", // alias for bg magenta
	bgCyan: "\x1b[46m",
	bgWhite: "\x1b[47m",

	// high intensity colors (90-97)
	gray: "\x1b[90m",
	brightBlack: "\x1b[90m", // alias for gray
	brightRed: "\x1b[91m",
	brightGreen: "\x1b[92m",
	brightYellow: "\x1b[93m",
	brightBlue: "\x1b[94m",
	brightMagenta: "\x1b[95m",
	brightPurple: "\x1b[95m", // alias for bright magenta
	brightCyan: "\x1b[96m",
	brightWhite: "\x1b[97m",

	// bold high intensity colors (1;90-97)
	boldBrightBlack: "\x1b[1;90m",
	boldGray: "\x1b[1;90m", // alias for bold bright black
	boldBrightRed: "\x1b[1;91m",
	boldBrightGreen: "\x1b[1;92m",
	boldBrightYellow: "\x1b[1;93m",
	boldBrightBlue: "\x1b[1;94m",
	boldBrightMagenta: "\x1b[1;95m",
	boldBrightPurple: "\x1b[1;95m", // alias for bold bright magenta
	boldBrightCyan: "\x1b[1;96m",
	boldBrightWhite: "\x1b[1;97m",

	// high intensity background colors (100-107)
	bgBrightBlack: "\x1b[100m",
	bgGray: "\x1b[100m", // alias for bg bright black
	bgBrightRed: "\x1b[101m",
	bgBrightGreen: "\x1b[102m",
	bgBrightYellow: "\x1b[103m",
	bgBrightBlue: "\x1b[104m",
	bgBrightMagenta: "\x1b[105m",
	bgBrightPurple: "\x1b[105m", // alias for bg bright magenta
	bgBrightCyan: "\x1b[106m",
	bgBrightWhite: "\x1b[107m",
} as const;

const defaultConfig: Required<LoggerConfig> = {
	directory: "logs",
	level: "info",
	disableFile: false,

	rotate: true,
	maxFiles: null,
	fileNameFormat: "yyyy-MM-dd",
	subDirectory: null,

	console: true,
	consoleColor: true,
	consoleBuffer: false,
	consoleBufferSize: 100,
	consoleFlushInterval: 1000,
	fastMode: false,
	maxConsoleRate: 0,

	dateFormat: "yyyy-MM-dd HH:mm:ss.SSS",
	timezone: "local",

	silent: false,

	pattern:
		"{color:gray}{pretty-timestamp}{reset} {color:levelColor}[{level-name}]{reset} {color:gray}({reset}{file-name}:{line}:{column}{color:gray}){reset} {data}",

	levelColor: {
		trace: "cyan",
		debug: "blue",
		info: "green",
		warn: "yellow",
		error: "red",
		fatal: "red",
	},

	tagColors: {},
	customPattern:
		"{color:gray}{pretty-timestamp}{reset} {color:tagColor}[{tag}]{reset} {color:contextColor}({context}){reset} {data}",

	prettyPrint: true,
	lazyInit: true,
};

function isValidLogLevel(level: string): level is LogLevel {
	return level in logLevelValues;
}

function isValidColor(color: string): color is keyof typeof ansiColors {
	return color in ansiColors;
}

function parseNumericEnv(
	value: string | undefined,
	min = 0,
): number | undefined {
	if (!value) return undefined;

	const parsed = Number.parseInt(value, 10);
	if (Number.isNaN(parsed) || parsed < min) {
		return undefined;
	}

	return parsed;
}

function parseBooleanEnv(value: string | undefined): boolean | undefined {
	if (!value) return undefined;
	return value.toLowerCase() === "true";
}

function validateAndSanitizeConfig(
	config: LoggerConfig,
	source: string,
): LoggerConfig {
	const sanitized = { ...config };
	const warnings: string[] = [];

	if (sanitized.level && !isValidLogLevel(sanitized.level)) {
		warnings.push(
			`Invalid log level "${sanitized.level}" in ${source}, using default "info"`,
		);
		sanitized.level = "info";
	}

	if (sanitized.maxFiles !== undefined && sanitized.maxFiles !== null) {
		if (
			typeof sanitized.maxFiles !== "number" ||
			sanitized.maxFiles < 1 ||
			!Number.isInteger(sanitized.maxFiles)
		) {
			warnings.push(
				`Invalid maxFiles value "${sanitized.maxFiles}" in ${source}, setting to null`,
			);
			sanitized.maxFiles = null;
		}
	}

	if (sanitized.levelColor) {
		const validLevelColors: Partial<Record<LogLevel, keyof typeof ansiColors>> =
			{};

		for (const [level, color] of Object.entries(sanitized.levelColor)) {
			if (!isValidLogLevel(level)) {
				warnings.push(
					`Invalid log level "${level}" in levelColor from ${source}, skipping`,
				);
				continue;
			}
			if (!isValidColor(color)) {
				warnings.push(
					`Invalid color "${color}" for level "${level}" in ${source}, using default`,
				);
				validLevelColors[level as LogLevel] =
					defaultLevelColor[level as LogLevel];
			} else {
				validLevelColors[level as LogLevel] = color;
			}
		}

		sanitized.levelColor = validLevelColors;
	}

	if (sanitized.tagColors) {
		const validtagColors: Record<string, keyof typeof ansiColors> = {};

		for (const [tag, color] of Object.entries(sanitized.tagColors)) {
			if (!isValidColor(color)) {
				warnings.push(
					`Invalid color "${color}" for tag "${tag}" in ${source}, skipping`,
				);
				continue;
			}
			validtagColors[tag] = color;
		}

		sanitized.tagColors = validtagColors;
	}

	if (warnings.length > 0) {
		console.warn(
			`[@atums/echo] Configuration warnings:\n  ${warnings.join("\n  ")}`,
		);
	}

	return sanitized;
}

const configCache: Record<string, LoggerConfig> = {};

function loadLoggerConfig(configPath = "logger.json"): LoggerConfig {
	if (configPath in configCache) {
		return configCache[configPath];
	}

	try {
		const fullPath: string = resolve(process.cwd(), configPath);
		const raw: string = readFileSync(fullPath, "utf-8");
		const parsed = JSON.parse(raw);

		if (typeof parsed !== "object" || parsed === null) {
			console.warn(`[@atums/echo] Invalid config file format: ${configPath}`);
			configCache[configPath] = {};
			return {};
		}

		const config = validateAndSanitizeConfig(
			parsed,
			`config file "${configPath}"`,
		);
		configCache[configPath] = config;
		return config;
	} catch (error) {
		if (error instanceof Error && !error.message.includes("ENOENT")) {
			console.warn(
				`[@atums/echo] Failed to load config file ${configPath}:`,
				error.message,
			);
		}
		const emptyConfig = {};
		configCache[configPath] = emptyConfig;
		return emptyConfig;
	}
}

function validateEnvValue(
	key: string,
	value: string | undefined,
	validator: (val: string) => boolean,
): string | undefined {
	if (!key) return undefined;
	if (!value) return undefined;
	if (!validator(value)) {
		console.warn(
			`[@atums/echo] Invalid environment variable ${key}="${value}", ignoring`,
		);
		return undefined;
	}
	return value;
}

let envConfigCache: LoggerConfig | null = null;

function loadEnvConfig(): LoggerConfig {
	if (envConfigCache !== null) {
		return envConfigCache;
	}

	const config: LoggerConfig = {};
	const warnings: string[] = [];

	const level = validateEnvValue(
		"LOG_LEVEL",
		process.env.LOG_LEVEL,
		isValidLogLevel,
	);
	if (level) config.level = level as LogLevel;

	if (process.env.LOG_DIRECTORY) {
		config.directory = process.env.LOG_DIRECTORY;
	}

	config.disableFile = parseBooleanEnv(process.env.LOG_DISABLE_FILE);
	config.rotate = parseBooleanEnv(process.env.LOG_ROTATE);
	config.console = parseBooleanEnv(process.env.LOG_CONSOLE);
	config.consoleColor = parseBooleanEnv(process.env.LOG_CONSOLE_COLOR);
	config.consoleBuffer = parseBooleanEnv(process.env.LOG_CONSOLE_BUFFER);
	config.fastMode = parseBooleanEnv(process.env.LOG_FAST_MODE);
	config.silent = parseBooleanEnv(process.env.LOG_SILENT);
	config.prettyPrint = parseBooleanEnv(process.env.LOG_PRETTY_PRINT);

	const maxFiles = parseNumericEnv(process.env.LOG_MAX_FILES, 1);
	if (maxFiles !== undefined) {
		config.maxFiles = maxFiles;
	}

	const consoleBufferSize = parseNumericEnv(
		process.env.LOG_CONSOLE_BUFFER_SIZE,
		1,
	);
	if (consoleBufferSize !== undefined) {
		config.consoleBufferSize = consoleBufferSize;
	}

	const consoleFlushInterval = parseNumericEnv(
		process.env.LOG_CONSOLE_FLUSH_INTERVAL,
		1,
	);
	if (consoleFlushInterval !== undefined) {
		config.consoleFlushInterval = consoleFlushInterval;
	}

	const maxConsoleRate = parseNumericEnv(process.env.LOG_MAX_CONSOLE_RATE, 0);
	if (maxConsoleRate !== undefined) {
		config.maxConsoleRate = maxConsoleRate;
	}

	const fileNameFormat = validateEnvValue(
		"LOG_FILE_NAME_FORMAT",
		process.env.LOG_FILE_NAME_FORMAT,
		(val) => {
			try {
				const { format: formatDate } = require("date-fns-tz");
				formatDate(new Date(), val);
				return true;
			} catch {
				return false;
			}
		},
	);
	if (fileNameFormat) config.fileNameFormat = fileNameFormat;

	if (process.env.LOG_SUB_DIRECTORY) {
		config.subDirectory = process.env.LOG_SUB_DIRECTORY;
	}

	const dateFormat = validateEnvValue(
		"LOG_DATE_FORMAT",
		process.env.LOG_DATE_FORMAT,
		(val) => {
			try {
				const { format: formatDate } = require("date-fns-tz");
				formatDate(new Date(), val);
				return true;
			} catch {
				return false;
			}
		},
	);
	if (dateFormat) config.dateFormat = dateFormat;

	if (process.env.LOG_TIMEZONE) {
		config.timezone = process.env.LOG_TIMEZONE;
	}

	if (process.env.LOG_PATTERN) {
		config.pattern = process.env.LOG_PATTERN;
	}

	if (process.env.LOG_CUSTOM_PATTERN) {
		config.customPattern = process.env.LOG_CUSTOM_PATTERN;
	}

	if (process.env.LOG_LEVEL_COLOR) {
		const colors = process.env.LOG_LEVEL_COLOR.split(",");
		const levelColor: Partial<Record<LogLevel, keyof typeof ansiColors>> = {};

		for (const colorPair of colors) {
			const [level, colorName] = colorPair.split(":");

			if (
				level &&
				colorName &&
				isValidLogLevel(level) &&
				isValidColor(colorName)
			) {
				levelColor[level] = colorName;
			} else {
				warnings.push(`Invalid level color pair: ${colorPair}`);
			}
		}

		if (Object.keys(levelColor).length > 0) {
			config.levelColor = levelColor;
		}
	}

	if (process.env.LOG_TAG_COLORS) {
		const colors = process.env.LOG_TAG_COLORS.split(",");
		const tagColors: Record<string, keyof typeof ansiColors> = {};

		for (const colorPair of colors) {
			const [tag, colorName] = colorPair.split(":");

			if (tag && colorName && isValidColor(colorName)) {
				tagColors[tag] = colorName;
			} else {
				warnings.push(`Invalid custom color pair: ${colorPair}`);
			}
		}

		if (Object.keys(tagColors).length > 0) {
			config.tagColors = tagColors;
		}
	}

	if (warnings.length > 0) {
		console.warn(
			`[@atums/echo] Environment variable warnings:\n  ${warnings.join("\n  ")}`,
		);
	}

	const sanitizedConfig = validateAndSanitizeConfig(
		config,
		"environment variables",
	);

	const finalConfig = Object.fromEntries(
		Object.entries(sanitizedConfig).filter(([_, value]) => value !== undefined),
	) as LoggerConfig;

	envConfigCache = finalConfig;
	return finalConfig;
}

export {
	defaultConfig,
	defaultLevelColor,
	loadLoggerConfig,
	loadEnvConfig,
	logLevelValues,
	ansiColors,
	validateAndSanitizeConfig,
	isValidLogLevel,
	isValidColor,
	EchoConfigError,
	EchoFileError,
};
