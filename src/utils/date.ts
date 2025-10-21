/**
 * Format a timestamp to a friendly relative time string
 * 将时间戳格式化为友好的相对时间字符串
 *
 * @param timestamp - Unix timestamp in seconds or milliseconds, or Date object
 * @param baseTime - Optional base time for comparison (defaults to current time)
 * @returns Formatted relative time string in Chinese
 *
 * @example
 * formatRelativeTime(Date.now() - 1000) // "刚刚"
 * formatRelativeTime(Date.now() - 60000) // "1分钟前"
 * formatRelativeTime(Date.now() - 3600000) // "1小时前"
 * formatRelativeTime(Date.now() - 86400000) // "昨天"
 */
export function formatRelativeTime(
  timestamp: number | Date,
  baseTime: number | Date = Date.now()
): string {
  // Normalize inputs to milliseconds
  let targetTime: number;
  if (timestamp instanceof Date) {
    targetTime = timestamp.getTime();
  } else if (timestamp < 10000000000) {
    // Assume seconds if timestamp is less than this threshold (before year 2286)
    targetTime = timestamp * 1000;
  } else {
    targetTime = timestamp;
  }

  let currentTime: number;
  if (baseTime instanceof Date) {
    currentTime = baseTime.getTime();
  } else {
    currentTime = baseTime;
  }

  // Calculate difference in milliseconds
  const diff = currentTime - targetTime;

  // Handle future times
  if (diff < 0) {
    return formatAbsoluteDate(new Date(targetTime));
  }

  // Less than 1 minute
  if (diff < 60 * 1000) {
    return "刚刚";
  }

  // Less than 1 hour
  if (diff < 60 * 60 * 1000) {
    const minutes = Math.floor(diff / (60 * 1000));
    return `${minutes}分钟前`;
  }

  // Less than 1 day
  if (diff < 24 * 60 * 60 * 1000) {
    const hours = Math.floor(diff / (60 * 60 * 1000));
    return `${hours}小时前`;
  }

  const targetDate = new Date(targetTime);
  const currentDate = new Date(currentTime);

  // Yesterday
  const yesterday = new Date(currentDate);
  yesterday.setDate(currentDate.getDate() - 1);
  if (isSameDay(targetDate, yesterday)) {
    return "昨天";
  }

  // Less than 7 days
  if (diff < 7 * 24 * 60 * 60 * 1000) {
    const days = Math.floor(diff / (24 * 60 * 60 * 1000));
    return `${days}天前`;
  }

  // Less than 30 days
  if (diff < 30 * 24 * 60 * 60 * 1000) {
    const weeks = Math.floor(diff / (7 * 24 * 60 * 60 * 1000));
    return `${weeks}周前`;
  }

  // Same year
  if (targetDate.getFullYear() === currentDate.getFullYear()) {
    return formatAbsoluteDate(targetDate, false);
  }

  // Different year
  return formatAbsoluteDate(targetDate, true);
}

/**
 * Check if two dates are on the same day
 */
function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

/**
 * Format date as absolute date string
 * @param date - Date to format
 * @param includeYear - Whether to include year in the output
 */
function formatAbsoluteDate(date: Date, includeYear: boolean = true): string {
  const month = date.getMonth() + 1;
  const day = date.getDate();

  if (includeYear) {
    const year = date.getFullYear();
    return `${year}年${month}月${day}日`;
  }

  return `${month}月${day}日`;
}

/**
 * Format timestamp to a short date string for display
 * Wrapper function that provides consistent API
 *
 * @param timestamp - Unix timestamp in seconds or milliseconds
 * @returns Formatted date string
 */
export function formatDateShort(timestamp: number | Date): string {
  return formatRelativeTime(timestamp);
}

/**
 * Get a function that formats relative time with a fixed base time
 * Useful for consistent formatting across multiple items
 *
 * @param baseTime - Base time for comparison
 * @returns Function that formats relative time
 */
export function createRelativeTimeFormatter(baseTime: number | Date = Date.now()) {
  return (timestamp: number | Date) => formatRelativeTime(timestamp, baseTime);
}
