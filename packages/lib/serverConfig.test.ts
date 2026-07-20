import { afterEach, describe, expect, test, vi } from "vitest";
import { detectTransport } from "./serverConfig";

describe("detectTransport", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("bounds Gmail SMTP connection time", () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("EMAIL_SERVER", "");
    vi.stubEnv("EMAIL_SERVER_HOST", "smtp.gmail.com");
    vi.stubEnv("EMAIL_SERVER_PORT", "465");
    vi.stubEnv("EMAIL_SERVER_USER", "notifications@example.com");
    vi.stubEnv("EMAIL_SERVER_PASSWORD", "app-password");

    expect(detectTransport()).toMatchObject({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: "notifications@example.com",
        pass: "app-password",
      },
      connectionTimeout: 5_000,
      greetingTimeout: 5_000,
      socketTimeout: 10_000,
    });
  });

  test("keeps EMAIL_SERVER URL precedence", () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("EMAIL_SERVER", "smtp://mailer:password@example.com:587");
    vi.stubEnv("EMAIL_SERVER_HOST", "smtp.gmail.com");

    expect(detectTransport()).toBe("smtp://mailer:password@example.com:587");
  });

  test("keeps the sendmail fallback without SMTP configuration", () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("EMAIL_SERVER", "");
    vi.stubEnv("EMAIL_SERVER_HOST", "");

    expect(detectTransport()).toEqual({
      sendmail: true,
      newline: "unix",
      path: "/usr/sbin/sendmail",
    });
  });
});
