import type {
  AdminProfileSettings,
  AdminUserRecord,
  AdminUserRole,
  AuthorRecord,
  CategoryRecord,
  EnquiryRecord,
  EnquiryStatus,
  MediaMetaRecord,
  PortalBackupBundle,
  VideoRecord,
  WebsiteSettings,
} from "../types/cms";
import type {
  ArticleStatus,
  NewsArticle,
  PaginatedNewsResponse,
} from "../types/news";
import { AUTH_EXPIRED_EVENT, DEFAULT_API_BASE_URL } from "../config/constants";
import type { LoginUserResponse } from "../types/auth";
import { clearAuthSession, getAuthToken } from "../utils/authUtils";

export type { LoginUserResponse };

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL
)
  .trim()
  .replace(/\/$/, "");

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");

  const isFormData =
    typeof FormData !== "undefined" && init.body instanceof FormData;
  if (init.body && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const token = getAuthToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiClientError(
      0,
      "NETWORK_ERROR",
      "सर्भरसँग जडान हुन सकेन। कृपया इन्टरनेट वा API जडान जाँच गर्नुहोस्।",
    );
  }

  const text = await response.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      if (!response.ok) {
        throw new ApiClientError(
          response.status,
          "INVALID_RESPONSE",
          `सर्भरबाट त्रुटि प्रतिक्रिया प्राप्त भयो (${response.status})।`,
        );
      }
      throw new ApiClientError(
        response.status,
        "INVALID_JSON_RESPONSE",
        "सर्भरबाट अमान्य JSON प्रतिक्रिया प्राप्त भयो।",
      );
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("/api/auth/login")) {
      clearAuthSession();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
      }
    }

    const errObj = (data && typeof data === "object" ? data : {}) as {
      message?: string;
      code?: string;
    };
    throw new ApiClientError(
      response.status,
      errObj.code || "API_ERROR",
      errObj.message || `Request failed with status ${response.status}`,
    );
  }

  return data as T;
}

export const authApi = {
  login(identifier: string, password: string, rememberMe: boolean) {
    return apiFetch<{ user: LoginUserResponse; token: string }>(
      "/api/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ identifier, password, rememberMe }),
      },
    );
  },
  logout() {
    return apiFetch<{ message: string }>("/api/auth/logout", {
      method: "POST",
    });
  },
  me() {
    return apiFetch<{ user: LoginUserResponse }>("/api/auth/me");
  },
};

