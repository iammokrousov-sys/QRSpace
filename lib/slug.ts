import { nanoid } from "nanoid";

// 7 символов нижнего алфавита+цифр достаточно для коротких ссылок вида /r/aB3xQ9z
export function generateSlug(): string {
  return nanoid(7);
}
