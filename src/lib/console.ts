import type { LoggerConfig, LogLevel } from "#types";

interface ConsoleWriter {
	write(level: LogLevel, message: string): void;
	flush(): Promise<void>;
	destroy(): void;
}

class BufferedConsoleWriter implements ConsoleWriter {
	private buffer: Array<{
		level: LogLevel;
		message: string;
		timestamp: number;
	}> = [];
	private flushTimer: NodeJS.Timeout | null = null;
	private lastFlush = 0;
	private messageCount = 0;
	private isDestroyed = false;

	constructor(private readonly config: Required<LoggerConfig>) {
		if (this.config.consoleBuffer && this.config.consoleFlushInterval > 0) {
			this.scheduleFlush();
		}
	}

	write(level: LogLevel, message: string): void {
		if (this.isDestroyed) return;

		const now = Date.now();

		if (this.config.maxConsoleRate > 0) {
			const timeSinceLastFlush = now - this.lastFlush;
			if (timeSinceLastFlush < 1000) {
				this.messageCount++;
				if (this.messageCount > this.config.maxConsoleRate) {
					return;
				}
			} else {
				this.messageCount = 1;
				this.lastFlush = now;
			}
		}

		if (this.config.consoleBuffer) {
			this.buffer.push({ level, message, timestamp: now });

			if (this.buffer.length >= this.config.consoleBufferSize) {
				setImmediate(() => this.flushBuffer());
			}
		} else {
			this.writeToConsole(level, message);
		}
	}

	private scheduleFlush(): void {
		if (this.flushTimer) return;

		this.flushTimer = setTimeout(() => {
			this.flushBuffer();
			this.scheduleFlush();
		}, this.config.consoleFlushInterval);
	}

	private flushBuffer(): void {
		if (this.buffer.length === 0) return;

		const messages = this.buffer.splice(0);

		setImmediate(() => {
			for (const { level, message } of messages) {
				this.writeToConsole(level, message);
			}
		});
	}

	private writeToConsole(level: LogLevel, message: string): void {
		const output = `${message}\n`;

		try {
			if (level === "error" || level === "fatal") {
				process.stderr.write(output);
			} else {
				process.stdout.write(output);
			}
		} catch (_err) {
			// Fallback to console if process.stdout fails
			console[this.getConsoleMethod(level)](message);
		}
	}

	private getConsoleMethod(level: LogLevel): "log" | "warn" | "error" {
		if (level === "error" || level === "fatal") return "error";
		if (level === "warn") return "warn";
		return "log";
	}

	async flush(): Promise<void> {
		if (this.flushTimer) {
			clearTimeout(this.flushTimer);
			this.flushTimer = null;
		}

		this.flushBuffer();

		return new Promise((resolve) => {
			setImmediate(() => {
				resolve();
			});
		});
	}

	destroy(): void {
		this.isDestroyed = true;
		if (this.flushTimer) {
			clearTimeout(this.flushTimer);
			this.flushTimer = null;
		}
		this.flushBuffer();
	}
}

class DirectConsoleWriter implements ConsoleWriter {
	constructor(private readonly config: Required<LoggerConfig>) { }

	write(level: LogLevel, message: string): void {
		setImmediate(() => {
			const output = `${message}\n`;

			try {
				if (level === "error" || level === "fatal") {
					process.stderr.write(output);
				} else {
					process.stdout.write(output);
				}
			} catch (_err) {
				// Fallback to console if process.stdout fails
				console[this.getConsoleMethod(level)](message);
			}
		});
	}

	private getConsoleMethod(level: LogLevel): "log" | "warn" | "error" {
		if (level === "error" || level === "fatal") return "error";
		if (level === "warn") return "warn";
		return "log";
	}

	async flush(): Promise<void> {
		return Promise.resolve();
	}
}

function createConsoleWriter(config: Required<LoggerConfig>): ConsoleWriter {
	if (config.consoleBuffer) {
		return new BufferedConsoleWriter(config);
	}
	return new DirectConsoleWriter(config);
}

export { createConsoleWriter, type ConsoleWriter };