export const publicApi = {
  getSettings() {
    return apiFetch<WebsiteSettings>("/api/settings");
  },
  getCategories() {
    return apiFetch<{ items: CategoryRecord[] }>("/api/categories");
  },
  getTeam() {
    return apiFetch<{ items: AuthorRecord[] }>("/api/team");
  },
  submitEnquiry(payload: {
    name: string;
    email: string;
    department: string;
    subject: string;
    message: string;
  }) {
    return apiFetch<{ enquiry: EnquiryRecord; message: string }>(
      "/api/enquiries",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  },
};

export const adminApi = {
  // Articles
  listArticles(page = 1, limit = 100) {
    return apiFetch<PaginatedNewsResponse>(
      `/api/admin/articles?page=${page}&limit=${limit}`,
    );
  },
  createArticle(article: Partial<NewsArticle>) {
    return apiFetch<{ article: NewsArticle }>("/api/admin/articles", {
      method: "POST",
      body: JSON.stringify(article),
    });
  },
  updateArticle(id: string, article: Partial<NewsArticle>) {
    return apiFetch<{ article: NewsArticle }>(
      `/api/admin/articles/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(article),
      },
    );
  },
  updateArticleStatus(id: string, status: ArticleStatus) {
    return apiFetch<{ article: NewsArticle }>(
      `/api/admin/articles/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      },
    );
  },
  deleteArticle(id: string) {
    return apiFetch<{ message: string; id: string }>(
      `/api/admin/articles/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    );
  },

  // Categories
  listCategories() {
    return apiFetch<{ items: CategoryRecord[] }>("/api/admin/categories");
  },
  createCategory(category: Partial<CategoryRecord>) {
    return apiFetch<{ category: CategoryRecord }>("/api/admin/categories", {
      method: "POST",
      body: JSON.stringify(category),
    });
  },
  updateCategory(id: string, category: Partial<CategoryRecord>) {
    return apiFetch<{ category: CategoryRecord }>(
      `/api/admin/categories/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(category),
      },
    );
  },
  deleteCategory(id: string, reassignToSlug?: string) {
    const qs = reassignToSlug
      ? `?reassignToSlug=${encodeURIComponent(reassignToSlug)}`
      : "";
    return apiFetch<{ message: string; id: string }>(
      `/api/admin/categories/${encodeURIComponent(id)}${qs}`,
      { method: "DELETE" },
    );
  },

  // Videos
  listVideos() {
    return apiFetch<{ items: VideoRecord[] }>("/api/admin/videos");
  },
  createVideo(video: Partial<VideoRecord>) {
    return apiFetch<{ video: VideoRecord }>("/api/admin/videos", {
      method: "POST",
      body: JSON.stringify(video),
    });
  },
  updateVideo(id: string, video: Partial<VideoRecord>) {
    return apiFetch<{ video: VideoRecord }>(
      `/api/admin/videos/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(video),
      },
    );
  },
  deleteVideo(id: string) {
    return apiFetch<{ message: string; id: string }>(
      `/api/admin/videos/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    );
  },

  // Authors
  listAuthors() {
    return apiFetch<{ items: AuthorRecord[] }>("/api/admin/authors");
  },
  createAuthor(author: Partial<AuthorRecord>) {
    return apiFetch<{ author: AuthorRecord }>("/api/admin/authors", {
      method: "POST",
      body: JSON.stringify(author),
    });
  },
  updateAuthor(id: string, author: Partial<AuthorRecord>) {
    return apiFetch<{ author: AuthorRecord }>(
      `/api/admin/authors/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(author),
      },
    );
  },
  deleteAuthor(id: string) {
    return apiFetch<{ message: string; id: string }>(
      `/api/admin/authors/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    );
  },

  // Enquiries
  listEnquiries(status?: string, q?: string) {
    const params = new URLSearchParams();
    if (status && status !== "all") params.set("status", status);
    if (q) params.set("q", q);
    const qs = params.toString();
    return apiFetch<{ items: EnquiryRecord[] }>(
      `/api/admin/enquiries${qs ? `?${qs}` : ""}`,
    );
  },
  createEnquiry(enquiry: Partial<EnquiryRecord>) {
    return apiFetch<{ enquiry: EnquiryRecord }>("/api/admin/enquiries", {
      method: "POST",
      body: JSON.stringify(enquiry),
    });
  },
  updateEnquiry(id: string, enquiry: Partial<EnquiryRecord>) {
    return apiFetch<{ enquiry: EnquiryRecord }>(
      `/api/admin/enquiries/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(enquiry),
      },
    );
  },
  updateEnquiryStatus(id: string, status: EnquiryStatus) {
    return apiFetch<{ enquiry: EnquiryRecord }>(
      `/api/admin/enquiries/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      },
    );
  },
  deleteEnquiry(id: string) {
    return apiFetch<{ deleted: boolean; id: string }>(
      `/api/admin/enquiries/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    );
  },

  // Admin Access Users
  listUsers() {
    return apiFetch<{ items: AdminUserRecord[] }>("/api/admin/users");
  },
  createUser(payload: {
    username: string;
    email: string;
    password: string;
    displayName: string;
    role: AdminUserRole;
    roleLabel?: string;
  }) {
    return apiFetch<{ user: AdminUserRecord }>("/api/admin/users", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateUser(
    id: string,
    payload: {
      username?: string;
      email?: string;
      password?: string;
      displayName?: string;
      role?: AdminUserRole;
      roleLabel?: string;
    },
  ) {
    return apiFetch<{ user: AdminUserRecord }>(
      `/api/admin/users/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
    );
  },
  deleteUser(id: string) {
    return apiFetch<{ deleted: boolean; id: string }>(
      `/api/admin/users/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    );
  },

  // Media
  listMedia() {
    return apiFetch<{ items: MediaMetaRecord[] }>("/api/admin/media");
  },
  uploadMedia(file: File, altText = "") {
    const form = new FormData();
    form.append("file", file);
    if (altText) form.append("altText", altText);
    return apiFetch<{ media: MediaMetaRecord }>("/api/admin/media", {
      method: "POST",
      body: form,
    });
  },
  updateMediaAlt(id: string, altText: string) {
    return apiFetch<{ media: MediaMetaRecord }>(
      `/api/admin/media/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ altText }),
      },
    );
  },
  deleteMedia(id: string) {
    return apiFetch<{ message: string; id: string }>(
      `/api/admin/media/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    );
  },

  // Settings & Profile
  updateSettings(settings: WebsiteSettings) {
    return apiFetch<{ settings: WebsiteSettings }>("/api/admin/settings", {
      method: "PUT",
      body: JSON.stringify(settings),
    });
  },
  getProfile() {
    return apiFetch<{ profile: AdminProfileSettings }>("/api/admin/profile");
  },
  updateProfile(profile: AdminProfileSettings) {
    return apiFetch<{ profile: AdminProfileSettings }>("/api/admin/profile", {
      method: "PUT",
      body: JSON.stringify(profile),
    });
  },

  // Backup
  exportBackup() {
    return apiFetch<PortalBackupBundle>("/api/admin/backup/export");
  },
  importBackup(bundle: PortalBackupBundle) {
    return apiFetch<{ message: string }>("/api/admin/backup/import", {
      method: "POST",
      body: JSON.stringify(bundle),
    });
  },
};
