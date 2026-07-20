import { getTranslation } from "@calcom/i18n/server";
import logger from "@calcom/lib/logger";
import type { CalendarEvent } from "@calcom/types/Calendar";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { BookingActionMap, BookingEmailSmsHandler } from "./BookingEmailSmsHandler";

const emailManagerMocks = vi.hoisted(() => ({
  sendScheduledEmailsAndSMS: vi.fn(),
}));

vi.mock("@calcom/emails/email-manager", () => emailManagerMocks);

describe("BookingEmailSmsHandler", () => {
  beforeEach(() => {
    emailManagerMocks.sendScheduledEmailsAndSMS.mockReset();
  });

  test("skips duplicate confirmation emails when the calendar notified attendees", async () => {
    const t = await getTranslation("en", "common");
    const evt: CalendarEvent = {
      type: "test-event-type",
      title: "Test Meeting",
      startTime: "2026-07-21T19:30:00Z",
      endTime: "2026-07-21T20:00:00Z",
      organizer: {
        id: 1,
        name: "Organizer",
        email: "organizer@example.com",
        timeZone: "America/Toronto",
        language: { translate: t, locale: "en" },
      },
      attendees: [
        {
          id: 2,
          name: "Booker",
          email: "booker@example.com",
          timeZone: "America/Toronto",
          language: { translate: t, locale: "en" },
        },
      ],
    };
    const handler = new BookingEmailSmsHandler({ logger });

    await handler.send({
      action: BookingActionMap.confirmed,
      data: {
        evt,
        eventType: { schedulingType: null },
        eventNameObject: {
          attendeeName: "Booker",
          eventType: "Test Meeting",
          host: "Organizer",
          eventDuration: 30,
          t,
        },
        additionalInformation: {},
        additionalNotes: null,
        customInputs: null,
        calendarNotificationsSent: true,
      },
    });

    expect(emailManagerMocks.sendScheduledEmailsAndSMS).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Test Meeting" }),
      expect.objectContaining({ eventType: "Test Meeting" }),
      true,
      true,
      undefined
    );
  });

  test("keeps SMTP confirmation emails when the calendar did not notify attendees", async () => {
    const t = await getTranslation("en", "common");
    const handler = new BookingEmailSmsHandler({ logger });

    await handler.send({
      action: BookingActionMap.confirmed,
      data: {
        evt: {
          type: "test-event-type",
          title: "Test Meeting",
          startTime: "2026-07-21T19:30:00Z",
          endTime: "2026-07-21T20:00:00Z",
          organizer: {
            id: 1,
            name: "Organizer",
            email: "organizer@example.com",
            timeZone: "America/Toronto",
            language: { translate: t, locale: "en" },
          },
          attendees: [],
        },
        eventType: { schedulingType: null },
        eventNameObject: {
          attendeeName: "Booker",
          eventType: "Test Meeting",
          host: "Organizer",
          eventDuration: 30,
          t,
        },
        additionalInformation: {},
        additionalNotes: null,
        customInputs: null,
      },
    });

    expect(emailManagerMocks.sendScheduledEmailsAndSMS).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Test Meeting" }),
      expect.objectContaining({ eventType: "Test Meeting" }),
      false,
      false,
      undefined
    );
  });
});
