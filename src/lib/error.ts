/**
 * 统一错误信息提取。
 *
 * 背景：Supabase / PostgREST 抛出的错误是普通对象（{ message, details, hint, code }），
 * 不是 Error 实例。直接用 `error instanceof Error ? error.message : String(error)`
 * 会显示成 `[object Object]`，用户看不到任何有用信息。
 *
 * 用法：把任意 catch 到的值传进来，总能拿到人类可读的字符串。
 */
export function getErrorMessage(error: unknown): string {
  if (error == null) return '未知错误';

  if (typeof error === 'string') return error;

  if (error instanceof Error) {
    return error.message || error.name || '未知错误';
  }

  // PostgREST / Supabase 错误对象：{ message, details, hint, code }
  if (typeof error === 'object') {
    const e = error as Record<string, unknown>;
    if (typeof e.message === 'string' && e.message.trim()) {
      // 有补充信息时附上，方便定位（如外键约束、字段校验失败）
      const extra = [e.hint, e.details]
        .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
        .join('；');
      return extra ? `${e.message}（${extra}）` : e.message;
    }
    // 兜底：JSON 序列化，绝不再出现 [object Object]
    try {
      const json = JSON.stringify(error);
      if (json && json !== '{}') return json;
    } catch {
      // 循环引用等，忽略
    }
  }

  return '操作失败，请稍后重试';
}
