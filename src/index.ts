import {
	accessSync,
	constants,
	existsSync,
	mkdirSync,
	type Stats,
	statSync,
} from "node:fs";
import { resolve } from "node:path";
import {
	formatData,
	getCallerInfo,
	getTimestamp,
	parsePattern,
	processPattern,
} from "#lib/char";
import {
	defaultConfig,
	EchoFileError,
	loadEnvConfig,
	loadLoggerConfig,
	logLevelValues,
	validateAndSanitizeConfig,
} from "#lib/config";
import { type ConsoleWriter, createConsoleWriter } from "#lib/console";
import { FileLogger } from "#lib/file";

import type { LoggerConfig, LogLevel, PatternTokens } from "#types";

class Echo {
	private readonly directory: string;
	private readonly config: Required<LoggerConfig>;
	private fileLogger: FileLogger | null = null;
	private consoleWriter: ConsoleWriter | null = null;
	private isInitialized = false;

	constructor(config?: string | LoggerConfig) {
		let mergedConfig: LoggerConfig;

		if (typeof config === "string") {
			const fileConfig = loadLoggerConfig(config);
			const envConfig = loadEnvConfig();
			mergedConfig = Object.assign({}, defaultConfig, fileConfig, envConfig);
		} else if (typeof config === "object") {
			const fileConfig = loadLoggerConfig();
			const envConfig = loadEnvConfig();
			mergedConfig = Object.assign(
				{},
				defaultConfig,
				fileConfig,
				envConfig,
				config,
			);
		} else {
			const fileConfig = loadLoggerConfig();
			const envConfig = loadEnvConfig();
			mergedConfig = Object.assign({}, defaultConfig, fileConfig, envConfig);
		}

		const finalConfig = validateAndSanitizeConfig(
			mergedConfig,
			"merged configuration",
		);

		this.config = finalConfig as Required<LoggerConfig>;
		this.directory = resolve(this.config.directory);

		if (!this.config.lazyInit) {
			this.initialize();
		}
	}

	private initialize(): void {
		if (this.isInitialized) return;

		if (!this.config.disableFile) {
			Echo.validateDirectory(this.directory);
			this.fileLogger = new FileLogger(this.config);
		}

		this.consoleWriter = createConsoleWriter(this.config);
		this.isInitialized = true;
	}

	private static validateDirectory(dir: string): void {
		if (!existsSync(dir)) {
			mkdirSync(dir, { recursive: true });
		}

		const stat: Stats = statSync(dir);
		if (!stat.isDirectory()) {
			throw new EchoFileError(`${dir} is not a directory`, dir);
		}

		accessSync(dir, constants.W_OK);
	}

	private log(level: LogLevel, ...args: unknown[]): void {
		if (
			this.config.silent ||
			logLevelValues[this.config.level] > logLevelValues[level]
		)
			return;

		if (!this.isInitialized) {
			this.initialize();
		}

		const line = parsePattern({ level, data: args, config: this.config });

		if (this.config.console && this.consoleWriter) {
			this.consoleWriter.write(level, line);
		}
		if (!this.config.disableFile && this.fileLogger) {
			const meta = getCallerInfo(this.config);
			this.fileLogger.write(level, args, meta);
		}
	}

	public debug(...args: unknown[]): void {
		this.log("debug", ...args);
	}

	public info(...args: unknown[]): void {
		this.log("info", ...args);
	}

	public warn(...args: unknown[]): void {
		this.log("warn", ...args);
	}

	public error(...args: unknown[]): void {
		this.log("error", ...args);
	}

	public fatal(...args: unknown[]): void {
		this.log("fatal", ...args);
	}

	public trace(...args: unknown[]): void {
		this.log("trace", ...args);
	}

	public custom(tag: string, context: string, data: unknown): void {
		if (this.config.silent) return;

		if (!this.isInitialized) {
			this.initialize();
		}

		const timestamps = getTimestamp(this.config);
		const resolvedData = formatData(data, this.config);

		const pattern =
			this.config.customPattern ??
			"{color:gray}{pretty-timestamp}{reset} {color:tagColor}[{tag}]{reset} {color:contextColor}({context}){reset} {data}";

		const tokens: PatternTokens = {
			timestamp: timestamps.timestamp,
			prettyTimestamp: timestamps.prettyTimestamp,
			tag,
			context,
			data: resolvedData,
		};

		const line = processPattern(pattern, tokens, this.config, undefined, tag);

		if (this.config.console && this.consoleWriter) {
			this.consoleWriter.write("info", line);
		}

		if (!this.config.disableFile && this.fileLogger) {
			const meta = getCallerInfo(this.config);
			this.fileLogger.write(tag, { context, data }, meta);
		}
	}

	public async flush(): Promise<void> {
		if (!this.isInitialized) return;

		await Promise.all([
			this.fileLogger?.flush() ?? Promise.resolve(),
			this.consoleWriter?.flush() ?? Promise.resolve(),
		]);
	}

	public destroy(): void {
		if (this.consoleWriter) {
			this.consoleWriter.destroy();
		}
	}
}

function createLogger(config?: string | LoggerConfig): Echo {
	return new Echo(config);
}

const echo = new Echo();
export { echo, Echo, createLogger };
