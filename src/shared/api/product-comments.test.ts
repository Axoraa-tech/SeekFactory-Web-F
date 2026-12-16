import { afterEach, expect, it, vi } from "vitest";
import { createHttpApi } from "./http-api";

afterEach(() => vi.unstubAllGlobals());

const comment = {
  id: "c1",
  productId: "product/one",
  authorName: "Asha",
  content: "Lead time?",
  createdAt: "2026-12-08T10:00:00Z",
  likes: 1,
  replies: [{ id: "r1", authorName: "Factory", content: "3 weeks", createdAt: "2026-12-08T10:05:00Z", likes: 0 }],
};

it("reads a product's comments from the product, not a seek", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [comment] })));
  vi.stubGlobal("fetch", fetch);
  const list = await createHttpApi("https://api.example.com").comments.listByProductId("product/one");
  expect(fetch.mock.calls[0][0]).toBe("https://api.example.com/api/v1/products/product%2Fone/comments");
  expect(list[0]).toMatchObject({ id: "c1", productId: "product/one", reelId: "", content: "Lead time?" });
  expect(list[0].replies[0]).toMatchObject({ id: "r1", content: "3 weeks" });
});

it("posts a comment on the product", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { ...comment, replies: [] } })));
  vi.stubGlobal("fetch", fetch);
  const added = await createHttpApi("https://api.example.com").comments.addProductComment("product/one", "Lead time?");
  expect(fetch.mock.calls[0][0]).toBe("https://api.example.com/api/v1/products/product%2Fone/comments");
  expect(fetch.mock.calls[0][1].method).toBe("POST");
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ content: "Lead time?" });
  expect(added.productId).toBe("product/one");
});

it("keeps the product's comment count, and none for older responses", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [{ id: "a", commentsCount: 3 }, { id: "old" }] })));
  vi.stubGlobal("fetch", fetch);
  const products = await createHttpApi("https://api.example.com").products.listByCategory("category");
  expect(products[0].commentsCount).toBe(3);
  expect(products[1].commentsCount).toBeUndefined();
});
