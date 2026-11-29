import type { Role } from "./constants.js";

export interface PublicUser {
  id: string;
  email: string | null;
  name: string;
  phone: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  role: Role;
  createdAt: string;
}

export interface Address {
  id: string;
  label: string | null;
  fullName: string;
  phone: string;
  city: string;
  district: string;
  khoroo: string | null;
  detail: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

/** API алдааны нэгдсэн хэлбэр */
export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}
