// @vitest-environment jsdom
import { createElement as h, type ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChatPopupProvider, FactoryChatLink } from "./chat-popup";
import type { BuyerProfile } from "@/entities/user";

const api = vi.hoisted(() => ({
  messages: { listRecent: vi.fn(), startConversation: vi.fn(), getMessages: vi.fn(), markAsRead: vi.fn(), onMessageStream: vi.fn(), sendMessage: vi.fn() },
  manufacturers: { getBySlug: vi.fn() },
}));
vi.mock("@/shared/api", () => ({ getApi: () => api }));
vi.mock("@/shared/api/http-api", () => ({ mediaThumb: (url: string) => url }));
vi.mock("@/shared/i18n/regional-context", () => ({ useRegionalSettings: () => ({ t: (_: string, fallback?: string) => fallback ?? _ }) }));
vi.mock("next/link", () => ({ default: ({ children, ...props }: { children: ReactNode }) => h("a", props, children) }));

const factory = { id: "m1", slug: "acme", name: "Acme CNC" };
const buyer = { id: "u1", role: "Buyer" } as BuyerProfile;
const page = (user: BuyerProfile | null) =>
  render(h(ChatPopupProvider, { user, children: h(FactoryChatLink, { slug: "acme", manufacturerId: "m1", children: "Chat" }) }));

beforeEach(() => {
  api.messages.listRecent.mockReset().mockResolvedValue([]);
  api.messages.startConversation.mockReset().mockResolvedValue({ id: "c1", manufacturer: factory });
  api.messages.getMessages.mockReset().mockResolvedValue([{ id: "x", conversationId: "c1", sender: "factory", text: "Hello buyer", time: "10:00" }]);
  api.messages.markAsRead.mockReset().mockResolvedValue(undefined);
  api.messages.onMessageStream.mockReset().mockReturnValue(() => {});
  api.messages.sendMessage.mockReset().mockResolvedValue({ id: "y", conversationId: "c1", sender: "user", text: "Price?", time: "10:01" });
});
afterEach(cleanup);

describe("factory chat popup", () => {
  it("opens the factory's chat in a window over the feed and sends from it", async () => {
    page(buyer);
    const link = screen.getByText("Chat");
    expect(fireEvent.click(link)).toBe(false); // navigation prevented
    await waitFor(() => expect(screen.getByText("Hello buyer")).toBeTruthy());
    expect(screen.getByRole("dialog", { name: "Acme CNC" })).toBeTruthy();
    expect(api.messages.startConversation).toHaveBeenCalledWith("m1");
    fireEvent.change(screen.getByPlaceholderText("Type a message…"), { target: { value: "Price?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(screen.getByText("Price?")).toBeTruthy());
    expect(api.messages.sendMessage).toHaveBeenCalledWith("c1", "Price?");
  });

  it("reuses an existing conversation", async () => {
    api.messages.listRecent.mockResolvedValue([{ id: "c9", manufacturer: factory }]);
    page(buyer);
    fireEvent.click(screen.getByText("Chat"));
    await waitFor(() => expect(api.messages.getMessages).toHaveBeenCalledWith("c9"));
    expect(api.messages.startConversation).not.toHaveBeenCalled();
  });

  it("keeps the /messages link for guests and manufacturer accounts", () => {
    for (const user of [null, { id: "s", role: "Supplier" } as BuyerProfile]) {
      page(user);
      const link = screen.getByText("Chat");
      expect(link.getAttribute("href")).toBe("/messages?with=acme");
      expect(fireEvent.click(link)).toBe(true);
      expect(screen.queryByRole("dialog")).toBeNull();
      cleanup();
    }
  });
});
