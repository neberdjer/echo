function getDatePartsInTimezone(
	date: Date,
	timeZone?: string,
): {
	year: number;
	month: number;
	day: number;
	hours: number;
	minutes: number;
	seconds: number;
	milliseconds: number;
} {
	if (!timeZone || timeZone === "local") {
		return {
			year: date.getFullYear(),
			month: date.getMonth() + 1,
			day: date.getDate(),
			hours: date.getHours(),
			minutes: date.getMinutes(),
			seconds: date.getSeconds(),
			milliseconds: date.getMilliseconds(),
		};
	}

	const formatter = new Intl.DateTimeFormat("en-US", {
		timeZone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hour12: false,
	});

	const parts = formatter.formatToParts(date);
	const partsMap: Record<string, string> = {};

	for (const part of parts) {
		if (part.type !== "literal") {
			partsMap[part.type] = part.value;
		}
	}

	return {
		year: Number.parseInt(partsMap.year || "0", 10),
		month: Number.parseInt(partsMap.month || "0", 10),
		day: Number.parseInt(partsMap.day || "0", 10),
		hours: Number.parseInt(partsMap.hour || "0", 10),
		minutes: Number.parseInt(partsMap.minute || "0", 10),
		seconds: Number.parseInt(partsMap.second || "0", 10),
		milliseconds: date.getMilliseconds(),
	};
}

function pad(num: number, length: number): string {
	return String(num).padStart(length, "0");
}

export function formatDate(
	date: Date,
	pattern: string,
	options?: { timeZone?: string },
): string {
	const parts = getDatePartsInTimezone(date, options?.timeZone);

	let result = pattern;

	result = result.replace(/yyyy/g, pad(parts.year, 4));

	result = result.replace(/MM/g, pad(parts.month, 2));

	result = result.replace(/dd/g, pad(parts.day, 2));

	result = result.replace(/HH/g, pad(parts.hours, 2));

	result = result.replace(/mm/g, pad(parts.minutes, 2));

	result = result.replace(/ss/g, pad(parts.seconds, 2));

	result = result.replace(/SSS/g, pad(parts.milliseconds, 3));

	return result;
}

export function isValidPattern(pattern: string): boolean {
	try {
		formatDate(new Date(), pattern);
		return true;
	} catch {
		return false;
	}
}
