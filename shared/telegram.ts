export function normalizeTelegram(contact: string | undefined): string | null {
  if (!contact) return null;
  const handle = contact.trim().replace(/^https?:\/\/t\.me\//i, "").replace(/^@/, "").split(/[/?#]/)[0] ?? "";
  if (!/^[a-zA-Z0-9_]{4,32}$/.test(handle)) return null;
  return handle;
}

export function telegramHref(contact: string | undefined, text: string): string {
  const msg = encodeURIComponent(text.slice(0, 1200));
  const handle = normalizeTelegram(contact);
  if (handle) return `https://t.me/${handle}?text=${msg}`;
  return `https://t.me/share/url?text=${msg}`;
}

export function successTelegramText(orderId: string, productName: string): string {
  return `Здравствуйте! Заявка ${orderId}, формат «${productName}».`;
}

export function fallbackTelegramText(input: {
  buyerName: string;
  contactType: string;
  contactValue: string;
  productName: string;
  recipientName: string;
  desiredDate: string;
  comment: string;
}): string {
  return [
    "Здравствуйте! Заявку на сайте сохранить не удалось.",
    `Имя: ${input.buyerName}`,
    `Контакт (${input.contactType}): ${input.contactValue}`,
    `Формат: ${input.productName}`,
    `Кому: ${input.recipientName}`,
    `Дата: ${input.desiredDate}`,
    `Комментарий: ${input.comment}`,
    "Файлы не приложены. Анкета осталась в форме на сайте.",
  ].join("\n");
}
