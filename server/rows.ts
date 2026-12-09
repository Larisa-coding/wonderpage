import type { Addon, Product } from "../shared/catalog";
import { flag, num, str, stringList } from "../shared/text";

export function strOrNull(row: Record<string, unknown>, key: string): string | null {
  const value = row[key];
  if (value === null || value === undefined || value === "") return null;
  return typeof value === "string" ? value : String(value);
}

export function mapProduct(row: Record<string, unknown>): Product {
  let composition: string[] = [];
  try {
    composition = stringList(JSON.parse(str(row, "composition_json")));
  } catch {
    composition = [];
  }
  const direction = str(row, "direction");
  const questionnaire = str(row, "questionnaire");
  return {
    id: str(row, "id"),
    direction: direction === "kids" || direction === "corporate" ? direction : "personal",
    questionnaire: questionnaire === "kids" || questionnaire === "company" ? questionnaire : "close",
    name: str(row, "name"),
    description: str(row, "description"),
    priceRub: num(row.price_rub),
    priceFrom: flag(row.price_from),
    composition,
    popular: flag(row.popular),
    enabled: flag(row.enabled),
    sortOrder: num(row.sort_order),
  };
}

export function mapAddon(row: Record<string, unknown>): Addon {
  return {
    id: str(row, "id"),
    name: str(row, "name"),
    description: str(row, "description"),
    priceRub: num(row.price_rub),
    enabled: flag(row.enabled),
    sortOrder: num(row.sort_order),
  };
}

export type OrderRecord = {
  id: string;
  createdAt: string;
  updatedAt: string;
  buyerName: string;
  contactType: string;
  contactValue: string;
  productId: string;
  productName: string;
  questionnaireKind: string;
  priceRub: number;
  priceIsFrom: boolean;
  addons: { id: string; name: string; priceRub: number }[];
  recipientName: string;
  desiredDate: string;
  comment: string;
  greetingText: string;
  wishes: string;
  questionnaire: unknown;
  paymentStatus: string;
  fulfillmentStatus: string;
  dueDate: string | null;
  adminComment: string;
};

export function mapOrder(row: Record<string, unknown>): OrderRecord {
  let addons: OrderRecord["addons"] = [];
  let questionnaire: unknown = {};
  try {
    const parsed = JSON.parse(str(row, "addons_json")) as unknown;
    if (Array.isArray(parsed)) {
      addons = parsed.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const record = item as Record<string, unknown>;
        return [{ id: str(record, "id"), name: str(record, "name"), priceRub: num(record.priceRub) }];
      });
    }
  } catch {
    addons = [];
  }
  try {
    questionnaire = JSON.parse(str(row, "questionnaire_json")) as unknown;
  } catch {
    questionnaire = {};
  }
  return {
    id: str(row, "id"),
    createdAt: str(row, "created_at"),
    updatedAt: str(row, "updated_at"),
    buyerName: str(row, "buyer_name"),
    contactType: str(row, "contact_type"),
    contactValue: str(row, "contact_value"),
    productId: str(row, "product_id"),
    productName: str(row, "product_name"),
    questionnaireKind: str(row, "questionnaire_kind"),
    priceRub: num(row.price_rub),
    priceIsFrom: flag(row.price_is_from),
    addons,
    recipientName: str(row, "recipient_name"),
    desiredDate: str(row, "desired_date"),
    comment: str(row, "comment"),
    greetingText: str(row, "greeting_text"),
    wishes: str(row, "wishes"),
    questionnaire,
    paymentStatus: str(row, "payment_status"),
    fulfillmentStatus: str(row, "fulfillment_status"),
    dueDate: strOrNull(row, "due_date"),
    adminComment: str(row, "admin_comment"),
  };
}
